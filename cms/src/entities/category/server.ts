// Server-only entry: keeps the DAL out of client bundles that import `@/entities/category`
export {
  getAdminCategories,
  getAdminCategory,
  getExternalCategories,
} from './api/get-admin-categories';
