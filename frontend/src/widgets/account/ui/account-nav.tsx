import { type INavItemConfig, NavItem } from '@/features/navigation';
import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';
import { NavDisclosure } from '@/shared/ui/nav-disclosure';

interface AccountNavProps {
  items: INavItemConfig[];
  /** `id` of the item that is open now, shown in the collapsed dropdown. */
  currentId: string;
  labels: {
    nav: string;
    currentPage: string;
  };
}

/**
 * Account sections nav, same pattern as the info pages: a native `<details>`
 * dropdown below `lg` (no horizontal scrolling), a sticky vertical list on `lg+`.
 * Active state and `aria-current` come from `NavItem`.
 */
export function AccountNav({ items, currentId, labels }: AccountNavProps) {
  const activeItem = items.find(item => item.id === currentId);

  return (
    <>
      {/* `key` also resets the open state on back/forward navigation */}
      <NavDisclosure
        key={currentId}
        className={cn(
          'border-border bg-background group/account-nav rounded-sm border lg:hidden',
          '[interpolate-size:allow-keywords]',
          'details-content:h-0 details-content:overflow-hidden open:details-content:h-auto',
          'details-content:transition-[height,content-visibility] details-content:duration-(--dur-slow) details-content:ease-subtle details-content:[transition-behavior:allow-discrete]',
        )}
      >
        <summary
          className={cn(
            'font-caption text-foreground flex min-h-12 cursor-pointer touch-manipulation select-none list-none items-center justify-between gap-4 rounded-sm px-4 py-3 text-sm uppercase tracking-widest outline-none [-webkit-tap-highlight-color:transparent] [&::-webkit-details-marker]:hidden',
            'hover:bg-muted active:bg-muted transition-colors duration-200',
            'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2',
          )}
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-muted-foreground text-[0.6875rem] normal-case tracking-normal">
              {labels.currentPage}
            </span>
            <span className="truncate font-medium">{activeItem?.label}</span>
          </span>
          <Icon
            name="chevron-down"
            aria-hidden
            className="duration-(--dur-normal) ease-subtle size-4 shrink-0 transition-transform group-open/account-nav:rotate-180"
          />
        </summary>

        <nav aria-label={labels.nav} className="border-border border-t">
          <ul className="duration-(--dur-slow) flex flex-col py-1 opacity-0 transition-opacity group-open/account-nav:opacity-100">
            {items.map(item => (
              <li key={item.id}>
                <NavItem
                  variant="dropdown"
                  href={item.href}
                  label={item.label}
                  exact={item.exact}
                />
              </li>
            ))}
          </ul>
        </nav>
      </NavDisclosure>

      <nav
        aria-label={labels.nav}
        className="max-lg:hidden lg:flex lg:flex-col lg:gap-4"
      >
        {items.map(item => (
          <NavItem
            key={item.id}
            variant="sidebar"
            href={item.href}
            label={item.label}
            exact={item.exact}
          />
        ))}
      </nav>
    </>
  );
}
