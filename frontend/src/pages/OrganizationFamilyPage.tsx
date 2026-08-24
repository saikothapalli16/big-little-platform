import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { createFamilyChallengeSubmission, familyQueryKeys, getFamily, getFamilyCompletedChallenges, getFamilyMembers, getFamilySubmissions } from '../api/families'
import {
  getOrganizationChallenges,
  organizationQueryKeys,
} from '../api/organizations'
import { supabase } from '../lib/supabase'

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function getFileExtension(fileName: string) {
  const extensionMatch = fileName.match(/\.[a-z0-9]+$/i)

  return extensionMatch ? extensionMatch[0].toLowerCase() : ''
}

function buildProofStoragePath(organizationId: string, familyId: string, challengeId: string, fileName: string) {
  return `organizations/${organizationId}/families/${familyId}/challenges/${challengeId}/${crypto.randomUUID()}${getFileExtension(fileName)}`
}

function formatDateTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatStatusLabel(status: string) {
  return status
    .replaceAll('_', ' ')
    .trim()
    .replace(/^./, (character) => character.toUpperCase())
}

function getSubmissionChallengeLabel(
  submission: { challenge_id: string; challenge?: { title?: string | null } | null; challenge_title?: string | null; challenge_name?: string | null; challengeTitle?: string | null },
  completedChallengeTitles: Map<string, string>,
) {
  return (
    submission.challenge?.title ??
    submission.challenge_title ??
    submission.challenge_name ??
    submission.challengeTitle ??
    completedChallengeTitles.get(submission.challenge_id) ??
    `Challenge ${submission.challenge_id}`
  )
}

export default function OrganizationFamilyPage() {
  const { organizationId, familyId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [selectedChallengeId, setSelectedChallengeId] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [workflowStage, setWorkflowStage] = useState<'idle' | 'uploading' | 'submitting'>('idle')
  const [submissionMessage, setSubmissionMessage] = useState('')
  const [submissionError, setSubmissionError] = useState('')
  const [fileInputKey, setFileInputKey] = useState(0)

  const familyQuery = useQuery({
    queryKey: organizationId && familyId ? familyQueryKeys.detail(organizationId, familyId) : familyQueryKeys.detail('', ''),
    queryFn: () => getFamily(organizationId ?? '', familyId ?? ''),
    enabled: Boolean(organizationId && familyId),
  })

  const membersQuery = useQuery({
    queryKey:
      organizationId && familyId ? familyQueryKeys.members(organizationId, familyId) : familyQueryKeys.members('', ''),
    queryFn: () => getFamilyMembers(organizationId ?? '', familyId ?? ''),
    enabled: Boolean(organizationId && familyId),
  })

  const challengesQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.challenges(organizationId) : organizationQueryKeys.challenges(''),
    queryFn: () => getOrganizationChallenges(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const submissionsQuery = useQuery({
    queryKey:
      organizationId && familyId
        ? familyQueryKeys.submissions(organizationId, familyId)
        : familyQueryKeys.submissions('', ''),
    queryFn: () => getFamilySubmissions(organizationId ?? '', familyId ?? ''),
    enabled: Boolean(organizationId && familyId),
  })

  const completedChallengesQuery = useQuery({
    queryKey:
      organizationId && familyId
        ? familyQueryKeys.completedChallenges(organizationId, familyId)
        : familyQueryKeys.completedChallenges('', ''),
    queryFn: () => getFamilyCompletedChallenges(organizationId ?? '', familyId ?? ''),
    enabled: Boolean(organizationId && familyId),
  })

  const activeChallenges = (challengesQuery.data ?? []).filter((challenge) => challenge.active)

  const effectiveChallengeId = selectedChallengeId || activeChallenges[0]?.id || ''
  const selectedChallenge = activeChallenges.find((challenge) => challenge.id === effectiveChallengeId) ?? null

  const submissionMutation = useMutation({
    mutationFn: async ({
      challengeId,
      challengeTitle,
      file,
    }: {
      challengeId: string
      challengeTitle: string
      file: File
    }) => {
      if (!organizationId || !familyId) {
        throw new Error('Missing organization or family route parameters.')
      }

      if (!file.type.startsWith('image/')) {
        throw new Error('Please choose an image file for your proof.')
      }

      setWorkflowStage('uploading')

      const proofPath = buildProofStoragePath(organizationId, familyId, challengeId, file.name)
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('Proof')
        .upload(proofPath, file, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        })

      if (uploadError) {
        throw new Error(uploadError.message)
      }

      if (!uploadData?.path) {
        throw new Error('The proof image uploaded, but Supabase did not return a storage path.')
      }

      setWorkflowStage('submitting')

      return createFamilyChallengeSubmission(organizationId, familyId, challengeId, uploadData.path).then((submission) => ({
        submission,
        challengeTitle,
      }))
    },
    onSuccess: async (_result, variables) => {
      if (!organizationId || !familyId) {
        return
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: familyQueryKeys.submissions(organizationId, familyId) }),
        queryClient.invalidateQueries({ queryKey: familyQueryKeys.completedChallenges(organizationId, familyId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.challenges(organizationId) }),
      ])

      setSubmissionError('')
      setSubmissionMessage(`Your submission for "${variables.challengeTitle}" is pending review.`)
      setProofFile(null)
      setFileInputKey((currentKey) => currentKey + 1)
      setWorkflowStage('idle')
    },
    onError: (error) => {
      setWorkflowStage('idle')
      setSubmissionMessage('')
      setSubmissionError(getErrorMessage(error, 'Failed to submit the proof image.'))
    },
  })

  const completedChallengeTitles = new Map((completedChallengesQuery.data ?? []).map((challenge) => [challenge.id, challenge.title]))
  const orderedMembers = [...(membersQuery.data ?? [])].sort((firstMember, secondMember) =>
    new Date(firstMember.joined_at).getTime() - new Date(secondMember.joined_at).getTime(),
  )
  const orderedSubmissions = [...(submissionsQuery.data ?? [])].sort(
    (firstSubmission, secondSubmission) =>
      new Date(secondSubmission.submitted_at).getTime() - new Date(firstSubmission.submitted_at).getTime(),
  )
  const orderedCompletedChallenges = [...(completedChallengesQuery.data ?? [])].sort(
    (firstChallenge, secondChallenge) =>
      new Date(secondChallenge.created_at).getTime() - new Date(firstChallenge.created_at).getTime(),
  )

  const handleChallengeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setSelectedChallengeId(event.target.value)
    setSubmissionError('')
    setSubmissionMessage('')
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null

    setProofFile(nextFile)
    setSubmissionError('')
    setSubmissionMessage('')
  }

  const handleSubmissionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!organizationId || !familyId) {
      setSubmissionError('Missing organization or family route parameters.')
      return
    }

    if (activeChallenges.length === 0) {
      setSubmissionError('There are no active challenges available for submission.')
      return
    }

    const challenge = activeChallenges.find((item) => item.id === effectiveChallengeId) ?? activeChallenges[0]

    if (!challenge) {
      setSubmissionError('Select an active challenge before submitting proof.')
      return
    }

    if (!proofFile) {
      setSubmissionError('Choose an image file before submitting proof.')
      return
    }

    setSubmissionError('')
    setSubmissionMessage('')

    submissionMutation.mutate({
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      file: proofFile,
    })
  }

  const submissionProgressMessage = submissionMutation.isPending
    ? workflowStage === 'uploading'
      ? 'Uploading proof image to Supabase Storage…'
      : 'Creating the submission record…'
    : null

  return (
    <main className="organizations-shell organization-dashboard-shell family-details-shell">
      <section className="organization-dashboard-header-card">
        <div>
          <p className="eyebrow">Family</p>
          <h1>{familyQuery.data?.name ?? 'Family details'}</h1>
          <p className="organization-user">Organization ID: {organizationId ?? 'Unknown organization'}</p>
        </div>
        <button type="button" className="secondary-button" onClick={() => navigate(`/organizations/${organizationId}`)}>
          Back to organization
        </button>
      </section>

      <section className="organization-dashboard-summary-card">
        {familyQuery.isPending ? (
          <p className="status-message status-message-inline">Loading family…</p>
        ) : null}

        {!familyQuery.isPending && familyQuery.error ? (
          <p className="state-message error-state">{getErrorMessage(familyQuery.error, 'Failed to load family.')}</p>
        ) : null}

        {!familyQuery.isPending && !familyQuery.error ? (
          <>
            <h2>{familyQuery.data?.name}</h2>
            <p className="organization-id">Family ID: {familyId}</p>
            <p className="organization-created-at">Organization ID: {organizationId}</p>
          </>
        ) : null}
      </section>

      <section className="family-details-grid" aria-live="polite">
        <article className="dashboard-section-card submission-workflow-card" aria-live="polite">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Submit proof</p>
              <h2>Upload a challenge image</h2>
            </div>
          </div>

          {challengesQuery.isPending ? <p className="status-message status-message-inline">Loading active challenges…</p> : null}

          {!challengesQuery.isPending && challengesQuery.error ? (
            <p className="state-message error-state">
              {getErrorMessage(challengesQuery.error, 'Failed to load active challenges.')}
            </p>
          ) : null}

          {!challengesQuery.isPending && !challengesQuery.error && activeChallenges.length === 0 ? (
            <p className="state-message empty-state">No active challenges are available for this organization.</p>
          ) : null}

          {!challengesQuery.isPending && !challengesQuery.error && activeChallenges.length > 0 ? (
            <form className="submission-workflow-form" onSubmit={handleSubmissionSubmit}>
              <label className="submission-field">
                <span>Active challenge</span>
                <select
                  value={effectiveChallengeId}
                  onChange={handleChallengeChange}
                  disabled={submissionMutation.isPending}
                >
                  {activeChallenges.map((challenge) => (
                    <option key={challenge.id} value={challenge.id}>
                      {challenge.title}
                    </option>
                  ))}
                </select>
              </label>

              {selectedChallenge ? (
                <div className="submission-challenge-preview">
                  <div className="dashboard-card-title-row">
                    <h3>{selectedChallenge.title}</h3>
                    <span className="points-pill">{selectedChallenge.points} points</span>
                  </div>
                  {selectedChallenge.description ? (
                    <p>{selectedChallenge.description}</p>
                  ) : (
                    <p className="muted-text">No description provided.</p>
                  )}
                </div>
              ) : null}

              <label className="submission-field">
                <span>Proof image</span>
                <input
                  key={fileInputKey}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={submissionMutation.isPending}
                />
              </label>

              {submissionProgressMessage ? <p className="submission-progress">{submissionProgressMessage}</p> : null}
              {submissionError ? <p className="submission-error">{submissionError}</p> : null}
              {submissionMessage ? <p className="submission-success">{submissionMessage}</p> : null}

              <button
                type="submit"
                className="secondary-button"
                disabled={submissionMutation.isPending || activeChallenges.length === 0}
              >
                {submissionMutation.isPending
                  ? workflowStage === 'uploading'
                    ? 'Uploading…'
                    : 'Submitting…'
                  : 'Submit proof'}
              </button>
            </form>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Members</p>
              <h2>Family members</h2>
            </div>
          </div>

          {membersQuery.isPending ? <p className="status-message status-message-inline">Loading members…</p> : null}

          {!membersQuery.isPending && membersQuery.error ? (
            <p className="state-message error-state">{getErrorMessage(membersQuery.error, 'Failed to load members.')}</p>
          ) : null}

          {!membersQuery.isPending && !membersQuery.error && orderedMembers.length === 0 ? (
            <p className="state-message empty-state">No family members were returned for this family.</p>
          ) : null}

          {!membersQuery.isPending && !membersQuery.error && orderedMembers.length > 0 ? (
            <div className="dashboard-card-list">
              {orderedMembers.map((member) => (
                <article key={`${member.family_id}-${member.user_id}`} className="dashboard-card family-member-card">
                  <h3>{member.user_id}</h3>
                  <p className="dashboard-meta">Joined {formatDateTime(member.joined_at)}</p>
                </article>
              ))}
            </div>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Submissions</p>
              <h2>Submission history</h2>
            </div>
          </div>

          {submissionsQuery.isPending ? <p className="status-message status-message-inline">Loading submissions…</p> : null}

          {!submissionsQuery.isPending && submissionsQuery.error ? (
            <p className="state-message error-state">
              {getErrorMessage(submissionsQuery.error, 'Failed to load submissions.')}
            </p>
          ) : null}

          {!submissionsQuery.isPending && !submissionsQuery.error && orderedSubmissions.length === 0 ? (
            <p className="state-message empty-state">No submissions have been recorded for this family yet.</p>
          ) : null}

          {!submissionsQuery.isPending && !submissionsQuery.error && orderedSubmissions.length > 0 ? (
            <div className="dashboard-card-list">
              {orderedSubmissions.map((submission) => {
                const status = submission.status.toLowerCase()
                const statusClassName = `submission-status-pill submission-status-${status.replaceAll(' ', '-')}`

                return (
                  <article key={submission.id} className="dashboard-card submission-card">
                    <div className="dashboard-card-title-row">
                      <h3>{getSubmissionChallengeLabel(submission, completedChallengeTitles)}</h3>
                      <span className={statusClassName}>{formatStatusLabel(submission.status)}</span>
                    </div>
                    <p className="dashboard-meta">Submitted {formatDateTime(submission.submitted_at)}</p>
                    <p className="dashboard-meta">Submission ID: {submission.id}</p>
                    <p className="dashboard-meta">Challenge ID: {submission.challenge_id}</p>
                    {submission.reviewed_at ? <p className="dashboard-meta">Reviewed {formatDateTime(submission.reviewed_at)}</p> : null}
                    {submission.review_note ? <p>{submission.review_note}</p> : null}
                    {submission.proof_path ? <p className="muted-text">Proof path available in the API response.</p> : null}
                  </article>
                )
              })}
            </div>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Completed</p>
              <h2>Completed challenges</h2>
            </div>
          </div>

          {completedChallengesQuery.isPending ? (
            <p className="status-message status-message-inline">Loading completed challenges…</p>
          ) : null}

          {!completedChallengesQuery.isPending && completedChallengesQuery.error ? (
            <p className="state-message error-state">
              {getErrorMessage(completedChallengesQuery.error, 'Failed to load completed challenges.')}
            </p>
          ) : null}

          {!completedChallengesQuery.isPending && !completedChallengesQuery.error && orderedCompletedChallenges.length === 0 ? (
            <p className="state-message empty-state">No completed challenges are available yet.</p>
          ) : null}

          {!completedChallengesQuery.isPending && !completedChallengesQuery.error && orderedCompletedChallenges.length > 0 ? (
            <div className="dashboard-card-list">
              {orderedCompletedChallenges.map((challenge) => (
                <article key={challenge.id} className="dashboard-card dashboard-info-card">
                  <div className="dashboard-card-title-row">
                    <h3>{challenge.title}</h3>
                    <span className="points-pill">{challenge.points} points</span>
                  </div>
                  {challenge.description ? <p>{challenge.description}</p> : <p className="muted-text">No description provided.</p>}
                  <p className="dashboard-meta">Challenge ID: {challenge.id}</p>
                </article>
              ))}
            </div>
          ) : null}
        </article>
      </section>
    </main>
  )
}