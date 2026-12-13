import FormPage from '@/components/crud/FormPage';
import { locations } from '@/queries';
import type { Location, LocationPayload } from '@/types';
import LocationForm from './LocationForm';

export default function LocationFormPage() {
  return (
    <FormPage<Location, LocationPayload>
      resource={locations}
      listPath="/locations"
      listLabel="Локації"
      entityName="локацію"
      entityTitle={(location) => location.name}
    >
      {({ entity, submit, onCancel }) => (
        <LocationForm location={entity} onSubmit={submit} onCancel={onCancel} />
      )}
    </FormPage>
  );
}
