import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::consultant-suggestion-set.consultant-suggestion-set', { only: ['find'] });
