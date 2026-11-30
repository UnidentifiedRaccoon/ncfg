import { errors } from '@strapi/utils';
import schema from './schema.json';

const uid = 'api::consultant-suggestion-set.consultant-suggestion-set';
const supportedPath = new RegExp(schema.attributes.pageKey.regex);

function validate(row: Record<string, unknown>) {
  if (typeof row.pageKey !== 'string' || !supportedPath.test(row.pageKey)) {
    throw new errors.ValidationError('Укажите путь страницы из каталога консультанта или default.');
  }
  const questions = [row.question1, row.question2, row.question3].map((q) =>
    typeof q === 'string' ? q.trim().replace(/\s+/gu, ' ') : '');
  if (!questions.every(Boolean) || new Set(questions).size !== 3) {
    throw new errors.ValidationError('Укажите три разных непустых вопроса.');
  }
}

export default {
  async beforeCreate({ params: { data } }) {
    validate(data);
    // A publish creates a second physical row for the same Strapi document.
    // Serialize competing inserts for a key until the document-service transaction commits.
    await strapi.db.transaction(async ({ trx }) => {
      if (['postgres', 'pg'].includes(trx.client.config.client)) {
        await trx.raw('SELECT pg_advisory_xact_lock(341892, hashtext(?))', [data.pageKey]);
      }
      const existing = await strapi.db.query(uid).findOne({ where: { pageKey: data.pageKey } });
      if (existing && existing.documentId !== data.documentId) {
        throw new errors.ValidationError('Для этой страницы уже есть набор вопросов.');
      }
    });
  },
  async beforeUpdate({ params: { data, where } }) {
    const existing = await strapi.db.query(uid).findOne({ where });
    if (!existing) return;
    if (data.pageKey !== undefined && data.pageKey !== existing.pageKey) {
      throw new errors.ValidationError('Путь уже созданного набора изменить нельзя.');
    }
    validate({ ...existing, ...data });
  },
};
