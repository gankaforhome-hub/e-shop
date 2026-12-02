export { isCollectionsQuery } from './lib/collections-query';
export { InlineSearch } from './ui/inline-search';
// `ProductSearch` (./ui/product-search) is not mounted anywhere: not exported, since this barrel
// ships with every page (header search). Give it its own entry file when it gets used.
export { SearchPopover } from './ui/search-popover';
