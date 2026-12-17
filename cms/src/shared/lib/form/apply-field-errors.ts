import {
  type FieldPath,
  type FieldValues,
  type UseFormSetError,
} from 'react-hook-form';

/** A Server Action's field errors (error keys) → the form fields, focusing the first one. */
export function applyFieldErrors<
  TValues extends FieldValues,
  TField extends FieldPath<TValues>,
>(
  setError: UseFormSetError<TValues>,
  fieldErrors: Partial<Record<TField, string>> | undefined,
): void {
  for (const [field, message] of Object.entries(fieldErrors ?? {})) {
    if (typeof message === 'string' && message) {
      // Keys of `fieldErrors` are the action's field names, typed by `TField`
      setError(field as TField, { message }, { shouldFocus: true });
    }
  }
}
