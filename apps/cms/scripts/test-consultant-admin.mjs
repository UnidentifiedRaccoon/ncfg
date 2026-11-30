import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createConsultantTestUsers } from './consultant-test-users.mjs';
import { seedConsultantSuggestions, suggestionUid } from './seed-consultant-suggestions.mjs';
import { initializeConsultantSuggestions } from '../src/consultant-suggestions.js';

const require = createRequire(import.meta.url);
const temp = await mkdtemp(path.join(tmpdir(), 'ncfg-consultant-admin-'));
const dbFile = path.join(temp, 'fixture.db');
const dbPath = path.relative(path.resolve('dist'), dbFile);
const synthetic = () => randomBytes(32).toString('hex');
Object.assign(process.env, {
  NODE_ENV: 'test', ENV_PATH: path.join(temp, 'no-environment-file'), NCFG_LOCAL_TOKEN_BOOTSTRAP: '0',
  DATABASE_CLIENT: 'sqlite', DATABASE_FILENAME: dbPath, HOST: '127.0.0.1', PORT: '0',
  STRAPI_TELEMETRY_DISABLED: 'true', STRAPI_DISABLE_UPDATE_NOTIFICATION: 'true',
  APP_KEYS: synthetic() + ',' + synthetic(), API_TOKEN_SALT: synthetic(), TRANSFER_TOKEN_SALT: synthetic(),
  JWT_SECRET: synthetic(), ADMIN_JWT_SECRET: synthetic(), AWS_BUCKET: 'fixture', AWS_REGION: 'local',
  AWS_ACCESS_KEY_ID: 'fixture', AWS_SECRET_ACCESS_KEY: 'fixture', AWS_ENDPOINT: 'http://127.0.0.1:1',
});
const { createStrapi } = require('@strapi/strapi');
let app;
try {
  app = await createStrapi({ distDir: './dist' }).load();
  assert.equal(path.resolve(app.config.get('database.connection.connection.filename')), dbFile);
  const http = app.server.listen(0, '127.0.0.1');
  await once(http, 'listening');
  const origin = 'http://127.0.0.1:' + http.address().port;
  const send = async (url, { token, body, method = body ? 'POST' : 'GET' } = {}) => {
    const result = await fetch(origin + url, {
      method, headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const json = await result.json().catch(() => ({}));
    return { status: result.status, data: json.data, pagination: json.pagination, error: json.error?.message };
  };
  const first = await send('/admin/register-admin', { body: { firstname: 'Local', lastname: 'Owner', email: 'owner@example.invalid', password: synthetic() + 'Aa1!' } });
  assert.equal(first.status, 200, first.error);
  const users = await createConsultantTestUsers(app);
  const login = async ({ email, password }) => {
    const r = await send('/admin/login', { body: { email, password } });
    assert.equal(r.status, 200, r.error);
    return r.data.token;
  };
  const editor = await login(users.editor);
  const reviewer = await login(users.reviewer);
  const tokenService = app.service('admin::api-token');
  const recordAction = 'api::consultant-turn.consultant-turn.record';
  const write = (await tokenService.create({ name: 'record', type: 'custom', permissions: [recordAction] })).accessKey;
  const read = (await tokenService.create({ name: 'content-read', type: 'read-only' })).accessKey;
  const member = await app.db.query('plugin::users-permissions.user').create({
    data: { username:'visitor', email:'visitor@example.invalid', provider:'local', confirmed:true,
      role: (await app.db.query('plugin::users-permissions.role').findOne({ where:{type:'authenticated'} })).id },
  });
  const visitor = app.plugin('users-permissions').service('jwt').issue({ id: member.id });
  const source = { title: 'Финансовые игры', url: 'https://ncfg.ru/companies/financial-games' };
  const form = { title: 'Консультация для компании', url: '/companies#lead-form' };
  const old = Date.now() - 366 * 86400000;
  const base = {
    conversationId: randomUUID(), turnId: randomUUID(), startedAt: new Date(old).toISOString(), durationMs: 650,
    pagePath: '/companies/financial-games', inputMode: 'suggestion', position: 1, surface: 'preview',
    question: 'С какого возраста дети могут играть?', outcome: 'answer',
    reply: { kind: 'answer', text: 'С шести лет можно играть с родителями.', sources: [source] }, formLinks: [],
  };
  const second = {
    ...base, turnId: randomUUID(), startedAt: new Date(old + 1000).toISOString(), pagePath: '/companies', inputMode: 'typed',
    position: undefined, surface: undefined, question: 'Сколько стоит игра для 83 детей?', outcome: 'missing',
    reply: { kind: 'missing', text: 'На сайте нет цены для такой группы.', audience: 'company' }, formLinks: [form],
  };
  const post = (body, token = write) => send('/api/consultant-turns/record', { body, token });
  for (const token of [null, read, reviewer, visitor]) assert.ok([401,403].includes((await post(base,token)).status));
  const attempt = await Promise.all([post(base),post(base)]);
  assert.deepEqual(attempt.map(r=>r.status), [200,200], JSON.stringify(attempt));
  assert.equal((await post({ ...base, question:'Другое' })).status, 409);
  assert.equal((await post({ ...base, conversationId:randomUUID() })).status, 409);
  assert.equal((await post({ ...base, pagePath:'https://elsewhere.example/' })).status, 400);
  assert.equal((await post(second)).status, 200);
  const other = randomUUID();
  const privateMarker = 'Private QA ' + randomUUID();
  assert.equal((await post({ ...second, conversationId:other, turnId:randomUUID(), inputMode:'suggestion', position:2, surface:'panel' })).status, 200);
  assert.equal((await post({ ...base, conversationId:other, turnId:randomUUID(), inputMode:'typed', position:undefined, surface:undefined, question:privateMarker })).status, 200);
  process.env.CONSULTANT_JOURNAL_ENABLED = '0';
  const url = '/consultant-tools/dialogs';
  const detail = url + '/' + base.conversationId;
  for (const token of [null, read, write, editor, visitor]) for (const p of [url, detail]) {
    assert.ok([401,403].includes((await send(p,{token})).status), 'Protected journal endpoint: ' + p);
  }
  for (const token of [null, read, write]) for (const p of ['/api/consultant-turns','/api/consultant-turns/'+base.turnId]) {
    assert.equal((await send(p,{token})).status,404);
  }
  const hiddenType = '/content-manager/collection-types/api::consultant-turn.consultant-turn';
  for (const token of [editor, reviewer]) assert.ok([403,404].includes((await send(hiddenType,{token})).status));
  const list = await send(url + '?inputMode=typed&outcome=missing', { token:reviewer });
  assert.equal(list.status,200,list.error);
  assert.equal(list.pagination.total,1);
  assert.deepEqual(list.data.map(d=>[d.conversationId,d.pagePath,d.question,d.turns,d.outcome]),[[base.conversationId,base.pagePath,base.question,2,'missing']]);
  assert.equal((await send(url+'?pageSize=1&page=2',{token:reviewer})).data.length,1);
  assert.equal((await send(url+'?pageSize=101',{token:reviewer})).status,400);
  const turns = (await send(detail,{token:reviewer})).data;
  assert.equal(turns.length,2);
  assert.deepEqual(turns.map(t=>t.turnId), [base.turnId,second.turnId]);
  assert.deepEqual(turns[0].reply.sources,[source]);
  assert.deepEqual(turns[1].formLinks,[form]);
  assert.deepEqual((await send(detail+'?page=2&pageSize=1',{token:reviewer})).data.map(t=>t.turnId), [second.turnId]);
  for (const [audience, formUrl] of [
    ['unknown', '/consultation'],
    ['company', '/consultation?audience=company'],
    ['individual', '/consultation?audience=individual'],
    ['individual', '/individuals#lead-form'],
  ]) {
    const conversationId = randomUUID();
    const formLinks = [{ title: 'Запись на консультацию', url: formUrl }];
    const result = await post({
      ...second, conversationId, turnId: randomUUID(), formLinks, reply: { ...second.reply, audience },
    });
    assert.equal(result.status, 200, formUrl);
    const recorded = await send(url + '/' + conversationId, { token: reviewer });
    assert.deepEqual(recorded.data[0].formLinks, formLinks);
  }
  const unsupportedForm = { ...form, url: '/consultation?audience=other' };
  assert.equal((await post({ ...second, turnId: randomUUID(), formLinks: [unsupportedForm] })).status, 400);
  assert.deepEqual(await seedConsultantSuggestions(app), { total:21, created:21 });
  const docs = app.documents(suggestionUid);
  const suggestions = await docs.findFirst({ filters:{pageKey:base.pagePath}, status:'published' });
  const cm = '/content-manager/collection-types/'+suggestionUid+'/'+suggestions.documentId;
  const revised = 'Синтетический вопрос для проверки?';
  assert.equal((await send(cm,{token:reviewer,method:'PUT',body:{question1:revised}})).status,403);
  assert.equal((await send(cm,{token:editor,method:'PUT',body:{question1:revised}})).status,200);
  assert.deepEqual(await seedConsultantSuggestions(app), { total:21, created:0 });
  assert.equal((await docs.findOne({documentId:suggestions.documentId})).question1,revised);
  assert.notEqual((await docs.findOne({documentId:suggestions.documentId,status:'published'})).question1,revised);
  assert.equal((await send(cm+'/actions/publish',{token:editor,method:'POST',body:{}})).status,200);
  assert.equal((await docs.findOne({documentId:suggestions.documentId,status:'published'})).question1,revised);
  // Exercise the catalog layout used by the production image and a repeated startup.
  await mkdir(path.join(temp, 'data'));
  await copyFile(new URL('../../web/shared/data/consultant-suggestions.json', import.meta.url),
    path.join(temp, 'data', 'consultant-suggestions.json'));
  const packagedCms = { db: app.db, store: app.store, documents: app.documents, dirs: { app: { root: temp } } };
  const missingSet = await docs.findFirst({ filters: { pageKey: '/companies' } });
  await docs.delete({ documentId: missingSet.documentId });
  await docs.unpublish({ documentId: suggestions.documentId });
  await initializeConsultantSuggestions(packagedCms);
  assert.equal((await docs.findMany({ status: 'draft' })).length, 21);
  assert.equal((await docs.findOne({ documentId: suggestions.documentId })).question1, revised);
  assert.equal(await docs.findOne({ documentId: suggestions.documentId, status: 'published' }), null);
  const restoredSet = await docs.findFirst({ filters: { pageKey: '/companies' }, status: 'published' });
  await docs.delete({ documentId: restoredSet.documentId });
  await initializeConsultantSuggestions(packagedCms);
  assert.equal(await docs.findFirst({ filters: { pageKey: '/companies' } }), null);
  // Exercise the actual allow-listed copy between two independent local stores.
  for (const type of ['team-config','expert-config']) {
    const singleton = app.documents('api::'+type+'.'+type);
    if (!await singleton.findFirst()) await singleton.create({ data: { title: 'Synthetic' } });
  }
  const destFile = path.join(temp,'public-copy.sqlite');
  await promisify(execFile)(process.execPath,['scripts/sync-prod-api-to-local.mjs'],{
    env: { ...process.env, DATABASE_FILENAME: path.relative(path.resolve('dist'),destFile),
      PROD_STRAPI_URL: origin, STRAPI_PROD_API_TOKEN: read },
  });
  const Database = require('better-sqlite3');
  const copied = new Database(destFile,{readonly:true});
  try {
    assert.equal(copied.prepare('select count(*) as n from consultant_turns').get().n,0);
    assert.ok(copied.prepare('select count(*) as n from blog_categories').get().n > 0);
    assert.equal(copied.serialize().includes(Buffer.from(privateMarker)), false);
  } finally { copied.close(); }
  const transfer = spawnSync('bash',['scripts/sync-prod-to-local.sh'],{env:{PATH:process.env.PATH,TMPDIR:temp},encoding:'utf8'});
  assert.equal(transfer.status,1);
  assert.match(transfer.stderr,/Полный экспорт/);
  // Restore a private test backup into another isolated database and read a year-old pair.
  const backup = path.join(temp,'backup.sqlite');
  const restore = path.join(temp,'restored.sqlite');
  const db = new Database(dbFile, {readonly:true});
  try { await db.backup(backup); } finally { db.close(); }
  await copyFile(backup,restore);
  const restored = new Database(restore, {readonly:true});
  try {
    assert.deepEqual(restored.prepare('select question from consultant_turns where conversation_id=? order by started_at').all(base.conversationId).map(r=>r.question), [base.question,second.question]);
  } finally { restored.close(); }
  console.log('Passed: first admin, write-only token, private journal roles, same-turn filters, chronology, idempotent concurrent records, suggestion edits and publication, transfer guard, old records after restoration.');
} finally {
  if (app) await app.destroy();
  await rm(temp,{recursive:true,force:true});
}
