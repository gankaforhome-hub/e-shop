'use client';

import { type CartLine } from '@/entities/cart';
import { Button } from '@/shared/ui/button';

import { useCartDrawerStore } from '../model/cart-drawer-store';
import { useCartStore } from '../model/cart-store';

interface AddAllToCartButtonProps {
  /** Purchasable lines only; the button is disabled when there are none. */
  lines: Omit<CartLine, 'quantity'>[];
  label: string;
  className?: string;
}

/** Puts every line in the bag (one of each) and opens the cart drawer. */
export function AddAllToCartButton({
  lines,
  label,
  className,
}: AddAllToCartButtonProps) {
  const addLine = useCartStore(state => state.addLine);
  const openDrawer = useCartDrawerStore(state => state.setOpen);

  const handleClick = () => {
    lines.forEach(line => addLine(line));
    openDrawer(true);
  };

  return (
    <Button
      type="button"
      disabled={lines.length === 0}
      onClick={handleClick}
      className={className}
    >
      {label}
    </Button>
  );
}
