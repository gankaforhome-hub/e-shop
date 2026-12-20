import {
  AUDIT_GROUPS,
  type AuditGroup,
  type AuditListQuery,
} from '../model/types';

type SearchParams = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const isGroup = (value: string | undefined): value is AuditGroup =>
  AUDIT_GROUPS.some(group => group === value);

/** URL → log filters; anything unexpected is dropped, the API checks again. */
export function parseAuditQuery(params: SearchParams): AuditListQuery {
  const actorId = first(params.actor);
  const group = first(params.group);
  const from = first(params.from);
  const to = first(params.to);
  const page = Number.parseInt(first(params.page) ?? '', 10);

  return {
    ...(actorId && UUID.test(actorId) && { actorId }),
    ...(isGroup(group) && { group }),
    ...(from && DATE.test(from) && { from }),
    ...(to && DATE.test(to) && { to }),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
