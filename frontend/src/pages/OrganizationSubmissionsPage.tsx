import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { familyQueryKeys } from '../api/families'
import { getOrganization, organizationQueryKeys } from '../api/organizations'
import {
  getOrganizationPendingSubmissions,
  reviewOrganizationSubmission,
  type SubmissionReviewItem,
  type SubmissionReviewStatus,
} from '../api/submissions'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'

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

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function getParticipantName(participant: SubmissionReviewItem['submitter']) {
  if (!participant) {
    return null
  }

  const derivedName = [participant.first_name, participant.last_name].filter(Boolean).join(' ')

  return (
    participant.display_name ??
    participant.full_name ??
    participant.name ??
    (derivedName || null) ??
    participant.email ??
    participant.id ??
    null
  )
}

function getFamilyLabel(submission: SubmissionReviewItem) {
  return submission.family?.name ?? submission.family_name ?? submission.familyName ?? submission.family_id
}

function getChallengeLabel(submission: SubmissionReviewItem) {
  return (
    submission.challenge?.title ??
    submission.challenge_title ??
    submission.challenge_name ??
    submission.challengeTitle ??
    submission.challenge_id
  )
}

function getSubmitterLabel(submission: SubmissionReviewItem) {
  return getParticipantName(submission.submitter) ?? submission.submitter_name ?? submission.submitter_email ?? submission.submitted_by
}

function formatStatusLabel(status: string) {
  return status
    .replaceAll('_', ' ')
    .trim()
    .replace(/^./, (character) => character.toUpperCase())
}

function getFileNameFromPath(path: string) {
  const segments = path.split('/')

  return segments[segments.length - 1] || path
}

function isImagePath(path: string) {
  return /\.(avif|bmp|gif|heic|heif|jpeg|jpg|png|svg|webp)$/i.test(path)
}

function getStatusClass(status: string) {
  if (status === 'approved') {
    return 'submission-status-approved'
  }

  if (status === 'rejected') {
    return 'submission-status-rejected'
  }

  return 'submission-status-pending'
}

function SubmissionProofPreview({ proofPath }: { proofPath: string | null }) {
  const proofQuery = useQuery({
    queryKey: ['submission-proof-url', proofPath ?? ''],
    queryFn: async () => {
      if (!proofPath) {
        return null
      }

      const { data, error } = await supabase.storage.from('Proof').createSignedUrl(proofPath, 60 * 60)

      if (error) {
        throw new Error(error.message)
      }

      return data?.signedUrl ?? null
    },
    enabled: Boolean(proofPath),
  })

  if (!proofPath) {
    return <p className="muted-text">No proof file was attached.</p>
  }

  if (proofQuery.isPending) {
    return <p className="status-message status-message-inline">Resolving proof file…</p>
  }

  if (proofQuery.error || !proofQuery.data) {
    return (
      <div className="submission-proof-fallback">
        <p className="muted-text">Proof file path: {proofPath}</p>
        <p className="muted-text">The file could not be resolved from storage.</p>
      </div>
    )
  }

  if (!isImagePath(proofPath)) {
    return (
      <a className="submission-proof-file-link" href={proofQuery.data} target="_blank" rel="noreferrer">
        <div className="submission-proof-fallback submission-proof-file-card">
          <p className="submission-proof-file-title">Open proof file</p>
          <p className="muted-text">{getFileNameFromPath(proofPath)}</p>
        </div>
      </a>
    )
  }

  return (
    <a className="submission-proof-link" href={proofQuery.data} target="_blank" rel="noreferrer">
      <img className="submission-proof-image" src={proofQuery.data} alt="Submission proof" loading="lazy" />
    </a>
  )
}

function SubmissionReviewCard({
  submission,
  onReview,
  pendingReviewId,
  isReviewing,
}: {
  submission: SubmissionReviewItem
  onReview: (submission: SubmissionReviewItem, status: SubmissionReviewStatus) => void
  pendingReviewId: string | null
  isReviewing: boolean
}) {
  const submittedAt = formatDateTime(submission.submitted_at)
  const statusClass = getStatusClass(submission.status)
  const isSubmitting = pendingReviewId === submission.id

  return (
    <article className="dashboard-card submission-review-card">
      <div className="dashboard-card-title-row submission-review-title-row">
        <div>
          <h3>{getChallengeLabel(submission)}</h3>
          <p className="muted-text">Family: {getFamilyLabel(submission)}</p>
        </div>
        <span className={`submission-status-pill ${statusClass}`}>{formatStatusLabel(submission.status)}</span>
      </div>

      <div className="submission-review-meta-grid">
        <div>
          <p className="submission-review-meta-label">Submitted by</p>
          <p>{getSubmitterLabel(submission)}</p>
        </div>
        <div>
          <p className="submission-review-meta-label">Submitted at</p>
          <p>{submittedAt}</p>
        </div>
        <div>
          <p className="submission-review-meta-label">Submission ID</p>
          <p className="submission-review-mono">{submission.id}</p>
        </div>
        <div>
          <p className="submission-review-meta-label">Proof path</p>
          <p className="submission-review-mono">{submission.proof_path ?? 'Not provided'}</p>
        </div>
      </div>

      <div className="submission-review-proof">
        <SubmissionProofPreview proofPath={submission.proof_path} />
      </div>

      <div className="submission-review-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={isReviewing}
          onClick={() => onReview(submission, 'approved')}
        >
          {isSubmitting ? 'Approving…' : 'Approve'}
        </button>
        <button
          type="button"
          className="secondary-button submission-reject-button"
          disabled={isReviewing}
          onClick={() => onReview(submission, 'rejected')}
        >
          {isSubmitting ? 'Rejecting…' : 'Reject'}
        </button>
      </div>
    </article>
  )
}

export default function OrganizationSubmissionsPage() {
  const { organizationId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, signOut } = useAuth()

  const organizationQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.detail(organizationId) : organizationQueryKeys.detail(''),
    queryFn: () => getOrganization(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const isAdmin = organizationQuery.data?.membership_role === 'admin'

  const pendingSubmissionsQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.pendingSubmissions(organizationId) : organizationQueryKeys.pendingSubmissions(''),
    queryFn: () => getOrganizationPendingSubmissions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const reviewMutation = useMutation({
    mutationFn: async ({ submission, status }: { submission: SubmissionReviewItem; status: SubmissionReviewStatus }) => {
      if (!organizationId) {
        throw new Error('Missing organization route parameter.')
      }

      return reviewOrganizationSubmission(organizationId, submission.id, status)
    },
    onSuccess: async (_updatedSubmission, variables) => {
      if (!organizationId) {
        return
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.pendingSubmissions(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.leaderboard(organizationId) }),
        queryClient.invalidateQueries({ queryKey: familyQueryKeys.submissions(organizationId, variables.submission.family_id) }),
        queryClient.invalidateQueries({ queryKey: familyQueryKeys.completedChallenges(organizationId, variables.submission.family_id) }),
      ])
    },
  })

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (logoutError) {
      console.error('Sign out failed:', logoutError)
    }
  }

  const handleReview = (submission: SubmissionReviewItem, status: SubmissionReviewStatus) => {
    reviewMutation.mutate({ submission, status })
  }

  const isForbidden =
    pendingSubmissionsQuery.error instanceof ApiError && pendingSubmissionsQuery.error.status === 403

  return (
    <main className="organizations-shell organization-dashboard-shell submission-review-shell">
      <section className="organization-dashboard-header-card">
        <div>
          <p className="eyebrow">Admin review</p>
          <h1>{organizationQuery.data?.name ?? 'Pending submissions'}</h1>
          <p className="organization-user">{user?.email ?? 'Signed in user'}</p>
        </div>
        <div className="organization-dashboard-header-actions">
          {isAdmin ? (
            <>
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate(`/organizations/${organizationId}/admin/challenges`)}
              >
                Manage challenges
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate(`/organizations/${organizationId}/admin/events`)}
              >
                Manage events
              </button>
            </>
          ) : null}
          <button type="button" className="secondary-button" onClick={() => navigate(`/organizations/${organizationId}`)}>
            Back to organization
          </button>
          <button type="button" className="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </section>

      <section className="organization-dashboard-summary-card">
        <p className="eyebrow">Pending submissions</p>

        {organizationQuery.isPending ? <p className="status-message status-message-inline">Loading organization…</p> : null}

        {!organizationQuery.isPending && organizationQuery.error ? (
          <p className="state-message error-state">{getErrorMessage(organizationQuery.error, 'Failed to load organization.')}</p>
        ) : null}

        {!organizationQuery.isPending && !organizationQuery.error ? (
          <>
            <h2>{organizationQuery.data?.name}</h2>
            <p className="organization-id">/{organizationQuery.data?.slug}</p>
            <p className="organization-created-at">Organization ID: {organizationId}</p>
          </>
        ) : null}
      </section>

      {reviewMutation.error ? (
        <section className="dashboard-section-card review-banner-card">
          <p className="state-message error-state">{getErrorMessage(reviewMutation.error, 'Failed to update the submission status.')}</p>
        </section>
      ) : null}

      {isForbidden ? (
        <section className="dashboard-section-card review-banner-card">
          <p className="state-message error-state">You do not have permission to review submissions for this organization.</p>
        </section>
      ) : null}

      <section className="dashboard-section-card" aria-live="polite">
        {pendingSubmissionsQuery.isPending ? <p className="status-message status-message-inline">Loading pending submissions…</p> : null}

        {!pendingSubmissionsQuery.isPending && pendingSubmissionsQuery.error && !isForbidden ? (
          <p className="state-message error-state">
            {getErrorMessage(pendingSubmissionsQuery.error, 'Failed to load pending submissions.')}
          </p>
        ) : null}

        {!pendingSubmissionsQuery.isPending && !pendingSubmissionsQuery.error && (pendingSubmissionsQuery.data?.length ?? 0) === 0 ? (
          <p className="state-message empty-state">No pending submissions are waiting for review.</p>
        ) : null}

        {!pendingSubmissionsQuery.isPending && !pendingSubmissionsQuery.error && (pendingSubmissionsQuery.data?.length ?? 0) > 0 ? (
          <div className="submission-review-grid">
            {pendingSubmissionsQuery.data?.map((submission) => (
              <SubmissionReviewCard
                key={submission.id}
                submission={submission}
                onReview={handleReview}
                pendingReviewId={reviewMutation.isPending ? reviewMutation.variables?.submission.id ?? null : null}
                isReviewing={reviewMutation.isPending}
              />
            ))}
          </div>
        ) : null}
      </section>
    </main>
  )
}