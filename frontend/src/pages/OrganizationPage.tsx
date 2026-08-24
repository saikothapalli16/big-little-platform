import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getOrganization,
  getOrganizationChallenges,
  getOrganizationEvents,
  getOrganizationLeaderboard,
  getOrganizationMyFamilies,
  organizationQueryKeys,
} from '../api/organizations'
import { useAuth } from '../auth/AuthProvider'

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

export default function OrganizationPage() {
  const { organizationId } = useParams()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const [currentTime] = useState(() => Date.now())

  const organizationQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.detail(organizationId) : organizationQueryKeys.detail(''),
    queryFn: () => getOrganization(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const familiesQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.myFamilies(organizationId) : organizationQueryKeys.myFamilies(''),
    queryFn: () => getOrganizationMyFamilies(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const challengesQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.challenges(organizationId) : organizationQueryKeys.challenges(''),
    queryFn: () => getOrganizationChallenges(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const eventsQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.events(organizationId) : organizationQueryKeys.events(''),
    queryFn: () => getOrganizationEvents(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const leaderboardQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.leaderboard(organizationId) : organizationQueryKeys.leaderboard(''),
    queryFn: () => getOrganizationLeaderboard(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const isAdmin = organizationQuery.data?.membership_role === 'admin'

  const activeChallenges = (challengesQuery.data ?? []).filter((challenge) => challenge.active)
  const upcomingEvents = (eventsQuery.data ?? [])
    .filter((event) => new Date(event.starts_at).getTime() >= currentTime)
    .slice()
    .sort((firstEvent, secondEvent) => new Date(firstEvent.starts_at).getTime() - new Date(secondEvent.starts_at).getTime())

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (logoutError) {
      console.error('Sign out failed:', logoutError)
    }
  }

  return (
    <main className="organizations-shell organization-dashboard-shell">
      <section className="organization-dashboard-header-card">
        <div>
          <p className="eyebrow">Authenticated</p>
          <h1>{organizationQuery.data?.name ?? 'Organization dashboard'}</h1>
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
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate(`/organizations/${organizationId}/admin/submissions`)}
              >
                Review submissions
              </button>
            </>
          ) : null}
          <button type="button" className="secondary-button" onClick={() => navigate('/organizations')}>
            Back to organizations
          </button>
          <button type="button" className="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </section>

      <section className="organization-dashboard-summary-card">
        <p className="eyebrow">Organization</p>
        {organizationQuery.isPending ? (
          <p className="status-message status-message-inline">Loading organization…</p>
        ) : null}

        {!organizationQuery.isPending && organizationQuery.error ? (
          <p className="state-message error-state">
            {getErrorMessage(organizationQuery.error, 'Failed to load organization.')}
          </p>
        ) : null}

        {!organizationQuery.isPending && !organizationQuery.error ? (
          <>
            <h2>{organizationQuery.data?.name}</h2>
            <p className="organization-id">/{organizationQuery.data?.slug}</p>
            <p className="organization-created-at">Organization ID: {organizationId}</p>
          </>
        ) : null}
      </section>

      <section className="organization-dashboard-grid" aria-live="polite">
        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Family</p>
              <h2>Your family groups</h2>
            </div>
          </div>

          {familiesQuery.isPending ? (
            <p className="status-message status-message-inline">Loading families…</p>
          ) : null}

          {!familiesQuery.isPending && familiesQuery.error ? (
            <p className="state-message error-state">
              {getErrorMessage(familiesQuery.error, 'Failed to load your families.')}
            </p>
          ) : null}

          {!familiesQuery.isPending && !familiesQuery.error && (familiesQuery.data?.length ?? 0) === 0 ? (
            <p className="state-message empty-state">You are not assigned to a family in this organization yet.</p>
          ) : null}

          {!familiesQuery.isPending && !familiesQuery.error && (familiesQuery.data?.length ?? 0) > 0 ? (
            <div className="dashboard-card-list">
              {familiesQuery.data?.map((family) => (
                <button
                  key={family.id}
                  type="button"
                  className="dashboard-card button-card"
                  onClick={() => navigate(`/organizations/${organizationId}/families/${family.id}`)}
                >
                  <h3>{family.name}</h3>
                  <p className="organization-id">{family.id}</p>
                </button>
              ))}
            </div>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Challenges</p>
              <h2>Active challenges</h2>
            </div>
          </div>

          {challengesQuery.isPending ? (
            <p className="status-message status-message-inline">Loading challenges…</p>
          ) : null}

          {!challengesQuery.isPending && challengesQuery.error ? (
            <p className="state-message error-state">
              {getErrorMessage(challengesQuery.error, 'Failed to load challenges.')}
            </p>
          ) : null}

          {!challengesQuery.isPending && !challengesQuery.error && activeChallenges.length === 0 ? (
            <p className="state-message empty-state">No active challenges are available right now.</p>
          ) : null}

          {!challengesQuery.isPending && !challengesQuery.error && activeChallenges.length > 0 ? (
            <div className="dashboard-card-list">
              {activeChallenges.map((challenge) => (
                <article key={challenge.id} className="dashboard-card dashboard-info-card">
                  <div className="dashboard-card-title-row">
                    <h3>{challenge.title}</h3>
                    <span className="points-pill">{challenge.points} points</span>
                  </div>
                  {challenge.description ? <p>{challenge.description}</p> : <p className="muted-text">No description provided.</p>}
                </article>
              ))}
            </div>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Events</p>
              <h2>Upcoming events</h2>
            </div>
          </div>

          {eventsQuery.isPending ? (
            <p className="status-message status-message-inline">Loading events…</p>
          ) : null}

          {!eventsQuery.isPending && eventsQuery.error ? (
            <p className="state-message error-state">{getErrorMessage(eventsQuery.error, 'Failed to load events.')}</p>
          ) : null}

          {!eventsQuery.isPending && !eventsQuery.error && upcomingEvents.length === 0 ? (
            <p className="state-message empty-state">No upcoming events are scheduled.</p>
          ) : null}

          {!eventsQuery.isPending && !eventsQuery.error && upcomingEvents.length > 0 ? (
            <div className="dashboard-card-list">
              {upcomingEvents.map((event) => {
                const startsAt = formatDateTime(event.starts_at)
                const endsAt = event.ends_at ? formatDateTime(event.ends_at) : null

                return (
                  <button
                    key={event.id}
                    type="button"
                    className="dashboard-card dashboard-info-card button-card"
                    onClick={() => navigate(`/organizations/${organizationId}/events/${event.id}`)}
                  >
                    <h3>{event.name}</h3>
                    {event.description ? <p>{event.description}</p> : <p className="muted-text">No description provided.</p>}
                    <p className="dashboard-meta">Starts {startsAt}</p>
                    {endsAt ? <p className="dashboard-meta">Ends {endsAt}</p> : null}
                  </button>
                )
              })}
            </div>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Leaderboard</p>
              <h2>Family standings</h2>
            </div>
          </div>

          {leaderboardQuery.isPending ? (
            <p className="status-message status-message-inline">Loading leaderboard…</p>
          ) : null}

          {!leaderboardQuery.isPending && leaderboardQuery.error ? (
            <p className="state-message error-state">
              {getErrorMessage(leaderboardQuery.error, 'Failed to load the leaderboard.')}
            </p>
          ) : null}

          {!leaderboardQuery.isPending && !leaderboardQuery.error && (leaderboardQuery.data?.length ?? 0) === 0 ? (
            <p className="state-message empty-state">No leaderboard entries are available yet.</p>
          ) : null}

          {!leaderboardQuery.isPending && !leaderboardQuery.error && (leaderboardQuery.data?.length ?? 0) > 0 ? (
            <ol className="leaderboard-list">
              {leaderboardQuery.data?.map((entry, index) => (
                <li key={entry.id} className="leaderboard-row">
                  <span className="leaderboard-rank">{index + 1}</span>
                  <span className="leaderboard-name">{entry.name}</span>
                  <span className="leaderboard-points">{entry.points}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </article>
      </section>
    </main>
  )
}