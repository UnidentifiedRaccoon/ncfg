import { isAbsolute } from 'node:path';
import { userInfo } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createLocalCmsEnvironment } from '../../../scripts/dev-lib.mjs';
import { seedConsultantSuggestions } from '../src/consultant-suggestions.js';

export { seedConsultantSuggestions, suggestionUid } from '../src/consultant-suggestions.js';

export async function withLocalCms(run) {
  const host = process.env.DATABASE_HOST;
  const privateSocket = host && isAbsolute(host);
  if (process.env.NODE_ENV === 'production' || process.env.DEPLOY_ENV === 'production' ||
      (host && !privateSocket && !['localhost', '127.0.0.1', '::1'].includes(host))) {
    throw new Error('This command requires a local development PostgreSQL database.');
  }
  process.chdir(fileURLToPath(new URL('../', import.meta.url)));
  // Support a disposable local PostgreSQL cluster over its Unix socket.
  const database = privateSocket ? {
    DATABASE_HOST: host, DATABASE_PORT: process.env.DATABASE_PORT || '5432',
    DATABASE_NAME: process.env.DATABASE_NAME || 'strapi',
    DATABASE_USERNAME: process.env.DATABASE_USERNAME || userInfo().username, DATABASE_PASSWORD: '',
  } : {};
  Object.assign(process.env, createLocalCmsEnvironment({}), database, { ENV_PATH: '/dev/null', STRAPI_TELEMETRY_DISABLED: 'true', NCFG_LOCAL_TOKEN_BOOTSTRAP: '0' });
  const { createStrapi, compileStrapi } = createRequire(import.meta.url)('@strapi/strapi');
  const options = await compileStrapi();
  const app = await createStrapi(options).load();
  try {
    return await run(app);
  } finally {
    await app.destroy();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { created, total } = await withLocalCms(seedConsultantSuggestions);
  console.log(`Local consultant suggestions: created ${created} of ${total} sets.`);
}
