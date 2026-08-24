import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import {
  getOrganizations,
} from '../api/organizations'

import { useAuth } from '../auth/AuthProvider'

export default function OrganizationsPage() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  const organizationsQuery = useQuery({
    queryKey: ['organizations', user?.id],
    queryFn: getOrganizations,
  })

  return (
    <main className="organization-picker">
      <header className="picker-topbar">
        <h2>Big/Little</h2>

        <div>
          <span>{user?.email}</span>
          <button onClick={() => signOut()}>
            Log out
          </button>
        </div>
      </header>

      <section className="picker-content">
        <h1>Choose an organization</h1>
        <p>Select an organization to continue.</p>

        {organizationsQuery.isPending && (
          <p>Loading organizations...</p>
        )}

        {organizationsQuery.error && (
          <p>Could not load organizations.</p>
        )}

        <div className="organization-list">
          {(organizationsQuery.data ?? []).map((organization) => (
            <button
              key={organization.id}
              className="organization-option"
              onClick={() =>
                navigate(`/organizations/${organization.id}`)
              }
            >
              <div className="organization-avatar">
                {organization.name[0]?.toUpperCase()}
              </div>

              <div className="organization-option-text">
                <h2>{organization.name}</h2>
                <p>/{organization.slug}</p>

                {organization.membership_role && (
                  <span className="badge">
                    {organization.membership_role}
                  </span>
                )}
              </div>

              <span className="arrow">→</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}