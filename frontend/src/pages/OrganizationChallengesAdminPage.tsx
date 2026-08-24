import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  createOrganizationChallenge,
  getOrganization,
  getOrganizationAdminChallenges,
  organizationQueryKeys,
  updateOrganizationChallenge,
  type Challenge,
  type ChallengeCreateRequest,
  type ChallengeUpdateRequest,
} from '../api/organizations'
import { useAuth } from '../auth/AuthProvider'

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function normalizeDescription(value: string) {
  const trimmed = value.trim()

  return trimmed.length > 0 ? trimmed : null
}

function ChallengeEditorCard({
  challenge,
  onSave,
  pendingChallengeId,
}: {
  challenge: Challenge
  onSave: (challengeId: string, request: ChallengeUpdateRequest) => void
  pendingChallengeId: string | null
}) {
  const [title, setTitle] = useState(challenge.title)
  const [description, setDescription] = useState(challenge.description ?? '')
  const [points, setPoints] = useState(String(challenge.points))
  const [active, setActive] = useState(challenge.active)
  const [validationError, setValidationError] = useState<string | null>(null)

  const isSaving = pendingChallengeId === challenge.id

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextTitle = title.trim()
    const nextPoints = Number(points)

    if (!nextTitle) {
      setValidationError('Title is required.')
      return
    }

    if (!Number.isInteger(nextPoints) || nextPoints < 0) {
      setValidationError('Points must be a nonnegative whole number.')
      return
    }

    setValidationError(null)
    onSave(challenge.id, {
      title: nextTitle,
      description: normalizeDescription(description),
      points: nextPoints,
      active,
    })
  }

  return (
    <form className="dashboard-card challenge-editor-card" onSubmit={handleSubmit}>
      <div className="dashboard-card-title-row challenge-editor-title-row">
        <div>
          <h3>{challenge.title}</h3>
          <p className="muted-text">Challenge ID: {challenge.id}</p>
        </div>
        <span className={`challenge-state-pill ${active ? 'challenge-state-active' : 'challenge-state-inactive'}`}>
          {active ? 'Active' : 'Inactive'}
        </span>
      </div>

      <label className="challenge-field">
        <span>Title</span>
        <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>

      <label className="challenge-field">
        <span>Description</span>
        <textarea
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional challenge description"
        />
      </label>

      <label className="challenge-field">
        <span>Points</span>
        <input
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={points}
          onChange={(event) => setPoints(event.target.value)}
        />
      </label>

      <label className="challenge-toggle-row">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        <span>Challenge is active</span>
      </label>

      {validationError ? <p className="form-error">{validationError}</p> : null}

      <div className="challenge-editor-actions">
        <button type="submit" className="secondary-button" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

export default function OrganizationChallengesAdminPage() {
  const { organizationId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, signOut } = useAuth()
  const [createTitle, setCreateTitle] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [createPoints, setCreatePoints] = useState('10')
  const [createError, setCreateError] = useState<string | null>(null)

  const organizationQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.detail(organizationId) : organizationQueryKeys.detail(''),
    queryFn: () => getOrganization(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const isAdmin = organizationQuery.data?.membership_role === 'admin'

  const challengesQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.adminChallenges(organizationId) : organizationQueryKeys.adminChallenges(''),
    queryFn: () => getOrganizationAdminChallenges(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const createMutation = useMutation({
    mutationFn: async (request: ChallengeCreateRequest) => {
      if (!organizationId) {
        throw new Error('Missing organization route parameter.')
      }

      return createOrganizationChallenge(organizationId, request)
    },
    onSuccess: async () => {
      if (!organizationId) {
        return
      }

      setCreateTitle('')
      setCreateDescription('')
      setCreatePoints('10')
      setCreateError(null)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.adminChallenges(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.challenges(organizationId) }),
      ])
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ challengeId, request }: { challengeId: string; request: ChallengeUpdateRequest }) => {
      if (!organizationId) {
        throw new Error('Missing organization route parameter.')
      }

      return updateOrganizationChallenge(organizationId, challengeId, request)
    },
    onSuccess: async () => {
      if (!organizationId) {
        return
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.adminChallenges(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.challenges(organizationId) }),
      ])
    },
  })

  const pendingChallengeId = updateMutation.variables?.challengeId ?? null
  const challenges = challengesQuery.data ?? []
  const activeChallenges = challenges.filter((challenge) => challenge.active)
  const inactiveChallenges = challenges.filter((challenge) => !challenge.active)

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (logoutError) {
      console.error('Sign out failed:', logoutError)
    }
  }

  const handleCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextTitle = createTitle.trim()
    const nextPoints = Number(createPoints)

    if (!nextTitle) {
      setCreateError('Title is required.')
      return
    }

    if (!Number.isInteger(nextPoints) || nextPoints < 0) {
      setCreateError('Points must be a nonnegative whole number.')
      return
    }

    setCreateError(null)
    createMutation.mutate({
      title: nextTitle,
      description: normalizeDescription(createDescription),
      points: nextPoints,
    })
  }

  const handleUpdate = (challengeId: string, request: ChallengeUpdateRequest) => {
    updateMutation.mutate({ challengeId, request })
  }

  return (
    <main className="organizations-shell organization-admin-shell">
      <section className="organization-dashboard-header-card">
        <div>
          <p className="eyebrow">Authenticated</p>
          <h1>{organizationQuery.data?.name ?? 'Challenge management'}</h1>
          <p className="organization-user">{user?.email ?? 'Signed in user'}</p>
        </div>
        <div className="organization-dashboard-header-actions">
          {isAdmin ? (
            <>
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate(`/organizations/${organizationId}/admin/submissions`)}
              >
                Review submissions
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate(`/organizations/${organizationId}/admin/events`)}
              >
                Manage events
              </button>
            </>
          ) : null}
          <button type="button" className="secondary-button" onClick={() => navigate(`/organizations/${organizationId}`)}>
            Back to dashboard
          </button>
          <button type="button" className="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </section>

      <section className="organization-dashboard-summary-card">
        <p className="eyebrow">Challenges</p>
        {organizationQuery.isPending ? <p className="status-message status-message-inline">Loading organization…</p> : null}
        {!organizationQuery.isPending && organizationQuery.error ? (
          <p className="state-message error-state">{getErrorMessage(organizationQuery.error, 'Failed to load organization.')}</p>
        ) : null}
        {!organizationQuery.isPending && !organizationQuery.error ? (
          <>
            <h2>Manage challenges</h2>
            <p className="organization-id">/{organizationQuery.data?.slug}</p>
            <p className="organization-created-at">Admin view includes inactive challenges and activation controls.</p>
          </>
        ) : null}
      </section>

      <section className="organization-admin-grid" aria-live="polite">
        <article className="dashboard-section-card challenge-create-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Create</p>
              <h2>New challenge</h2>
            </div>
          </div>

          <form className="challenge-create-form" onSubmit={handleCreate}>
            <label className="challenge-field">
              <span>Title</span>
              <input type="text" value={createTitle} onChange={(event) => setCreateTitle(event.target.value)} />
            </label>

            <label className="challenge-field">
              <span>Description</span>
              <textarea
                rows={4}
                value={createDescription}
                onChange={(event) => setCreateDescription(event.target.value)}
                placeholder="Optional challenge description"
              />
            </label>

            <label className="challenge-field">
              <span>Points</span>
              <input
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={createPoints}
                onChange={(event) => setCreatePoints(event.target.value)}
              />
            </label>

            {createError ? <p className="form-error">{createError}</p> : null}
            {createMutation.error ? (
              <p className="state-message error-state">{getErrorMessage(createMutation.error, 'Failed to create challenge.')}</p>
            ) : null}

            <button type="submit" className="secondary-button" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating…' : 'Create challenge'}
            </button>
          </form>
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Active</p>
              <h2>{activeChallenges.length} active challenge{activeChallenges.length === 1 ? '' : 's'}</h2>
            </div>
          </div>

          {challengesQuery.isPending ? <p className="status-message status-message-inline">Loading challenges…</p> : null}
          {!challengesQuery.isPending && challengesQuery.error ? (
            <p className="state-message error-state">{getErrorMessage(challengesQuery.error, 'Failed to load challenges.')}</p>
          ) : null}
          {!challengesQuery.isPending && !challengesQuery.error && activeChallenges.length === 0 ? (
            <p className="state-message empty-state">No active challenges are available.</p>
          ) : null}
          {!challengesQuery.isPending && !challengesQuery.error && activeChallenges.length > 0 ? (
            <div className="dashboard-card-list">
              {activeChallenges.map((challenge) => (
                <ChallengeEditorCard
                  key={`${challenge.id}:${challenge.title}:${challenge.description ?? ''}:${challenge.points}:${challenge.active}`}
                  challenge={challenge}
                  onSave={handleUpdate}
                  pendingChallengeId={pendingChallengeId}
                />
              ))}
            </div>
          ) : null}
        </article>

        <article className="dashboard-section-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Inactive</p>
              <h2>{inactiveChallenges.length} inactive challenge{inactiveChallenges.length === 1 ? '' : 's'}</h2>
            </div>
          </div>

          {!challengesQuery.isPending && !challengesQuery.error && inactiveChallenges.length === 0 ? (
            <p className="state-message empty-state">No inactive challenges are archived right now.</p>
          ) : null}
          {!challengesQuery.isPending && !challengesQuery.error && inactiveChallenges.length > 0 ? (
            <div className="dashboard-card-list">
              {inactiveChallenges.map((challenge) => (
                <ChallengeEditorCard
                  key={`${challenge.id}:${challenge.title}:${challenge.description ?? ''}:${challenge.points}:${challenge.active}`}
                  challenge={challenge}
                  onSave={handleUpdate}
                  pendingChallengeId={pendingChallengeId}
                />
              ))}
            </div>
          ) : null}
        </article>
      </section>
    </main>
  )
}