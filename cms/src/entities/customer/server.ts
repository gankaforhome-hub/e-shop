// Server-only entry: keeps the DAL out of client bundles that import `@/entities/customer`
export {
  CUSTOMERS_PAGE_SIZE,
  getAdminCustomer,
  getAdminCustomers,
  getTopFavorites,
} from './api/get-admin-customers';
