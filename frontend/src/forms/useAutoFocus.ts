import { useEffect, useRef } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

/**
 * Focuses one registered field when the form opens, as `autoFocus` would: the focus lands before
 * the dialog's own effect runs, so the dialog keeps it there instead of moving it to its first control.
 */
export function useAutoFocus<T extends HTMLElement>() {
  const element = useRef<T | null>(null);
  useEffect(() => {
    element.current?.focus();
  }, []);
  return (field: UseFormRegisterReturn) => ({
    ...field,
    ref: (el: T | null) => {
      field.ref(el);
      element.current = el;
    },
  });
}
