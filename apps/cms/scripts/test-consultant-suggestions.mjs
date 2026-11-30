import assert from 'node:assert/strict';
import { seedConsultantSuggestions, suggestionUid, withLocalCms } from './seed-consultant-suggestions.mjs';

// Keep editorial data intact, including changes that predate this check.
const rollback = new Error('Rollback successful consultant suggestion checks');
await withLocalCms(async (app) => {
  try {
    await app.db.transaction(async () => {
      const manager = app.plugin('content-manager').service('content-types');
      const config = await manager.findConfiguration(manager.findContentType(suggestionUid));
      assert.deepEqual(config.layouts.list, ['title', 'pageKey', 'question1', 'question2', 'question3']);
      assert.ok(app.contentType(suggestionUid).options.draftAndPublish);
      await seedConsultantSuggestions(app);
      const docs = app.documents(suggestionUid);
      const rows = await docs.findMany({ status: 'draft' });
      assert.equal(rows.length, 21);
      const draft = rows.find(({ pageKey }) => pageKey === '/companies/financial-games');
      assert.ok(draft);
      const { documentId, title, pageKey, question2, question3 } = draft;
      await docs.publish({ documentId });
      const question1 = 'Синтетический вопрос для проверки публикации?';
      await docs.update({ documentId, data: { question1 } });
      const reseed = await seedConsultantSuggestions(app);
      assert.equal(reseed.created, 0);
      assert.equal((await docs.findOne({ documentId, status: 'published' })).question1, draft.question1);
      assert.equal((await docs.findOne({ documentId, status: 'draft' })).question1, question1);
      await docs.publish({ documentId });
      assert.equal((await docs.findOne({ documentId, status: 'published' })).question1, question1);
      await docs.unpublish({ documentId });
      assert.equal((await seedConsultantSuggestions(app)).created, 0);
      assert.equal(await docs.findOne({ documentId, status: 'published' }), null);
      await assert.rejects(docs.create({ data: { title, pageKey, question1, question2, question3 } }), /уже есть/);
      await assert.rejects(docs.update({ documentId, data: { pageKey: '/about' } }), /изменить нельзя/);
      await assert.rejects(docs.update({ documentId, data: { question1: '  ' } }));
      await assert.rejects(docs.update({ documentId, data: { question1: question2.replace(/\s+/gu, '  ') } }), /три разных/);
      await assert.rejects(docs.create({ data: { title, pageKey: '/unknown', question1, question2, question3 } }));
      assert.equal((await docs.findMany({ status: 'draft' })).length, 21);
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  }
});
console.log('Verified local drafts, publication, unpublish, idempotent seed, distinct questions and stable unique paths.');
