import { useQuery } from '@tanstack/react-query'
import {
  Link,
  useOutletContext,
  useParams,
} from 'react-router-dom'

import {
  getOrganizationChallenges,
  getOrganizationEvents,
  getOrganizationLeaderboard,
  getOrganizationMyFamilies,
  organizationQueryKeys,
} from '../api/organizations'

import {
  getOrganizationPendingSubmissions,
} from '../api/submissions'

import type {
  OrganizationLayoutContext,
} from '../components/OrganizationLayout'

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function OrganizationPage() {
  const { organizationId } = useParams()

  const {
    organization,
    isAdmin,
  } = useOutletContext<OrganizationLayoutContext>()

  const familiesQuery = useQuery({
    queryKey: organizationQueryKeys.myFamilies(organizationId ?? ''),
    queryFn: () => getOrganizationMyFamilies(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const challengesQuery = useQuery({
    queryKey: organizationQueryKeys.challenges(organizationId ?? ''),
    queryFn: () => getOrganizationChallenges(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const eventsQuery = useQuery({
    queryKey: organizationQueryKeys.events(organizationId ?? ''),
    queryFn: () => getOrganizationEvents(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const leaderboardQuery = useQuery({
    queryKey: organizationQueryKeys.leaderboard(organizationId ?? ''),
    queryFn: () => getOrganizationLeaderboard(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const pendingQuery = useQuery({
    queryKey: organizationQueryKeys.pendingSubmissions(
      organizationId ?? '',
    ),
    queryFn: () =>
      getOrganizationPendingSubmissions(organizationId ?? ''),
    enabled: Boolean(organizationId && isAdmin),
  })

  const families = familiesQuery.data ?? []

  const challenges = (challengesQuery.data ?? [])
    .filter((challenge) => challenge.active)

  const events = (eventsQuery.data ?? [])
    .filter(
      (event) =>
        new Date(event.starts_at).getTime() >= Date.now(),
    )
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() -
        new Date(b.starts_at).getTime(),
    )

  const leaderboard = leaderboardQuery.data ?? []
  const pending = pendingQuery.data ?? []

  const firstFamily = families[0]

  const familyRanking = firstFamily
    ? leaderboard.findIndex(
        (entry) => entry.id === firstFamily.id,
      ) + 1
    : 0

  const familyPoints = firstFamily
    ? leaderboard.find(
        (entry) => entry.id === firstFamily.id,
      )?.points ?? 0
    : 0

  return (
    <>
      <header className="page-header">
        <div>
          <h1>{organization.name}</h1>
          <p>/{organization.slug}</p>
        </div>

        <span className="badge">
          {isAdmin ? 'Admin' : 'Member'}
        </span>
      </header>

      {isAdmin ? (
        <>
          <section className="stat-grid">
            <StatCard
              value={challenges.length}
              label="Active challenges"
            />

            <StatCard
              value={events.length}
              label="Upcoming events"
            />

            <StatCard
              value={pending.length}
              label="Pending submissions"
            />
          </section>

          <section className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h2>Submission queue</h2>

                <Link
                  to={`/organizations/${organizationId}/admin/submissions`}
                >
                  View all
                </Link>
              </div>

              {pending.slice(0, 5).map((submission) => (
                <div className="list-row" key={submission.id}>
                  <div>
                    <strong>
                      {submission.challenge?.title ??
                        submission.challenge_title ??
                        'Challenge submission'}
                    </strong>

                    <p>
                      {submission.family?.name ??
                        submission.family_name ??
                        'Family'}
                    </p>
                  </div>

                  <span>Review →</span>
                </div>
              ))}

              {pending.length === 0 && (
                <p className="muted">
                  No submissions waiting for review.
                </p>
              )}
            </div>

            <EventsCard
              organizationId={organizationId ?? ''}
              events={events}
            />
          </section>

          <LeaderboardCard leaderboard={leaderboard} />
        </>
      ) : (
        <>
          <section className="stat-grid">
            <StatCard
              value={firstFamily?.name ?? '—'}
              label="Your family"
            />

            <StatCard
              value={familyPoints}
              label="Family points"
            />

            <StatCard
              value={
                familyRanking
                  ? `#${familyRanking}`
                  : '—'
              }
              label="Family rank"
            />
          </section>

          <section className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h2>Active challenges</h2>

                {firstFamily && (
                  <Link
                    to={`/organizations/${organizationId}/families/${firstFamily.id}`}
                  >
                    Open family
                  </Link>
                )}
              </div>

              {challenges.slice(0, 5).map((challenge) => (
                <div className="list-row" key={challenge.id}>
                  <div>
                    <strong>{challenge.title}</strong>
                    <p>
                      {challenge.description ??
                        'No description'}
                    </p>
                  </div>

                  <span>{challenge.points} pts</span>
                </div>
              ))}
            </div>

            <EventsCard
              organizationId={organizationId ?? ''}
              events={events}
            />
          </section>

          <LeaderboardCard leaderboard={leaderboard} />
        </>
      )}
    </>
  )
}

function StatCard({
  value,
  label,
}: {
  value: string | number
  label: string
}) {
  return (
    <div className="stat-card">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

function EventsCard({
  organizationId,
  events,
}: {
  organizationId: string
  events: {
    id: string
    name: string
    starts_at: string
  }[]
}) {
  return (
    <div className="card">
      <div className="card-header">
        <h2>Upcoming events</h2>
      </div>

      {events.slice(0, 5).map((event) => (
        <Link
          className="list-row clickable-row"
          key={event.id}
          to={`/organizations/${organizationId}/events/${event.id}`}
        >
          <div>
            <strong>{event.name}</strong>
            <p>{formatDate(event.starts_at)}</p>
          </div>

          <span>→</span>
        </Link>
      ))}

      {events.length === 0 && (
        <p className="muted">No upcoming events.</p>
      )}
    </div>
  )
}

function LeaderboardCard({
  leaderboard,
}: {
  leaderboard: {
    id: string
    name: string
    points: number
  }[]
}) {
  return (
    <section className="card">
      <div className="card-header">
        <h2>Leaderboard</h2>
      </div>

      {leaderboard.slice(0, 5).map((family, index) => (
        <div className="list-row" key={family.id}>
          <strong>
            {index + 1}. {family.name}
          </strong>

          <span>{family.points} pts</span>
        </div>
      ))}
    </section>
  )
}