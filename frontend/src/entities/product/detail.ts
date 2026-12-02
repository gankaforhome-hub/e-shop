/**
 * Product page UI (gallery carousel, variant sidebar: client code). Kept out of
 * `./index`: Next ships every client component a page's imports can reach, so
 * exporting it there put the PDP's JS on every page that renders a product card.
 */
export { ProductDetailView } from './ui/product-detail-view/product-detail-view';
