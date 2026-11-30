const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const suggestionUid = 'api::consultant-suggestion-set.consultant-suggestion-set';

async function seedConsultantSuggestions(strapi) {
  const root = strapi.dirs.app.root;
  const packaged = path.join(root, 'data', 'consultant-suggestions.json');
  const catalogFile = existsSync(packaged) ? packaged : path.resolve(root, '../web/shared/data/consultant-suggestions.json');
  const catalog = JSON.parse(await readFile(catalogFile, 'utf8'));
  const docs = strapi.documents(suggestionUid);
  let created = 0;
  for (const data of catalog) {
    const filters = { pageKey: data.pageKey };
    if (await docs.findFirst({ filters, status: 'draft' }) || await docs.findFirst({ filters, status: 'published' })) continue;
    await docs.create({ data, status: 'published' });
    created++;
  }
  return { total: catalog.length, created };
}

async function initializeConsultantSuggestions(strapi) {
  const store = strapi.store({ type: 'core', name: 'consultant', key: 'initial_suggestions_v1' });
  await strapi.db.transaction(async ({ trx }) => {
    if (['postgres', 'pg'].includes(trx.client.config.client)) {
      await trx.raw('SELECT pg_advisory_xact_lock(341892, 1)');
    }
    if (await store.get()) return;
    await seedConsultantSuggestions(strapi);
    // Editors may later delete or unpublish a set. A restart must respect that decision.
    await store.set({ value: true });
  });
}

exports.suggestionUid = suggestionUid;
exports.seedConsultantSuggestions = seedConsultantSuggestions;
exports.initializeConsultantSuggestions = initializeConsultantSuggestions;
