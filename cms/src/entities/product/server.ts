// Server-only entry: keeps the DAL out of client bundles that import `@/entities/product`
export {
  PRODUCTS_PAGE_SIZE,
  getAdminProduct,
  getAdminProducts,
  getAttribute,
  getAttributes,
  getCrmSync,
} from './api/get-admin-products';
