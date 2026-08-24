import { apiRequest } from './client'

export type SubmissionReviewStatus = 'approved' | 'rejected'

export type SubmissionParticipant = {
  id?: string
  email?: string | null
  name?: string | null
  full_name?: string | null
  display_name?: string | null
  first_name?: string | null
  last_name?: string | null
}

export type SubmissionFamilySummary = {
  id?: string
  name?: string | null
}

export type SubmissionChallengeSummary = {
  id?: string
  title?: string | null
  name?: string | null
}

export type SubmissionReviewItem = {
  id: string
  organization_id: string
  family_id: string
  challenge_id: string
  submitted_by: string
  status: string
  proof_path: string | null
  submitted_at: string
  reviewed_by: string | null
  reviewed_at: string | null
  review_note: string | null
  family?: SubmissionFamilySummary | null
  challenge?: SubmissionChallengeSummary | null
  submitter?: SubmissionParticipant | null
  family_name?: string | null
  familyName?: string | null
  challenge_title?: string | null
  challenge_name?: string | null
  challengeTitle?: string | null
  submitter_name?: string | null
  submitter_email?: string | null
  submitterName?: string | null
}

export async function getOrganizationPendingSubmissions(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}/submissions/pending`, {
    auth: true,
  }) as Promise<SubmissionReviewItem[]>
}

export async function reviewOrganizationSubmission(
  organizationId: string,
  submissionId: string,
  status: SubmissionReviewStatus,
) {
  return apiRequest(`/organizations/${organizationId}/submissions/${submissionId}/status`, {
    auth: true,
    method: 'PATCH',
    body: {
      status,
    },
  }) as Promise<SubmissionReviewItem>
}