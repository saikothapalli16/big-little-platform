import { useQuery } from '@tanstack/react-query'
import { NavLink, Outlet, useParams } from 'react-router-dom'

import {
  getOrganization,
  getOrganizationMyFamilies,
  organizationQueryKeys,
  type Organization,
} from '../api/organizations'

import { useAuth } from '../auth/AuthProvider'

export type OrganizationLayoutContext = {
  organization: Organization
  isAdmin: boolean
}

export default function OrganizationLayout() {
  const { organizationId } = useParams()
  const { user, signOut } = useAuth()

  const organizationQuery = useQuery({
    queryKey: organizationQueryKeys.detail(organizationId ?? ''),
    queryFn: () => getOrganization(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const familiesQuery = useQuery({
    queryKey: organizationQueryKeys.myFamilies(organizationId ?? ''),
    queryFn: () => getOrganizationMyFamilies(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  if (organizationQuery.isPending) {
    return <p className="page-status">Loading organization...</p>
  }

  if (organizationQuery.error || !organizationQuery.data) {
    return <p className="page-status">Could not load organization.</p>
  }

  const organization = organizationQuery.data
  const isAdmin = organization.membership_role === 'admin'
  const base = `/organizations/${organizationId}`

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <p className="sidebar-label">ORGANIZATION</p>
          <h2>{organization.name}</h2>

          <nav className="sidebar-nav">
            <NavLink end to={base}>
              Overview
            </NavLink>

            {(familiesQuery.data ?? []).map((family) => (
              <NavLink
                key={family.id}
                to={`${base}/families/${family.id}`}
              >
                {family.name}
              </NavLink>
            ))}

            {isAdmin && (
              <>
                <p className="sidebar-label admin-label">ADMIN</p>

                <NavLink to={`${base}/admin/challenges`}>
                  Challenges
                </NavLink>

                <NavLink to={`${base}/admin/events`}>
                  Events
                </NavLink>

                <NavLink to={`${base}/admin/submissions`}>
                  Submissions
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <NavLink to="/organizations">
            ← Switch organization
          </NavLink>

          <button onClick={() => signOut()}>
            Log out
          </button>

          <small>{user?.email}</small>
        </div>
      </aside>

      <main className="page-content">
        <Outlet
          context={{
            organization,
            isAdmin,
          }}
        />
      </main>
    </div>
  )
}