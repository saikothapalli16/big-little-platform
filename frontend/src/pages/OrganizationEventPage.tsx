import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { getOrganization, getOrganizationEvent, organizationQueryKeys } from '../api/organizations'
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

export default function OrganizationEventPage() {
  const { organizationId, eventId } = useParams()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  const organizationQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.detail(organizationId) : organizationQueryKeys.detail(''),
    queryFn: () => getOrganization(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const eventQuery = useQuery({
    queryKey:
      organizationId && eventId ? organizationQueryKeys.eventDetail(organizationId, eventId) : organizationQueryKeys.eventDetail('', ''),
    queryFn: () => getOrganizationEvent(organizationId ?? '', eventId ?? ''),
    enabled: Boolean(organizationId && eventId),
  })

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
          <p className="eyebrow">Event</p>
          <h1>{eventQuery.data?.name ?? organizationQuery.data?.name ?? 'Event details'}</h1>
          <p className="organization-user">{user?.email ?? 'Signed in user'}</p>
        </div>
        <div className="organization-dashboard-header-actions">
          <button type="button" className="secondary-button" onClick={() => navigate(`/organizations/${organizationId}`)}>
            Back to dashboard
          </button>
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </section>

      <section className="organization-dashboard-summary-card">
        <p className="eyebrow">Organization</p>
        {organizationQuery.isPending ? <p className="status-message status-message-inline">Loading organization…</p> : null}
        {!organizationQuery.isPending && organizationQuery.error ? (
          <p className="state-message error-state">{getErrorMessage(organizationQuery.error, 'Failed to load organization.')}</p>
        ) : null}
        {!organizationQuery.isPending && !organizationQuery.error ? (
          <>
            <h2>{organizationQuery.data?.name}</h2>
            <p className="organization-id">/{organizationQuery.data?.slug}</p>
          </>
        ) : null}
      </section>

      <section className="organization-dashboard-grid" aria-live="polite">
        <article className="dashboard-section-card event-detail-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Details</p>
              <h2>Event information</h2>
            </div>
          </div>

          {eventQuery.isPending ? <p className="status-message status-message-inline">Loading event…</p> : null}

          {!eventQuery.isPending && eventQuery.error ? (
            <p className="state-message error-state">{getErrorMessage(eventQuery.error, 'Failed to load event.')}</p>
          ) : null}

          {!eventQuery.isPending && !eventQuery.error && eventQuery.data ? (
            <>
              <h3>{eventQuery.data.name}</h3>
              {eventQuery.data.description ? <p>{eventQuery.data.description}</p> : <p className="muted-text">No description provided.</p>}
              <p className="dashboard-meta">Starts {formatDateTime(eventQuery.data.starts_at)}</p>
              {eventQuery.data.ends_at ? <p className="dashboard-meta">Ends {formatDateTime(eventQuery.data.ends_at)}</p> : null}
              <p className="organization-created-at">Event ID: {eventId}</p>
            </>
          ) : null}
        </article>
      </section>
    </main>
  )
}