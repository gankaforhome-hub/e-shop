/**
 * Same height as the overview, while the session is read. A file of its own:
 * pages that only need the placeholder (verify-email) don't import the forms.
 */
export function AccountOverviewSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6 md:gap-8" aria-hidden>
      <div className="bg-muted h-48 rounded-sm sm:h-40" />
      <div className="bg-muted h-96 rounded-sm sm:h-60" />
      <div className="bg-muted h-44 rounded-sm sm:h-32" />
    </div>
  );
}
