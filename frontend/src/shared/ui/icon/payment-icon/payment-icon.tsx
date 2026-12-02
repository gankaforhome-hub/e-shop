import { type ComponentType, type SVGProps } from 'react';

import { cn } from '@/shared/lib/utils';
import { type PaymentIconName } from '@/shared/types';

import { ApplepayIcon } from '../custom-icon/applepay-icon';
import { GooglepayIcon } from '../custom-icon/googlepay-icon';
import { LiqpayIcon } from '../custom-icon/ligpay-icon';
import { MasterCardIcon } from '../custom-icon/mastercard-icon';
import { PaypalIcon } from '../custom-icon/paypal-icon';
import { VisaIcon } from '../custom-icon/visa-icon';

/**
 * Payment brand marks (~18 KB of SVG paths). Separate from `ICON_MAP`, which
 * client components ship on every page: rendered by server components (footer,
 * account) they cost no JS, and only the checkout bundles them.
 */
const PAYMENT_ICON_MAP = {
  applepay: ApplepayIcon,
  googlepay: GooglepayIcon,
  liqpay: LiqpayIcon,
  mastercard: MasterCardIcon,
  paypal: PaypalIcon,
  visa: VisaIcon,
} satisfies Record<PaymentIconName, ComponentType<SVGProps<SVGSVGElement>>>;

export interface PaymentIconProps extends SVGProps<SVGSVGElement> {
  name: PaymentIconName;
}

export function PaymentIcon({ name, className, ...props }: PaymentIconProps) {
  const SvgIcon = PAYMENT_ICON_MAP[name];

  return (
    <SvgIcon
      className={cn('inline-block shrink-0 text-inherit', className)}
      {...props}
    />
  );
}
