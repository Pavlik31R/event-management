import Button from '@/components/common/Button';

interface FormActionsProps {
  isSubmitting: boolean;
  onCancel: () => void;
  submitLabel: string;
  error?: string | undefined;
}

export default function FormActions({
  isSubmitting,
  onCancel,
  submitLabel,
  error,
}: FormActionsProps) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex gap-3 pt-2">
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Скасувати
        </Button>
      </div>
    </>
  );
}
