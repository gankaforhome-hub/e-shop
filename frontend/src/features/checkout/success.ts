/**
 * Order confirmation page API. Kept out of `./index`, whose `CheckoutForm`
 * (delivery fields, phone input, schemas) would otherwise ship with it.
 */
export { isOrderId } from './lib/build-order-payload';
export { OrderSuccess } from './ui/order-success';
export { OrderSuccessSkeleton } from './ui/order-success-skeleton';
