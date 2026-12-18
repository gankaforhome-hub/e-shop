// Server-only entry: keeps the DAL out of client bundles that import `@/entities/home`
export { getHomeFeatured } from './api/get-home-featured';
export {
  getHomeNewCollection,
  getHomeNewCollections,
} from './api/get-home-new-collection';
