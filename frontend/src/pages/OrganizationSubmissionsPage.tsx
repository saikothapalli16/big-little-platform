import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  Navigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'

import {
  familyQueryKeys,
} from '../api/families'

import {
  organizationQueryKeys,
} from '../api/organizations'

import {
  getOrganizationPendingSubmissions,
  reviewOrganizationSubmission,
  type SubmissionReviewItem,
  type SubmissionReviewStatus,
} from '../api/submissions'

import { supabase } from '../lib/supabase'

import type {
  OrganizationLayoutContext,
} from '../components/OrganizationLayout'

export default function OrganizationSubmissionsPage() {
  const { organizationId } = useParams()
  const queryClient = useQueryClient()

  const { isAdmin } =
    useOutletContext<OrganizationLayoutContext>()

  const submissionsQuery = useQuery({
    queryKey:
      organizationQueryKeys.pendingSubmissions(
        organizationId ?? '',
      ),

    queryFn: () =>
      getOrganizationPendingSubmissions(
        organizationId ?? '',
      ),

    enabled: Boolean(organizationId && isAdmin),
  })

  const reviewMutation = useMutation({
    mutationFn: ({
      submission,
      status,
    }: {
      submission: SubmissionReviewItem
      status: SubmissionReviewStatus
    }) =>
      reviewOrganizationSubmission(
        organizationId ?? '',
        submission.id,
        status,
      ),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey:
            organizationQueryKeys.pendingSubmissions(
              organizationId ?? '',
            ),
        }),

        queryClient.invalidateQueries({
          queryKey:
            organizationQueryKeys.leaderboard(
              organizationId ?? '',
            ),
        }),

        queryClient.invalidateQueries({
          queryKey: familyQueryKeys.submissions(
            organizationId ?? '',
            variables.submission.family_id,
          ),
        }),
      ])
    },
  })

  if (!isAdmin) {
    return (
      <Navigate
        to={`/organizations/${organizationId}`}
        replace
      />
    )
  }

  const submissions =
    submissionsQuery.data ?? []

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Submissions</h1>
          <p>
            Review pending challenge submissions.
          </p>
        </div>

        <span className="badge">
          {submissions.length} pending
        </span>
      </header>

      <section className="submission-list">
        {submissions.map((submission) => (
          <SubmissionCard
            key={submission.id}
            submission={submission}
            disabled={reviewMutation.isPending}
            onReview={(status) =>
              reviewMutation.mutate({
                submission,
                status,
              })
            }
          />
        ))}

        {submissions.length === 0 && (
          <div className="card">
            <p className="muted">
              No submissions waiting for review.
            </p>
          </div>
        )}
      </section>
    </>
  )
}

function SubmissionCard({
  submission,
  disabled,
  onReview,
}: {
  submission: SubmissionReviewItem
  disabled: boolean
  onReview: (
    status: SubmissionReviewStatus,
  ) => void
}) {
  const proofQuery = useQuery({
    queryKey: [
      'proof-url',
      submission.proof_path,
    ],

    queryFn: async () => {
      if (!submission.proof_path) {
        return null
      }

      const { data, error } =
        await supabase.storage
          .from('Proof')
          .createSignedUrl(
            submission.proof_path,
            3600,
          )

      if (error) throw error

      return data.signedUrl
    },

    enabled: Boolean(submission.proof_path),
  })

  const challenge =
    submission.challenge?.title ??
    submission.challenge_title ??
    'Challenge'

  const family =
    submission.family?.name ??
    submission.family_name ??
    'Family'

  const submitter =
    submission.submitter?.display_name ??
    submission.submitter?.full_name ??
    submission.submitter?.name ??
    submission.submitter_email ??
    'Member'

  return (
    <article className="submission-card">
      {proofQuery.data && (
        <a
          href={proofQuery.data}
          target="_blank"
          rel="noreferrer"
        >
          <img
            className="proof-image"
            src={proofQuery.data}
            alt="Submission proof"
          />
        </a>
      )}

      <div className="submission-info">
        <h2>{challenge}</h2>

        <p>
          {family} · submitted by {submitter}
        </p>

        <p className="muted">
          {new Date(
            submission.submitted_at,
          ).toLocaleString()}
        </p>
      </div>

      <div className="submission-actions">
        <button
          className="secondary-button danger"
          disabled={disabled}
          onClick={() => onReview('rejected')}
        >
          Reject
        </button>

        <button
          className="primary-button"
          disabled={disabled}
          onClick={() => onReview('approved')}
        >
          Approve
        </button>
      </div>
    </article>
  )
}