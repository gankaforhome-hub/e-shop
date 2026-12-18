// Server-only entry: keeps the DAL out of client bundles that import `@/entities/product`
export {
  PRODUCTS_PAGE_SIZE,
  getAdminProduct,
  getAdminProductOrder,
  getAdminProducts,
  getAttribute,
  getAttributes,
  getCrmSync,
  getSalesChannels,
} from './api/get-admin-products';
