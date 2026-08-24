import { useState, type FormEvent } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useParams } from 'react-router-dom'

import {
  createFamilyChallengeSubmission,
  familyQueryKeys,
  getFamily,
  getFamilyMembers,
  getFamilySubmissions,
} from '../api/families'

import {
  getOrganizationChallenges,
  organizationQueryKeys,
} from '../api/organizations'

import { supabase } from '../lib/supabase'

export default function OrganizationFamilyPage() {
  const { organizationId, familyId } = useParams()
  const queryClient = useQueryClient()

  const [challengeId, setChallengeId] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const familyQuery = useQuery({
    queryKey: familyQueryKeys.detail(
      organizationId ?? '',
      familyId ?? '',
    ),
    queryFn: () =>
      getFamily(
        organizationId ?? '',
        familyId ?? '',
      ),
    enabled: Boolean(organizationId && familyId),
  })

  const membersQuery = useQuery({
    queryKey: familyQueryKeys.members(
      organizationId ?? '',
      familyId ?? '',
    ),
    queryFn: () =>
      getFamilyMembers(
        organizationId ?? '',
        familyId ?? '',
      ),
    enabled: Boolean(organizationId && familyId),
  })

  const challengesQuery = useQuery({
    queryKey: organizationQueryKeys.challenges(
      organizationId ?? '',
    ),
    queryFn: () =>
      getOrganizationChallenges(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const submissionsQuery = useQuery({
    queryKey: familyQueryKeys.submissions(
      organizationId ?? '',
      familyId ?? '',
    ),
    queryFn: () =>
      getFamilySubmissions(
        organizationId ?? '',
        familyId ?? '',
      ),
    enabled: Boolean(organizationId && familyId),
  })

  const challenges = (challengesQuery.data ?? [])
    .filter((challenge) => challenge.active)

  const selectedChallengeId =
    challengeId || challenges[0]?.id || ''

  const submissionMutation = useMutation({
    mutationFn: async () => {
      if (
        !organizationId ||
        !familyId ||
        !selectedChallengeId ||
        !file
      ) {
        throw new Error(
          'Select a challenge and proof image.',
        )
      }

      if (!file.type.startsWith('image/')) {
        throw new Error('Proof must be an image.')
      }

      const extension =
        file.name.includes('.')
          ? `.${file.name.split('.').pop()}`
          : ''

      const path =
        `organizations/${organizationId}` +
        `/families/${familyId}` +
        `/challenges/${selectedChallengeId}` +
        `/${crypto.randomUUID()}${extension}`

      const { data, error } = await supabase.storage
        .from('Proof')
        .upload(path, file, {
          contentType: file.type,
        })

      if (error) {
        throw error
      }

      return createFamilyChallengeSubmission(
        organizationId,
        familyId,
        selectedChallengeId,
        data.path,
      )
    },

    onSuccess: async () => {
      setFile(null)
      setChallengeId('')

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: familyQueryKeys.submissions(
            organizationId ?? '',
            familyId ?? '',
          ),
        }),

        queryClient.invalidateQueries({
          queryKey: organizationQueryKeys.leaderboard(
            organizationId ?? '',
          ),
        }),
      ])
    },
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submissionMutation.mutate()
  }

  const submissions = [
    ...(submissionsQuery.data ?? []),
  ].sort(
    (a, b) =>
      new Date(b.submitted_at).getTime() -
      new Date(a.submitted_at).getTime(),
  )

  return (
    <>
      <header className="page-header">
        <div>
          <h1>
            {familyQuery.data?.name ?? 'Family'}
          </h1>

          <p>
            {membersQuery.data?.length ?? 0} members
          </p>
        </div>
      </header>

      <section className="card">
        <h2>Submit a challenge</h2>

        <form
          className="simple-form"
          onSubmit={handleSubmit}
        >
          <label>
            Challenge

            <select
              value={selectedChallengeId}
              onChange={(event) =>
                setChallengeId(event.target.value)
              }
            >
              {challenges.map((challenge) => (
                <option
                  value={challenge.id}
                  key={challenge.id}
                >
                  {challenge.title} — {challenge.points} pts
                </option>
              ))}
            </select>
          </label>

          <label>
            Proof image

            <input
              type="file"
              accept="image/*"
              onChange={(event) =>
                setFile(
                  event.target.files?.[0] ?? null,
                )
              }
            />
          </label>

          <button
            className="primary-button"
            disabled={
              submissionMutation.isPending ||
              !file ||
              !selectedChallengeId
            }
          >
            {submissionMutation.isPending
              ? 'Submitting...'
              : 'Submit challenge'}
          </button>

          {submissionMutation.error && (
            <p className="error">
              {submissionMutation.error instanceof Error
                ? submissionMutation.error.message
                : 'Submission failed.'}
            </p>
          )}

          {submissionMutation.isSuccess && (
            <p className="success">
              Submission sent for review.
            </p>
          )}
        </form>
      </section>

      <section className="card">
        <h2>Submission history</h2>

        {submissions.map((submission) => (
          <div
            className="list-row"
            key={submission.id}
          >
            <div>
              <strong>
                {submission.challenge?.title ??
                  submission.challenge_title ??
                  'Challenge'}
              </strong>

              <p>
                {new Date(
                  submission.submitted_at,
                ).toLocaleString()}
              </p>
            </div>

            <span
              className={`status ${submission.status}`}
            >
              {submission.status}
            </span>
          </div>
        ))}

        {submissions.length === 0 && (
          <p className="muted">
            No submissions yet.
          </p>
        )}
      </section>
    </>
  )
}