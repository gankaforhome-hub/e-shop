/** "First Last", or `null` when the customer gave no name yet (Google without one). */
export function getCustomerName({
  firstName,
  lastName,
}: {
  firstName: string | null;
  lastName: string | null;
}): string | null {
  return [firstName, lastName].filter(Boolean).join(' ') || null;
}
