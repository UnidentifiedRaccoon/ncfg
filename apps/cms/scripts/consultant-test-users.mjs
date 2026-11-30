import { randomBytes } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';

const suggestion = 'api::consultant-suggestion-set.consultant-suggestion-set';
const fields = ['pageKey', 'title', 'question1', 'question2', 'question3'];

// Credentials are returned only to the calling test process, never logged.
export async function createConsultantTestUsers(strapi) {
  const client = strapi.config.get('database.connection.client');
  const dbHost = strapi.config.get('database.connection.connection.host');
  const socket = typeof dbHost === 'string' && isAbsolute(dbHost) ? await stat(dbHost) : null;
  const privateSocket = socket?.isDirectory() && socket.uid === process.getuid?.() && (socket.mode & 0o077) === 0;
  if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1'].includes(strapi.config.get('server.host')) ||
      (client !== 'sqlite' && !privateSocket && !['localhost','127.0.0.1'].includes(dbHost))) throw new Error('A local fixture database is required');
  if (!await strapi.db.query('admin::user').count()) throw new Error('Register the local owner administrator first');
  const group = randomBytes(5).toString('hex');
  const create = async (label, permissions) => {
    const role = await strapi.service('admin::role').create({ name: 'Consultant QA ' + label + ' ' + group });
    await strapi.service('admin::role').assignPermissions(role.id, permissions);
    const email = label + '-' + group + '@example.invalid';
    const password = randomBytes(20).toString('hex') + 'Aa9!';
    const user = await strapi.service('admin::user').create({ email, password, firstname: label, lastname: 'QA', isActive: true, roles: [role.id] });
    return { email, password, userId: user.id, roleId: role.id };
  };
  return {
    editor: await create('editor', ['read','update','publish'].map(verb => ({
      action: 'plugin::content-manager.explorer.' + verb, subject: suggestion,
      properties: verb === 'publish' ? {} : { fields },
    }))),
    reviewer: await create('reviewer', [{ action: 'api::consultant.dialogs.read', subject: null }]),
  };
}
