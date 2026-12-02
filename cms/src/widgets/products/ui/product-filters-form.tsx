'use client';

import {
  useEffect,
  useRef,
  useTransition,
  type ChangeEvent,
  type ComponentProps,
  type FormEvent,
} from 'react';

import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';

/** Typing settles for this long before the list is fetched. */
const SEARCH_DEBOUNCE_MS = 350;

/** Non-empty fields only; no `page`, so every change starts again at page 1. */
const toHref = (form: HTMLFormElement) => {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (typeof value === 'string' && value.trim() !== '') {
      params.set(key, value.trim());
    }
  }
  const search = params.toString();
  return search
    ? routes.catalog.productsQuery(search)
    : routes.catalog.products;
};

/**
 * The filters' GET form with live results: the search input updates the list after a
 * short pause, selects at once, Enter immediately. Without JS it stays a plain GET form.
 * While the list loads the form carries `data-products-pending`.
 */
export function ProductFiltersForm({
  children,
  ...props
}: Omit<ComponentProps<'form'>, 'onChange' | 'onSubmit' | 'onReset'>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A pending search must not navigate after the page was left
  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = (form: HTMLFormElement) => {
    clearTimeout(timer.current);
    const href = toHref(form);
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  };

  const onChange = (event: ChangeEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (event.target instanceof HTMLInputElement) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => apply(form), SEARCH_DEBOUNCE_MS);
    } else {
      apply(form);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    apply(event.currentTarget);
  };

  const onReset = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    // Fields are uncontrolled: a native reset would restore the current filters
    for (const field of form.querySelectorAll<
      HTMLInputElement | HTMLSelectElement
    >('input[name], select[name]')) {
      field.value = '';
    }
    apply(form);
  };

  return (
    <form
      {...props}
      onChange={onChange}
      onSubmit={onSubmit}
      onReset={onReset}
      aria-busy={isPending || undefined}
      data-products-pending={isPending ? '' : undefined}
    >
      {children}
    </form>
  );
}
