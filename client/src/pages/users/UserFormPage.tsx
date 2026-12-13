import FormPage from '@/components/crud/FormPage';
import { users } from '@/queries';
import type { User, UserPayload } from '@/types';
import UserForm from './UserForm';

export default function UserFormPage() {
  return (
    <FormPage<User, UserPayload>
      resource={users}
      listPath="/users"
      listLabel="Користувачі"
      entityName="користувача"
      entityTitle={(user) => user.name}
    >
      {({ entity, submit, onCancel }) => (
        <UserForm user={entity} onSubmit={submit} onCancel={onCancel} />
      )}
    </FormPage>
  );
}
