import { apiRequest } from './client'
import { familyQueryKeys, getFamily } from './families'

export type Organization = {
  id: string
  name: string
  slug: string
  created_at: string
  membership_role?: string | null
}

export type Family = {
  id: string
  organization_id: string
  name: string
  created_at: string
}

export type Challenge = {
  id: string
  organization_id: string
  title: string
  description: string | null
  points: number
  active: boolean
  created_at: string
}

export type Event = {
  id: string
  organization_id: string
  name: string
  description: string | null
  starts_at: string
  ends_at: string | null
  created_at: string
}

export type LeaderboardEntry = {
  id: string
  name: string
  points: number
}

export const organizationQueryKeys = {
  all: ['organizations'] as const,
  detail: (organizationId: string) => ['organizations', organizationId] as const,
  myFamilies: (organizationId: string) => ['organizations', organizationId, 'my-families'] as const,
  challenges: (organizationId: string) => ['organizations', organizationId, 'challenges'] as const,
  adminChallenges: (organizationId: string) => ['organizations', organizationId, 'admin', 'challenges'] as const,
  events: (organizationId: string) => ['organizations', organizationId, 'events'] as const,
  adminEvents: (organizationId: string) => ['organizations', organizationId, 'admin', 'events'] as const,
  eventDetail: (organizationId: string, eventId: string) => ['organizations', organizationId, 'events', eventId] as const,
  leaderboard: (organizationId: string) => ['organizations', organizationId, 'leaderboard'] as const,
  pendingSubmissions: (organizationId: string) => ['organizations', organizationId, 'submissions', 'pending'] as const,
  familyDetail: (organizationId: string, familyId: string) => familyQueryKeys.detail(organizationId, familyId),
}

export async function getOrganizations() {
  return apiRequest('/organizations', {
    auth: true,
  }) as Promise<Organization[]>
}

export async function getOrganization(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}`, {
    auth: true,
  }) as Promise<Organization>
}

export async function getOrganizationMyFamilies(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}/my-families`, {
    auth: true,
  }) as Promise<Family[]>
}

export async function getOrganizationChallenges(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}/challenges`, {
    auth: true,
  }) as Promise<Challenge[]>
}

export async function getOrganizationAdminChallenges(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}/admin/challenges`, {
    auth: true,
  }) as Promise<Challenge[]>
}

export type ChallengeCreateRequest = {
  title: string
  description: string | null
  points: number
}

export type ChallengeUpdateRequest = {
  title?: string
  description?: string | null
  points?: number
  active?: boolean
}

export async function createOrganizationChallenge(organizationId: string, request: ChallengeCreateRequest) {
  return apiRequest(`/organizations/${organizationId}/challenges`, {
    auth: true,
    method: 'POST',
    body: request,
  }) as Promise<Challenge>
}

export async function updateOrganizationChallenge(
  organizationId: string,
  challengeId: string,
  request: ChallengeUpdateRequest,
) {
  return apiRequest(`/organizations/${organizationId}/challenges/${challengeId}`, {
    auth: true,
    method: 'PATCH',
    body: request,
  }) as Promise<Challenge>
}

export async function getOrganizationEvents(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}/events`, {
    auth: true,
  }) as Promise<Event[]>
}

export async function getOrganizationEvent(organizationId: string, eventId: string) {
  return apiRequest(`/organizations/${organizationId}/events/${eventId}`, {
    auth: true,
  }) as Promise<Event>
}

export type EventCreateRequest = {
  name: string
  description: string | null
  starts_at: string
  ends_at: string | null
}

export type EventUpdateRequest = {
  name?: string
  description?: string | null
  starts_at?: string
  ends_at?: string | null
}

export async function createOrganizationEvent(organizationId: string, request: EventCreateRequest) {
  return apiRequest(`/organizations/${organizationId}/events`, {
    auth: true,
    method: 'POST',
    body: request,
  }) as Promise<Event>
}

export async function updateOrganizationEvent(
  organizationId: string,
  eventId: string,
  request: EventUpdateRequest,
) {
  return apiRequest(`/organizations/${organizationId}/events/${eventId}`, {
    auth: true,
    method: 'PATCH',
    body: request,
  }) as Promise<Event>
}

export async function getOrganizationLeaderboard(organizationId: string) {
  return apiRequest(`/organizations/${organizationId}/leaderboard`, {
    auth: true,
  }) as Promise<LeaderboardEntry[]>
}

export async function getOrganizationFamily(organizationId: string, familyId: string) {
  return getFamily(organizationId, familyId)
}