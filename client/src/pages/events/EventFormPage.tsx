import FormPage from '@/components/crud/FormPage';
import { events } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { Event, EventPayload } from '@/types';
import { canManageEvent } from '@/utils';
import EventForm from './EventForm';

export default function EventFormPage() {
  const user = useAuthStore(selectUser);
  return (
    <FormPage<Event, EventPayload>
      resource={events}
      listPath="/events"
      listLabel="Події"
      entityName="подію"
      entityTitle={(event) => event.title}
      canEdit={(event) => canManageEvent(user, event)}
    >
      {({ entity, submit, onCancel }) => (
        <EventForm event={entity} onSubmit={submit} onCancel={onCancel} />
      )}
    </FormPage>
  );
}
