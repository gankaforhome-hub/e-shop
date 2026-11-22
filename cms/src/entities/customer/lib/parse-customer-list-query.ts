import { type CustomerListQuery } from '../model/types';

type SearchParams = Record<string, string | string[] | undefined>;

const MAX_SEARCH_LENGTH = 100;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const toFilter = (value: string | string[] | undefined) => {
  const text = first(value);
  return text === 'true' ? true : text === 'false' ? false : undefined;
};

/** URL → list filters; anything unexpected is dropped, the API checks again. */
export function parseCustomerListQuery(
  params: SearchParams,
): CustomerListQuery {
  const search = first(params.search)?.trim().slice(0, MAX_SEARCH_LENGTH);
  const page = Number.parseInt(first(params.page) ?? '', 10);

  return {
    ...(search && { search }),
    ...(toFilter(params.verified) !== undefined && {
      verified: toFilter(params.verified),
    }),
    ...(toFilter(params.marketing) !== undefined && {
      marketing: toFilter(params.marketing),
    }),
    ...(toFilter(params.google) !== undefined && {
      google: toFilter(params.google),
    }),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
