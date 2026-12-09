import { useEffect } from 'react';
import type { FieldValues, Path, UseFormGetValues, UseFormSetValue } from 'react-hook-form';

/**
 * A select's options can arrive after the form has set its value, and the browser then shows no choice.
 * Once the options are in, set the value again so the select shows it.
 */
export function useKeepSelection<T extends FieldValues>(
  name: Path<T>,
  options: unknown[] | undefined,
  { getValues, setValue }: { getValues: UseFormGetValues<T>; setValue: UseFormSetValue<T> },
) {
  useEffect(() => {
    if (options) setValue(name, getValues(name));
  }, [name, options, getValues, setValue]);
}
