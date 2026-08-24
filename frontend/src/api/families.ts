import { apiRequest } from './client'
import type { Challenge, Family } from './organizations'

export type FamilyMember = {
  family_id: string
  user_id: string
  joined_at: string
}

export type FamilySubmission = {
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
  challenge?: Challenge | null
  challenge_title?: string | null
  challenge_name?: string | null
  challengeTitle?: string | null
}

export const familyQueryKeys = {
  detail: (organizationId: string, familyId: string) => ['organizations', organizationId, 'families', familyId] as const,
  members: (organizationId: string, familyId: string) =>
    ['organizations', organizationId, 'families', familyId, 'members'] as const,
  submissions: (organizationId: string, familyId: string) =>
    ['organizations', organizationId, 'families', familyId, 'submissions'] as const,
  completedChallenges: (organizationId: string, familyId: string) =>
    ['organizations', organizationId, 'families', familyId, 'challenges', 'completed'] as const,
}

export async function getFamily(organizationId: string, familyId: string) {
  return apiRequest(`/organizations/${organizationId}/families/${familyId}`, {
    auth: true,
  }) as Promise<Family>
}

export async function getFamilyMembers(organizationId: string, familyId: string) {
  return apiRequest(`/organizations/${organizationId}/families/${familyId}/members`, {
    auth: true,
  }) as Promise<FamilyMember[]>
}

export async function getFamilySubmissions(organizationId: string, familyId: string) {
  return apiRequest(`/organizations/${organizationId}/families/${familyId}/submissions`, {
    auth: true,
  }) as Promise<FamilySubmission[]>
}

export async function getFamilyCompletedChallenges(organizationId: string, familyId: string) {
  return apiRequest(`/organizations/${organizationId}/families/${familyId}/challenges/completed`, {
    auth: true,
  }) as Promise<Challenge[]>
}

export async function createFamilyChallengeSubmission(
  organizationId: string,
  familyId: string,
  challengeId: string,
  proofPath: string,
) {
  return apiRequest(`/organizations/${organizationId}/families/${familyId}/challenges/${challengeId}/submissions`, {
    auth: true,
    method: 'POST',
    body: {
      proof_path: proofPath,
    },
  }) as Promise<FamilySubmission>
}