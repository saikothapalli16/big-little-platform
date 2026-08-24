import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'

import { AuthProvider, useAuth } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'

import OrganizationLayout from './components/OrganizationLayout'

import LoginPage from './pages/LoginPage'
import OrganizationsPage from './pages/OrganizationsPage'
import OrganizationPage from './pages/OrganizationPage'
import OrganizationFamilyPage from './pages/OrganizationFamilyPage'
import OrganizationEventPage from './pages/OrganizationEventPage'
import OrganizationChallengesAdminPage from './pages/OrganizationChallengesAdminPage'
import OrganizationEventsAdminPage from './pages/OrganizationEventsAdminPage'
import OrganizationSubmissionsPage from './pages/OrganizationSubmissionsPage'

import './App.css'

const queryClient = new QueryClient()

function AppRoutes() {
  const { loading } = useAuth()

  if (loading) {
    return <div className="page-status">Loading session...</div>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/organizations"
          element={
            <ProtectedRoute>
              <OrganizationsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/organizations/:organizationId"
          element={
            <ProtectedRoute>
              <OrganizationLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<OrganizationPage />} />

          <Route
            path="families/:familyId"
            element={<OrganizationFamilyPage />}
          />

          <Route
            path="events/:eventId"
            element={<OrganizationEventPage />}
          />

          <Route
            path="admin/challenges"
            element={<OrganizationChallengesAdminPage />}
          />

          <Route
            path="admin/events"
            element={<OrganizationEventsAdminPage />}
          />

          <Route
            path="admin/submissions"
            element={<OrganizationSubmissionsPage />}
          />
        </Route>

        <Route
          path="/"
          element={<Navigate to="/organizations" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/organizations" replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </QueryClientProvider>
  )
}