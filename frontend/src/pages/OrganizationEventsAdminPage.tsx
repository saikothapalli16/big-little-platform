import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  Navigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'

import {
  createOrganizationEvent,
  getOrganizationEvents,
  organizationQueryKeys,
  updateOrganizationEvent,
  type Event,
} from '../api/organizations'

import type {
  OrganizationLayoutContext,
} from '../components/OrganizationLayout'

function toLocal(value: string) {
  const date = new Date(value)

  const offset = date.getTimezoneOffset()
  const local = new Date(
    date.getTime() - offset * 60000,
  )

  return local.toISOString().slice(0, 16)
}

export default function OrganizationEventsAdminPage() {
  const { organizationId } = useParams()
  const queryClient = useQueryClient()

  const { isAdmin } =
    useOutletContext<OrganizationLayoutContext>()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')

  const eventsQuery = useQuery({
    queryKey: organizationQueryKeys.adminEvents(
      organizationId ?? '',
    ),

    queryFn: () =>
      getOrganizationEvents(
        organizationId ?? '',
      ),

    enabled: Boolean(organizationId && isAdmin),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createOrganizationEvent(
        organizationId ?? '',
        {
          name: name.trim(),
          description:
            description.trim() || null,
          starts_at:
            new Date(startsAt).toISOString(),
          ends_at: endsAt
            ? new Date(endsAt).toISOString()
            : null,
        },
      ),

    onSuccess: async () => {
      setName('')
      setDescription('')
      setStartsAt('')
      setEndsAt('')

      await queryClient.invalidateQueries({
        queryKey:
          organizationQueryKeys.events(
            organizationId ?? '',
          ),
      })

      await queryClient.invalidateQueries({
        queryKey:
          organizationQueryKeys.adminEvents(
            organizationId ?? '',
          ),
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      eventId,
      event,
    }: {
      eventId: string
      event: Partial<Event>
    }) =>
      updateOrganizationEvent(
        organizationId ?? '',
        eventId,
        event,
      ),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey:
          organizationQueryKeys.events(
            organizationId ?? '',
          ),
      })

      await queryClient.invalidateQueries({
        queryKey:
          organizationQueryKeys.adminEvents(
            organizationId ?? '',
          ),
      })
    },
  })

  if (!isAdmin) {
    return (
      <Navigate
        to={`/organizations/${organizationId}`}
        replace
      />
    )
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault()

    if (!name.trim() || !startsAt) return

    createMutation.mutate()
  }

  const events = [
    ...(eventsQuery.data ?? []),
  ].sort(
    (a, b) =>
      new Date(a.starts_at).getTime() -
      new Date(b.starts_at).getTime(),
  )

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Events</h1>
          <p>Manage organization events.</p>
        </div>
      </header>

      <section className="card">
        <h2>New event</h2>

        <form
          className="simple-form"
          onSubmit={handleCreate}
        >
          <label>
            Name
            <input
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
            />
          </label>

          <label>
            Description
            <textarea
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
            />
          </label>

          <label>
            Starts
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) =>
                setStartsAt(e.target.value)
              }
            />
          </label>

          <label>
            Ends
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) =>
                setEndsAt(e.target.value)
              }
            />
          </label>

          <button className="primary-button">
            Create event
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Events</h2>

        {events.map((event) => (
          <EventRow
            key={event.id}
            event={event}
            onSave={(updated) =>
              updateMutation.mutate({
                eventId: event.id,
                event: updated,
              })
            }
          />
        ))}
      </section>
    </>
  )
}

function EventRow({
  event,
  onSave,
}: {
  event: Event
  onSave: (event: Partial<Event>) => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(event.name)
  const [startsAt, setStartsAt] = useState(
    toLocal(event.starts_at),
  )

  if (!editing) {
    return (
      <div className="list-row">
        <div>
          <strong>{event.name}</strong>
          <p>
            {new Date(
              event.starts_at,
            ).toLocaleString()}
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
      </div>
    )
  }

  return (
    <div className="edit-row">
      <input
        value={name}
        onChange={(e) =>
          setName(e.target.value)
        }
      />

      <input
        type="datetime-local"
        value={startsAt}
        onChange={(e) =>
          setStartsAt(e.target.value)
        }
      />

      <button
        className="primary-button"
        onClick={() => {
          onSave({
            name,
            starts_at:
              new Date(startsAt).toISOString(),
          })

          setEditing(false)
        }}
      >
        Save
      </button>

      <button
        className="secondary-button"
        onClick={() => setEditing(false)}
      >
        Cancel
      </button>
    </div>
  )
}