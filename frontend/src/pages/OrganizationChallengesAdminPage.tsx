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
  createOrganizationChallenge,
  getOrganizationAdminChallenges,
  organizationQueryKeys,
  updateOrganizationChallenge,
  type Challenge,
} from '../api/organizations'

import type {
  OrganizationLayoutContext,
} from '../components/OrganizationLayout'

export default function OrganizationChallengesAdminPage() {
  const { organizationId } = useParams()
  const queryClient = useQueryClient()

  const { isAdmin } =
    useOutletContext<OrganizationLayoutContext>()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [points, setPoints] = useState('10')

  const challengesQuery = useQuery({
    queryKey: organizationQueryKeys.adminChallenges(
      organizationId ?? '',
    ),

    queryFn: () =>
      getOrganizationAdminChallenges(
        organizationId ?? '',
      ),

    enabled: Boolean(organizationId && isAdmin),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createOrganizationChallenge(
        organizationId ?? '',
        {
          title: title.trim(),
          description:
            description.trim() || null,
          points: Number(points),
        },
      ),

    onSuccess: async () => {
      setTitle('')
      setDescription('')
      setPoints('10')

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey:
            organizationQueryKeys.adminChallenges(
              organizationId ?? '',
            ),
        }),

        queryClient.invalidateQueries({
          queryKey:
            organizationQueryKeys.challenges(
              organizationId ?? '',
            ),
        }),
      ])
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      challengeId,
      challenge,
    }: {
      challengeId: string
      challenge: Partial<Challenge>
    }) =>
      updateOrganizationChallenge(
        organizationId ?? '',
        challengeId,
        challenge,
      ),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey:
            organizationQueryKeys.adminChallenges(
              organizationId ?? '',
            ),
        }),

        queryClient.invalidateQueries({
          queryKey:
            organizationQueryKeys.challenges(
              organizationId ?? '',
            ),
        }),
      ])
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

    if (!title.trim()) return
    if (Number(points) < 0) return

    createMutation.mutate()
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Challenges</h1>
          <p>Manage organization challenges.</p>
        </div>
      </header>

      <section className="card">
        <h2>New challenge</h2>

        <form
          className="inline-form"
          onSubmit={handleCreate}
        >
          <input
            placeholder="Challenge title"
            value={title}
            onChange={(e) =>
              setTitle(e.target.value)
            }
          />

          <input
            placeholder="Description"
            value={description}
            onChange={(e) =>
              setDescription(e.target.value)
            }
          />

          <input
            type="number"
            min="0"
            value={points}
            onChange={(e) =>
              setPoints(e.target.value)
            }
          />

          <button className="primary-button">
            {createMutation.isPending
              ? 'Creating...'
              : 'Create'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Challenges</h2>

        {(challengesQuery.data ?? []).map(
          (challenge) => (
            <ChallengeRow
              key={challenge.id}
              challenge={challenge}
              onSave={(updated) =>
                updateMutation.mutate({
                  challengeId: challenge.id,
                  challenge: updated,
                })
              }
            />
          ),
        )}
      </section>
    </>
  )
}

function ChallengeRow({
  challenge,
  onSave,
}: {
  challenge: Challenge
  onSave: (challenge: Partial<Challenge>) => void
}) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(challenge.title)
  const [points, setPoints] = useState(
    String(challenge.points),
  )
  const [active, setActive] = useState(
    challenge.active,
  )

  if (!editing) {
    return (
      <div className="list-row">
        <div>
          <strong>{challenge.title}</strong>

          <p>
            {challenge.points} points ·{' '}
            {challenge.active
              ? 'Active'
              : 'Inactive'}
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
        value={title}
        onChange={(e) =>
          setTitle(e.target.value)
        }
      />

      <input
        type="number"
        value={points}
        onChange={(e) =>
          setPoints(e.target.value)
        }
      />

      <label>
        <input
          type="checkbox"
          checked={active}
          onChange={(e) =>
            setActive(e.target.checked)
          }
        />
        Active
      </label>

      <button
        className="primary-button"
        onClick={() => {
          onSave({
            title,
            points: Number(points),
            active,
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