import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthProvider.tsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import LoginPage from './pages/LoginPage.jsx'
import OrganizationsPage from './pages/OrganizationsPage.tsx'
import OrganizationPage from './pages/OrganizationPage.tsx'
import OrganizationEventPage from './pages/OrganizationEventPage.tsx'
import OrganizationChallengesAdminPage from './pages/OrganizationChallengesAdminPage.tsx'
import OrganizationEventsAdminPage from './pages/OrganizationEventsAdminPage.tsx'
import OrganizationFamilyPage from './pages/OrganizationFamilyPage.tsx'
import OrganizationSubmissionsPage from './pages/OrganizationSubmissionsPage.tsx'
import './App.css'

const queryClient = new QueryClient()

function AppRoutes() {
  const { loading } = useAuth()

  if (loading) {
    return <div className="status-message">Loading session…</div>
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
              <OrganizationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizations/:organizationId/families/:familyId"
          element={
            <ProtectedRoute>
              <OrganizationFamilyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizations/:organizationId/events/:eventId"
          element={
            <ProtectedRoute>
              <OrganizationEventPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizations/:organizationId/admin/submissions"
          element={
            <ProtectedRoute>
              <OrganizationSubmissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizations/:organizationId/admin/events"
          element={
            <ProtectedRoute>
              <OrganizationEventsAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organizations/:organizationId/admin/challenges"
          element={
            <ProtectedRoute>
              <OrganizationChallengesAdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/organizations" replace />} />
        <Route path="*" element={<Navigate to="/organizations" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
