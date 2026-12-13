import FormPage from '@/components/crud/FormPage';
import { tags } from '@/queries';
import type { Tag, TagPayload } from '@/types';
import TagForm from './TagForm';

export default function TagFormPage() {
  return (
    <FormPage<Tag, TagPayload>
      resource={tags}
      listPath="/tags"
      listLabel="Теги"
      entityName="тег"
      entityTitle={(tag) => tag.name}
    >
      {({ entity, submit, onCancel }) => (
        <TagForm tag={entity} onSubmit={submit} onCancel={onCancel} />
      )}
    </FormPage>
  );
}
