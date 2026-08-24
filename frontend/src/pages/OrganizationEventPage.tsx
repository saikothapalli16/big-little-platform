import { useQuery } from '@tanstack/react-query'
import {
  useOutletContext,
  useParams,
} from 'react-router-dom'

import {
  getOrganizationEvent,
  organizationQueryKeys,
} from '../api/organizations'

import type {
  OrganizationLayoutContext,
} from '../components/OrganizationLayout'

export default function OrganizationEventPage() {
  const { organizationId, eventId } = useParams()

  const { organization } =
    useOutletContext<OrganizationLayoutContext>()

  const eventQuery = useQuery({
    queryKey: organizationQueryKeys.eventDetail(
      organizationId ?? '',
      eventId ?? '',
    ),

    queryFn: () =>
      getOrganizationEvent(
        organizationId ?? '',
        eventId ?? '',
      ),

    enabled: Boolean(organizationId && eventId),
  })

  if (eventQuery.isPending) {
    return <p>Loading event...</p>
  }

  if (!eventQuery.data) {
    return <p>Event not found.</p>
  }

  const event = eventQuery.data

  return (
    <>
      <header className="page-header">
        <div>
          <h1>{event.name}</h1>
          <p>{organization.name}</p>
        </div>
      </header>

      <section className="card event-details">
        <h2>{event.name}</h2>

        <p>
          {event.description ??
            'No description provided.'}
        </p>

        <hr />

        <strong>Starts</strong>
        <p>
          {new Date(
            event.starts_at,
          ).toLocaleString()}
        </p>

        {event.ends_at && (
          <>
            <strong>Ends</strong>
            <p>
              {new Date(
                event.ends_at,
              ).toLocaleString()}
            </p>
          </>
        )}
      </section>
    </>
  )
}