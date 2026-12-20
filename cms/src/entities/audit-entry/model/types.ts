import { type StaffRole } from '@/shared/api/auth-api';

//INFO Mirrors backend `AuditPage` (modules/audit/audit.response.ts)

/** The part of `action` before the first dot; every group has a label in `audit.groups`. */
export const AUDIT_GROUPS = [
  'cms',
  'webauthn',
  'staff',
  'product',
  'category',
  'collection',
  'season',
  'attribute',
  'sales_channel',
  'banner',
  'home',
  'media',
  'crm',
  'customer',
  'audit',
] as const;

export type AuditGroup = (typeof AUDIT_GROUPS)[number];

export type AuditActor = {
  id: string;
  email: string;
  name: string | null;
  role: StaffRole;
};

export type AuditEntry = {
  id: string;
  createdAt: string;
  /** `<group>.<verb>`, e.g. `product.update` */
  action: string;
  /** null: the system (a scheduled run) or an unknown email */
  actorId: string | null;
  actor: AuditActor | null;
  targetId: string | null;
  /** Today the address of the CMS server, not of the person */
  ip: string | null;
  meta: unknown;
};

export type AuditPage = {
  items: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
};

export type AuditListQuery = {
  actorId?: string;
  group?: AuditGroup;
  /** YYYY-MM-DD */
  from?: string;
  /** YYYY-MM-DD, that whole day included */
  to?: string;
  page: number;
};
