import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  createOrganizationEvent,
  getOrganization,
  getOrganizationEvents,
  organizationQueryKeys,
  updateOrganizationEvent,
  type Event,
  type EventCreateRequest,
  type EventUpdateRequest,
} from '../api/organizations'
import { useAuth } from '../auth/AuthProvider'

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function normalizeDescription(value: string) {
  const trimmed = value.trim()

  return trimmed.length > 0 ? trimmed : null
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function toDatetimeLocalValue(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function parseDatetimeLocalValue(value: string) {
  const trimmed = value.trim()

  if (!trimmed) {
    return null
  }

  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)

  if (!match) {
    return null
  }

  const [, year, month, day, hour, minute] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute))

  return Number.isNaN(date.getTime()) ? null : date
}

function buildEventRequest(name: string, description: string, startsAt: string, endsAt: string) {
  const startsDate = parseDatetimeLocalValue(startsAt)

  if (!startsDate) {
    throw new Error('Start date and time are required.')
  }

  const endsDate = parseDatetimeLocalValue(endsAt)

  if (endsAt.trim() && !endsDate) {
    throw new Error('End date and time is invalid.')
  }

  if (endsDate && endsDate.getTime() < startsDate.getTime()) {
    throw new Error('End date and time must be after the start.')
  }

  return {
    name: name.trim(),
    description: normalizeDescription(description),
    starts_at: startsDate.toISOString(),
    ends_at: endsDate ? endsDate.toISOString() : null,
  }
}

function EventEditorCard({
  event,
  onSave,
  pendingEventId,
}: {
  event: Event
  onSave: (eventId: string, request: EventUpdateRequest) => void
  pendingEventId: string | null
}) {
  const [name, setName] = useState(event.name)
  const [description, setDescription] = useState(event.description ?? '')
  const [startsAt, setStartsAt] = useState(toDatetimeLocalValue(event.starts_at))
  const [endsAt, setEndsAt] = useState(event.ends_at ? toDatetimeLocalValue(event.ends_at) : '')
  const [validationError, setValidationError] = useState<string | null>(null)

  const isSaving = pendingEventId === event.id

  const handleSubmit = (submissionEvent: FormEvent<HTMLFormElement>) => {
    submissionEvent.preventDefault()

    const nextName = name.trim()

    if (!nextName) {
      setValidationError('Name is required.')
      return
    }

    let request: EventUpdateRequest

    try {
      request = buildEventRequest(nextName, description, startsAt, endsAt)
    } catch (error) {
      setValidationError(getErrorMessage(error, 'Failed to build the event request.'))
      return
    }

    setValidationError(null)
    onSave(event.id, request)
  }

  return (
    <form className="dashboard-card event-editor-card" onSubmit={handleSubmit}>
      <div className="dashboard-card-title-row event-editor-title-row">
        <div>
          <h3>{event.name}</h3>
          <p className="muted-text">Event ID: {event.id}</p>
        </div>
        <span className="event-state-pill">Scheduled</span>
      </div>

      <label className="event-field">
        <span>Name</span>
        <input type="text" value={name} onChange={(changeEvent) => setName(changeEvent.target.value)} />
      </label>

      <label className="event-field">
        <span>Description</span>
        <textarea
          rows={4}
          value={description}
          onChange={(changeEvent) => setDescription(changeEvent.target.value)}
          placeholder="Optional event description"
        />
      </label>

      <label className="event-field">
        <span>Starts at</span>
        <input type="datetime-local" value={startsAt} onChange={(changeEvent) => setStartsAt(changeEvent.target.value)} />
      </label>

      <label className="event-field">
        <span>Ends at</span>
        <input type="datetime-local" value={endsAt} onChange={(changeEvent) => setEndsAt(changeEvent.target.value)} />
      </label>

      {validationError ? <p className="form-error">{validationError}</p> : null}

      <div className="event-editor-actions">
        <button type="submit" className="secondary-button" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

export default function OrganizationEventsAdminPage() {
  const { organizationId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, signOut } = useAuth()
  const [createName, setCreateName] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [createStartsAt, setCreateStartsAt] = useState('')
  const [createEndsAt, setCreateEndsAt] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)

  const organizationQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.detail(organizationId) : organizationQueryKeys.detail(''),
    queryFn: () => getOrganization(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const isAdmin = organizationQuery.data?.membership_role === 'admin'

  const eventsQuery = useQuery({
    queryKey: organizationId ? organizationQueryKeys.adminEvents(organizationId) : organizationQueryKeys.adminEvents(''),
    queryFn: () => getOrganizationEvents(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })

  const createMutation = useMutation({
    mutationFn: async (request: EventCreateRequest) => {
      if (!organizationId) {
        throw new Error('Missing organization route parameter.')
      }

      return createOrganizationEvent(organizationId, request)
    },
    onSuccess: async (createdEvent) => {
      if (!organizationId) {
        return
      }

      setCreateName('')
      setCreateDescription('')
      setCreateStartsAt('')
      setCreateEndsAt('')
      setCreateError(null)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.adminEvents(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.events(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.eventDetail(organizationId, createdEvent.id) }),
      ])
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ eventId, request }: { eventId: string; request: EventUpdateRequest }) => {
      if (!organizationId) {
        throw new Error('Missing organization route parameter.')
      }

      return updateOrganizationEvent(organizationId, eventId, request)
    },
    onSuccess: async (updatedEvent) => {
      if (!organizationId) {
        return
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.adminEvents(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.events(organizationId) }),
        queryClient.invalidateQueries({ queryKey: organizationQueryKeys.eventDetail(organizationId, updatedEvent.id) }),
      ])
    },
  })

  const pendingEventId = updateMutation.variables?.eventId ?? null
  const events = [...(eventsQuery.data ?? [])].sort(
    (firstEvent, secondEvent) => new Date(firstEvent.starts_at).getTime() - new Date(secondEvent.starts_at).getTime(),
  )

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (logoutError) {
      console.error('Sign out failed:', logoutError)
    }
  }

  const handleCreate = (submissionEvent: FormEvent<HTMLFormElement>) => {
    submissionEvent.preventDefault()

    const nextName = createName.trim()

    if (!nextName) {
      setCreateError('Name is required.')
      return
    }

    let request: EventCreateRequest

    try {
      request = buildEventRequest(nextName, createDescription, createStartsAt, createEndsAt)
    } catch (error) {
      setCreateError(getErrorMessage(error, 'Failed to build the event request.'))
      return
    }

    setCreateError(null)
    createMutation.mutate(request)
  }

  const handleUpdate = (eventId: string, request: EventUpdateRequest) => {
    updateMutation.mutate({ eventId, request })
  }

  return (
    <main className="organizations-shell organization-admin-shell">
      <section className="organization-dashboard-header-card">
        <div>
          <p className="eyebrow">Authenticated</p>
          <h1>{organizationQuery.data?.name ?? 'Event management'}</h1>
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
                onClick={() => navigate(`/organizations/${organizationId}/admin/submissions`)}
              >
                Review submissions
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
        <p className="eyebrow">Events</p>
        {organizationQuery.isPending ? <p className="status-message status-message-inline">Loading organization…</p> : null}
        {!organizationQuery.isPending && organizationQuery.error ? (
          <p className="state-message error-state">{getErrorMessage(organizationQuery.error, 'Failed to load organization.')}</p>
        ) : null}
        {!organizationQuery.isPending && !organizationQuery.error ? (
          <>
            <h2>Manage events</h2>
            <p className="organization-id">/{organizationQuery.data?.slug}</p>
            <p className="organization-created-at">Create and update events without deleting them.</p>
          </>
        ) : null}
      </section>

      <section className="organization-admin-grid" aria-live="polite">
        <article className="dashboard-section-card event-create-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Create</p>
              <h2>New event</h2>
            </div>
          </div>

          <form className="event-create-form" onSubmit={handleCreate}>
            <label className="event-field">
              <span>Name</span>
              <input type="text" value={createName} onChange={(changeEvent) => setCreateName(changeEvent.target.value)} />
            </label>

            <label className="event-field">
              <span>Description</span>
              <textarea
                rows={4}
                value={createDescription}
                onChange={(changeEvent) => setCreateDescription(changeEvent.target.value)}
                placeholder="Optional event description"
              />
            </label>

            <label className="event-field">
              <span>Starts at</span>
              <input
                type="datetime-local"
                value={createStartsAt}
                onChange={(changeEvent) => setCreateStartsAt(changeEvent.target.value)}
              />
            </label>

            <label className="event-field">
              <span>Ends at</span>
              <input type="datetime-local" value={createEndsAt} onChange={(changeEvent) => setCreateEndsAt(changeEvent.target.value)} />
            </label>

            {createError ? <p className="form-error">{createError}</p> : null}
            {createMutation.error ? (
              <p className="state-message error-state">{getErrorMessage(createMutation.error, 'Failed to create event.')}</p>
            ) : null}

            <button type="submit" className="secondary-button" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating…' : 'Create event'}
            </button>
          </form>
        </article>

        <article className="dashboard-section-card event-list-card">
          <div className="dashboard-section-header">
            <div>
              <p className="eyebrow">Manage</p>
              <h2>Existing events</h2>
            </div>
          </div>

          {eventsQuery.isPending ? <p className="status-message status-message-inline">Loading events…</p> : null}
          {!eventsQuery.isPending && eventsQuery.error ? (
            <p className="state-message error-state">{getErrorMessage(eventsQuery.error, 'Failed to load events.')}</p>
          ) : null}
          {!eventsQuery.isPending && !eventsQuery.error && events.length === 0 ? (
            <p className="state-message empty-state">No events have been created yet.</p>
          ) : null}

          {!eventsQuery.isPending && !eventsQuery.error && events.length > 0 ? (
            <div className="dashboard-card-list">
              {events.map((event) => (
                <EventEditorCard
                  key={`${event.id}-${event.name}-${event.starts_at}-${event.ends_at ?? ''}-${event.description ?? ''}`}
                  event={event}
                  onSave={handleUpdate}
                  pendingEventId={pendingEventId}
                />
              ))}
            </div>
          ) : null}
        </article>
      </section>
    </main>
  )
}