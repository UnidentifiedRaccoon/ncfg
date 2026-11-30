import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::consultant-suggestion-set.consultant-suggestion-set', {
  async find(ctx) {
    ctx.query = { ...ctx.query, status: 'published' };
    return super.find(ctx);
  },
});
