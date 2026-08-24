import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { getOrganizations } from '../api/organizations'
import { useAuth } from '../auth/AuthProvider'

function formatCreatedAt(createdAt: string) {
  const date = new Date(createdAt)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(date)
}

export default function OrganizationsPage() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { data, error, isPending } = useQuery({
    queryKey: ['organizations', user?.id ?? 'anonymous'],
    queryFn: getOrganizations,
  })

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (logoutError) {
      console.error('Sign out failed:', logoutError)
    }
  }

  return (
    <main className="organizations-shell">
      <section className="organizations-header-card">
        <div>
          <p className="eyebrow">Authenticated</p>
          <h1>Your organizations</h1>
          <p className="organization-user">{user?.email ?? 'Signed in user'}</p>
        </div>
        <button type="button" className="logout-button" onClick={handleLogout}>
          Log out
        </button>
      </section>

      <section className="organizations-content" aria-live="polite">
        {isPending ? <p className="status-message status-message-inline">Loading organizations…</p> : null}

        {!isPending && error ? (
          <p className="state-message error-state">
            {error instanceof Error ? error.message : 'Failed to load organizations.'}
          </p>
        ) : null}

        {!isPending && !error && data?.length === 0 ? (
          <p className="state-message empty-state">No organizations are available for this account.</p>
        ) : null}

        {!isPending && !error && data?.length ? (
          <div className="organizations-grid">
            {data.map((organization) => {
              const createdAt = formatCreatedAt(organization.created_at)

              return (
                <button
                  key={organization.id}
                  type="button"
                  className="organization-card"
                  onClick={() => navigate(`/organizations/${organization.id}`)}
                >
                  <div className="organization-card-title-row">
                    <h2>{organization.name}</h2>
                    <span className="organization-slug">/{organization.slug}</span>
                  </div>
                  <p className="organization-id">{organization.id}</p>
                  {createdAt ? <p className="organization-created-at">Created {createdAt}</p> : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </section>
    </main>
  )
}