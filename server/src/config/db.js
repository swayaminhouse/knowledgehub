
const { Pool, Client } = require('pg');
const { AsyncLocalStorage } = require('node:async_hooks');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const hyperdriveContext = new AsyncLocalStorage();

let localPool = null;
let isConnected = false;
let dbMode = 'postgres';
let connectionError = null;

// In-memory fallback storage
const inMemoryStore = {
  users: [],
  resources: [],
  resource_files: [],
  resource_links: [],
  notes: [],
  sessions: {},
};

const databaseUrl = process.env.DATABASE_URL;

// Traditional Node.js development uses the existing DATABASE_URL pool.
// Cloudflare Workers supply a Hyperdrive connection string per request.
if (databaseUrl) {
  const isNeon =
    databaseUrl.includes('neon.tech') ||
    databaseUrl.includes('sslmode=require');

  localPool = new Pool({
    connectionString: databaseUrl,
    ssl: isNeon ? { rejectUnauthorized: false } : undefined,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    keepAlive: true,
  });

  localPool.on('error', (err) => {
    console.error(
      '[DB] Unexpected error on idle PostgreSQL client:',
      err.message
    );
  });
}

function getHyperdriveConnectionString() {
  const connectionString =
    hyperdriveContext.getStore()?.connectionString ||
    process.env.HYPERDRIVE_CONNECTION_STRING;

  if (!connectionString) {
    throw new Error(
      'Cloudflare Hyperdrive is not available in the current request context.'
    );
  }

  return connectionString;
}

let hyperdriveSchemaEnsured = false;

async function ensureHyperdriveSchema(client) {
  if (hyperdriveSchemaEnsured) return;
  hyperdriveSchemaEnsured = true;

  try {
    await client.query(`
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(150) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'user',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';

      CREATE TABLE IF NOT EXISTS "session" (
        "sid" VARCHAR NOT NULL PRIMARY KEY,
        "sess" JSON NOT NULL,
        "expire" TIMESTAMPTZ NOT NULL
      );

      CREATE INDEX IF NOT EXISTS "idx_session_expire" ON "session"("expire");

      CREATE TABLE IF NOT EXISTS resources (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        resource_type VARCHAR(30) NOT NULL CHECK (resource_type IN ('document', 'video', 'website', 'image', 'audio', 'note', 'other')),
        subject VARCHAR(150),
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_accessed_at TIMESTAMPTZ
      );

      CREATE TABLE IF NOT EXISTS resource_files (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
        original_name VARCHAR(255) NOT NULL,
        storage_key TEXT NOT NULL,
        mime_type VARCHAR(150),
        file_size BIGINT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS resource_links (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        provider VARCHAR(50),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS notes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
        title VARCHAR(255),
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

    `);
  } catch (err) {
    console.error('[DB] Hyperdrive schema check error:', err.message);
  }
}

async function getRequestHyperdriveClient(store) {
  if (store.client) {
    return store.client;
  }

  if (!store.clientPromise) {
    store.clientPromise = (async () => {
      const client = new Client({
        connectionString: store.connectionString,
      });
      await client.connect();
      await ensureHyperdriveSchema(client);
      store.client = client;
      return client;
    })();
  }

  return store.clientPromise;
}

async function closeRequestHyperdriveClient() {
  const store = hyperdriveContext.getStore();
  if (!store) return;

  const client = store.client || (store.clientPromise ? await store.clientPromise.catch(() => null) : null);
  store.client = null;
  store.clientPromise = null;

  if (client) {
    await client.end().catch(() => {});
  }
}

async function withHyperdriveClient(callback) {
  const store = hyperdriveContext.getStore();
  if (store && store.connectionString) {
    const client = await getRequestHyperdriveClient(store);
    return await callback(client);
  }

  const client = new Client({
    connectionString: getHyperdriveConnectionString(),
  });

  await client.connect();

  try {
    await ensureHyperdriveSchema(client);
    return await callback(client);
  } finally {
    await client.end();
  }
}

// Call this around each incoming Worker request in worker.mjs.
// AsyncLocalStorage keeps concurrent requests isolated.
function runWithHyperdrive(connectionString, callback) {
  if (!connectionString) {
    throw new Error(
      'Missing HYPERDRIVE.connectionString binding.'
    );
  }

  return hyperdriveContext.run(
    { connectionString, client: null, clientPromise: null },
    callback
  );
}

// Pool-compatible facade for existing application code
const pool = {
  query: async (...args) => {
    if (hyperdriveContext.getStore() || process.env.HYPERDRIVE_CONNECTION_STRING) {
      return withHyperdriveClient((client) =>
        client.query(...args)
      );
    }

    if (localPool && isConnected) {
      return localPool.query(...args);
    }

    return query(...args);
  },

  connect: async () => connect(),

  end: async () => {
    if (localPool) {
      return localPool.end();
    }
  },

  on: (...args) => {
    if (localPool) {
      localPool.on(...args);
    }

    return pool;
  },
};

// Automatic migration for local development only
async function runAutoMigration(client) {
  try {
    const migrationPath = path.join(
      __dirname,
      '../migrations/001_initial_schema.sql'
    );

    if (fs.existsSync(migrationPath)) {
      const sql = fs.readFileSync(migrationPath, 'utf8');

      await client.query(sql);

      console.log(
        '[DB] Auto-migration 001_initial_schema.sql executed successfully.'
      );
    }
  } catch (err) {
    console.error(
      '[DB] Auto-migration error:',
      err.message
    );
  }
}

// Initialize traditional local PostgreSQL connection.
// Worker requests do not call this function.
async function initDatabase({
  runMigrations = true,
} = {}) {
  if (!localPool) {
    console.warn(
      '[DB] No DATABASE_URL provided. Worker requests must use the HYPERDRIVE binding.'
    );

    dbMode = 'fallback';
    return;
  }

  let client;

  try {
    client = await localPool.connect();

    const res = await client.query('SELECT NOW()');

    isConnected = true;
    dbMode = 'postgres';
    connectionError = null;

    console.log(
      '[DB] Connected to PostgreSQL successfully at:',
      res.rows[0].now
    );

    if (runMigrations) {
      await runAutoMigration(client);
    }
  } catch (err) {
    isConnected = false;
    connectionError = err.message;

    console.warn('\n======================================================');
    console.warn('[DB WARNING] Could not connect to PostgreSQL:');
    console.warn(err.message);
    console.warn('Check DATABASE_URL in server/.env.');
    console.warn('Switched to in-memory store for local development.');
    console.warn('======================================================\n');

    dbMode = 'fallback';
  } finally {
    if (client) {
      client.release();
    }
  }
}

// Gracefully close database connections
async function closeDatabase() {
  if (localPool) {
    try {
      await localPool.end();
    } catch (err) {
      console.error('[DB] Error closing PostgreSQL pool:', err.message);
    } finally {
      localPool = null;
      isConnected = false;
      dbMode = 'fallback';
    }
  }
}

// Database health check
async function checkDatabaseHealth() {
  try {
    if (hyperdriveContext.getStore() || process.env.HYPERDRIVE_CONNECTION_STRING) {
      const start = Date.now();

      const res = await query(
        'SELECT NOW() as current_time, count(*) as user_count FROM users'
      );

      return {
        status: 'healthy',
        database: 'PostgreSQL (Cloudflare Hyperdrive / Neon)',
        latency: `${Date.now() - start}ms`,
        timestamp: res.rows[0]?.current_time,
        tables_verified: true,
      };
    }

    if (
      dbMode === 'postgres' &&
      localPool &&
      isConnected
    ) {
      const start = Date.now();

      const res = await localPool.query(
        'SELECT NOW() as current_time, count(*) as user_count FROM users'
      );

      return {
        status: 'healthy',
        database: 'PostgreSQL (Neon/Local)',
        latency: `${Date.now() - start}ms`,
        timestamp: res.rows[0]?.current_time,
        tables_verified: true,
      };
    }
  } catch (err) {
    return {
      status: 'degraded',
      database: 'PostgreSQL',
      error: err.message,
    };
  }

  return {
    status: 'development_fallback',
    database: 'In-Memory Relational Fallback (Local Development Only)',
    warning:
      'Configure DATABASE_URL locally or HYPERDRIVE in Cloudflare.',
    connection_error: connectionError,
  };
}

// Unified query wrapper
async function query(text, params = []) {
  if (hyperdriveContext.getStore() || process.env.HYPERDRIVE_CONNECTION_STRING) {
    return withHyperdriveClient((client) =>
      client.query(text, params)
    );
  }

  if (
    dbMode === 'postgres' &&
    localPool &&
    isConnected
  ) {
    return localPool.query(text, params);
  }

  return executeFallbackQuery(text, params);
}

// Fallback execution logic
function executeFallbackQuery(text, params) {
  const normalized = text.trim();

  // Handle session queries for connect-pg-simple
  if (normalized.includes('FROM "session"') || normalized.includes('FROM session')) {
    const sid = params[0];
    const sess = inMemoryStore.sessions?.[sid];
    if (sess) {
      return {
        rows: [{ sess: typeof sess === 'string' ? JSON.parse(sess) : sess }],
        rowCount: 1,
      };
    }
    return { rows: [], rowCount: 0 };
  }

  if (
    normalized.includes('INTO "session"') ||
    normalized.includes('INTO session') ||
    normalized.includes('UPDATE "session"') ||
    normalized.includes('UPDATE session')
  ) {
    if (!inMemoryStore.sessions) inMemoryStore.sessions = {};
    // connect-pg-simple passes [sess, expire, sid]
    const sess = params[0];
    const sid = params[2] || params[0];
    inMemoryStore.sessions[sid] = sess;
    return { rows: [{ sid }], rowCount: 1 };
  }

  if (normalized.includes('DELETE FROM "session"') || normalized.includes('DELETE FROM session')) {
    if (inMemoryStore.sessions && params[0]) {
      delete inMemoryStore.sessions[params[0]];
    }
    return { rows: [], rowCount: 1 };
  }

  // Handle SELECT 1
  if (normalized.startsWith('SELECT 1')) {
    return {
      rows: [{ '?column?': 1 }],
      rowCount: 1,
    };
  }

  // Users: INSERT
  if (normalized.startsWith('INSERT INTO users')) {
    const [name, email, password_hash, role] = params;

    const existing = inMemoryStore.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );

    if (existing) {
      const error = new Error(
        'duplicate key value violates unique constraint "users_email_key"'
      );

      error.code = '23505';
      throw error;
    }

    const newUser = {
      id: uuidv4(),
      name,
      email,
      password_hash,
      role: role || 'user',
      created_at: new Date(),
      updated_at: new Date(),
    };

    inMemoryStore.users.push(newUser);

    return {
      rows: [newUser],
      rowCount: 1,
    };
  }

  // Users: SELECT by email
  if (
    normalized.includes('FROM users') &&
    (normalized.includes('WHERE email =') ||
      normalized.includes('LOWER(email)') ||
      normalized.includes('WHERE LOWER(email)') ||
      normalized.includes('TRIM(email)'))
  ) {
    const email = params[0];

    const user = inMemoryStore.users.find(
      (u) =>
        u.email.toLowerCase() ===
        (email || '').toLowerCase()
    );

    return {
      rows: user ? [user] : [],
      rowCount: user ? 1 : 0,
    };
  }

  // Users: SELECT by ID
  if (
    normalized.includes('FROM users') &&
    (normalized.includes('WHERE id =') || normalized.includes('WHERE id='))
  ) {
    const id = params[0];

    const user = inMemoryStore.users.find(
      (u) => u.id === id
    );

    return {
      rows: user ? [user] : [],
      rowCount: user ? 1 : 0,
    };
  }

  // Resources: INSERT
  if (normalized.startsWith('INSERT INTO resources')) {
    const [
      user_id,
      title,
      description,
      resource_type,
      subject,
      status,
    ] = params;

    const newResource = {
      id: uuidv4(),
      user_id,
      title,
      description: description || '',
      resource_type,
      subject: subject || null,
      status: status || 'active',
      created_at: new Date(),
      updated_at: new Date(),
      last_accessed_at: null,
    };

    inMemoryStore.resources.unshift(newResource);

    return {
      rows: [newResource],
      rowCount: 1,
    };
  }

  // Resource files: INSERT
  if (normalized.startsWith('INSERT INTO resource_files')) {
    const [
      resource_id,
      original_name,
      storage_key,
      mime_type,
      file_size,
    ] = params;

    const newFile = {
      id: uuidv4(),
      resource_id,
      original_name,
      storage_key,
      mime_type,
      file_size,
      created_at: new Date(),
    };

    inMemoryStore.resource_files.push(newFile);

    return {
      rows: [newFile],
      rowCount: 1,
    };
  }

  // Resource links: INSERT
  if (normalized.startsWith('INSERT INTO resource_links')) {
    const [resource_id, url, provider] = params;

    const newLink = {
      id: uuidv4(),
      resource_id,
      url,
      provider,
      created_at: new Date(),
    };

    inMemoryStore.resource_links.push(newLink);

    return {
      rows: [newLink],
      rowCount: 1,
    };
  }

  // Notes: INSERT
  if (normalized.startsWith('INSERT INTO notes')) {
    const [user_id, resource_id, title, content] = params;

    const newNote = {
      id: uuidv4(),
      user_id,
      resource_id,
      title: title || '',
      content,
      created_at: new Date(),
      updated_at: new Date(),
    };

    inMemoryStore.notes.unshift(newNote);

    return {
      rows: [newNote],
      rowCount: 1,
    };
  }

  // Resources: SELECT COUNT
  if (
    normalized.includes('COUNT(*) as total FROM resources') ||
    normalized.includes('COUNT(DISTINCT r.id) as total FROM resources')
  ) {
    let userRes = inMemoryStore.resources.filter((r) => r.status === 'active');

    if (normalized.includes('user_id =') || normalized.includes('r.user_id =')) {
      const userParam = params.find(
        (p) => typeof p === 'string' && inMemoryStore.users.some((u) => u.id === p)
      );
      if (userParam) {
        userRes = userRes.filter((r) => r.user_id === userParam);
      }
    }

    return {
      rows: [{ total: userRes.length }],
      rowCount: 1,
    };
  }

  // Dashboard: Total resources
  if (/COUNT\(\*\)\s+AS\s+count\s+FROM\s+resources/i.test(normalized)) {
    const userId = params[0];

    const count = inMemoryStore.resources.filter(
      (r) => r.user_id === userId && r.status === 'active'
    ).length;

    return {
      rows: [{ count }],
      rowCount: 1,
    };
  }

  // Dashboard: Total documents
  if (
    normalized.includes('COUNT(DISTINCT r.id)') &&
    normalized.includes('resource_files rf ON rf.resource_id = r.id')
  ) {
    const userId = params[0];

    const fileResIds = new Set(
      inMemoryStore.resource_files.map((f) => f.resource_id)
    );

    const count = inMemoryStore.resources.filter(
      (r) =>
        r.user_id === userId &&
        r.status === 'active' &&
        fileResIds.has(r.id)
    ).length;

    return {
      rows: [{ count }],
      rowCount: 1,
    };
  }

  // Dashboard: Total links
  if (
    normalized.includes('COUNT(DISTINCT r.id)') &&
    normalized.includes('resource_links rl ON rl.resource_id = r.id')
  ) {
    const userId = params[0];

    const linkResIds = new Set(
      inMemoryStore.resource_links.map((l) => l.resource_id)
    );

    const count = inMemoryStore.resources.filter(
      (r) =>
        r.user_id === userId &&
        r.status === 'active' &&
        linkResIds.has(r.id)
    ).length;

    return {
      rows: [{ count }],
      rowCount: 1,
    };
  }

  // Dashboard: Total notes
  if (/COUNT\(\*\)\s+AS\s+count\s+FROM\s+notes/i.test(normalized)) {
    const userId = params[0];

    const count = inMemoryStore.notes.filter(
      (n) => n.user_id === userId
    ).length;

    return {
      rows: [{ count }],
      rowCount: 1,
    };
  }

  // Single Resource (by ID, with optional user_id)
  if (
    normalized.includes('FROM resources') &&
    (normalized.includes('WHERE r.id = $1') ||
      normalized.includes('WHERE id = $1') ||
      normalized.includes('WHERE r.id=$1') ||
      normalized.includes('WHERE id=$1') ||
      normalized.includes('WHERE r.id = $1 AND r.user_id = $2') ||
      normalized.includes('WHERE id = $1 AND user_id = $2'))
  ) {
    const resId = params[0];
    const userId = params[1];

    const r = inMemoryStore.resources.find(
      (item) => item.id === resId && (!userId || item.user_id === userId)
    );

    if (!r) {
      return {
        rows: [],
        rowCount: 0,
      };
    }

    const file = inMemoryStore.resource_files.find(
      (f) => f.resource_id === r.id
    );

    const link = inMemoryStore.resource_links.find(
      (l) => l.resource_id === r.id
    );

    return {
      rows: [
        {
          id: r.id,
          user_id: r.user_id,
          title: r.title,
          description: r.description,
          resource_type: r.resource_type,
          subject: r.subject,
          status: r.status,
          created_at: r.created_at,
          updated_at: r.updated_at,
          last_accessed_at: r.last_accessed_at,
          file_id: file?.id || null,
          file_name: file?.original_name || null,
          storage_key: file?.storage_key || null,
          mime_type: file?.mime_type || null,
          file_size: file?.file_size || null,
          link_id: link?.id || null,
          link_url: link?.url || null,
          link_provider: link?.provider || null,
        },
      ],
      rowCount: 1,
    };
  }

  // Resources List
  if (normalized.includes('FROM resources r')) {
    let list = inMemoryStore.resources.filter((r) => r.status === 'active');

    if (normalized.includes('user_id =') || normalized.includes('r.user_id =')) {
      const userParam = params.find(
        (p) => typeof p === 'string' && inMemoryStore.users.some((u) => u.id === p)
      );
      if (userParam) {
        list = list.filter((r) => r.user_id === userParam);
      }
    }

    const typeParam = params.find(
      (p) =>
        [
          'document',
          'video',
          'website',
          'image',
          'audio',
          'note',
          'other',
        ].includes(p)
    );

    if (typeParam) {
      list = list.filter(
        (r) => r.resource_type === typeParam
      );
    }

    const searchParam = params.find(
      (p) =>
        typeof p === 'string' &&
        p.startsWith('%') &&
        p.endsWith('%')
    );

    if (searchParam) {
      const q = searchParam.slice(1, -1).toLowerCase();

      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.description &&
            r.description.toLowerCase().includes(q)) ||
          (r.subject &&
            r.subject.toLowerCase().includes(q))
      );
    }

    const rows = list.map((r) => {
      const file = inMemoryStore.resource_files.find(
        (f) => f.resource_id === r.id
      );

      const link = inMemoryStore.resource_links.find(
        (l) => l.resource_id === r.id
      );

      const noteCount = inMemoryStore.notes.filter(
        (n) => n.resource_id === r.id
      ).length;

      return {
        id: r.id,
        user_id: r.user_id,
        title: r.title,
        description: r.description,
        resource_type: r.resource_type,
        subject: r.subject,
        status: r.status,
        created_at: r.created_at,
        updated_at: r.updated_at,
        last_accessed_at: r.last_accessed_at,
        file_id: file?.id || null,
        file_name: file?.original_name || null,
        storage_key: file?.storage_key || null,
        mime_type: file?.mime_type || null,
        file_size: file?.file_size || null,
        link_id: link?.id || null,
        link_url: link?.url || null,
        link_provider: link?.provider || null,
        notes_count: noteCount,
      };
    });

    return {
      rows,
      rowCount: rows.length,
    };
  }

  // Notes List
  if (
    normalized.includes('FROM notes n') ||
    normalized.includes('FROM notes WHERE')
  ) {
    const userId = params[0];

    const resourceId =
      params.length > 1 && uuidPattern(params[1])
        ? params[1]
        : null;

    let list = inMemoryStore.notes.filter(
      (n) => n.user_id === userId
    );

    if (resourceId) {
      list = list.filter(
        (n) => n.resource_id === resourceId
      );
    }

    const rows = list.map((n) => {
      const res = inMemoryStore.resources.find(
        (r) => r.id === n.resource_id
      );

      return {
        id: n.id,
        user_id: n.user_id,
        resource_id: n.resource_id,
        title: n.title,
        content: n.content,
        created_at: n.created_at,
        updated_at: n.updated_at,
        resource_title: res?.title || 'Resource',
        resource_type: res?.resource_type || 'other',
      };
    });

    return {
      rows,
      rowCount: rows.length,
    };
  }

  // Resource files: SELECT
  if (
    normalized.includes(
      'FROM resource_files WHERE resource_id ='
    )
  ) {
    const resId = params[0];

    const files = inMemoryStore.resource_files.filter(
      (f) => f.resource_id === resId
    );

    return {
      rows: files,
      rowCount: files.length,
    };
  }

  // Single Note
  if (
    normalized.includes('FROM notes') &&
    normalized.includes('id = $1')
  ) {
    const [noteId, userId] = params;

    const note = inMemoryStore.notes.find(
      (n) =>
        n.id === noteId &&
        (!userId || n.user_id === userId)
    );

    return {
      rows: note ? [note] : [],
      rowCount: note ? 1 : 0,
    };
  }

  // Update resource last accessed
  if (
    normalized.startsWith(
      'UPDATE resources SET last_accessed_at = NOW() WHERE id = $1'
    )
  ) {
    const [resId] = params;

    const r = inMemoryStore.resources.find(
      (item) => item.id === resId
    );

    if (r) {
      r.last_accessed_at = new Date();
    }

    return {
      rows: r
        ? [{ last_accessed_at: r.last_accessed_at }]
        : [],
      rowCount: r ? 1 : 0,
    };
  }

  // Update resources
  if (normalized.startsWith('UPDATE resources')) {
    const id = params[params.length - 1];

    const r = inMemoryStore.resources.find(
      (item) => item.id === id
    );

    if (r) {
      if (params.length >= 4) {
        r.title =
          params[0] !== undefined ? params[0] : r.title;

        r.description =
          params[1] !== undefined ? params[1] : r.description;

        r.subject =
          params[2] !== undefined ? params[2] : r.subject;

        r.status =
          params[3] !== undefined ? params[3] : r.status;
      }

      r.updated_at = new Date();
    }

    return {
      rows: r ? [r] : [],
      rowCount: r ? 1 : 0,
    };
  }

  // Update notes
  if (normalized.startsWith('UPDATE notes')) {
    const id = params[params.length - 1];

    const n = inMemoryStore.notes.find(
      (item) => item.id === id
    );

    if (n) {
      n.title =
        params[0] !== undefined ? params[0] : n.title;

      n.content =
        params[1] !== undefined ? params[1] : n.content;

      n.updated_at = new Date();
    }

    return {
      rows: n ? [n] : [],
      rowCount: n ? 1 : 0,
    };
  }

  // Delete notes
  if (
    normalized.startsWith(
      'DELETE FROM notes WHERE id = $1'
    )
  ) {
    const [id] = params;

    const idx = inMemoryStore.notes.findIndex(
      (n) => n.id === id
    );

    if (idx !== -1) {
      inMemoryStore.notes.splice(idx, 1);
    }

    return {
      rows: [],
      rowCount: 1,
    };
  }

  // Delete resources
  if (
    normalized.startsWith(
      'DELETE FROM resources WHERE id = $1'
    )
  ) {
    const [id] = params;

    const idx = inMemoryStore.resources.findIndex(
      (r) => r.id === id
    );

    if (idx !== -1) {
      inMemoryStore.resources.splice(idx, 1);
    }

    inMemoryStore.resource_files =
      inMemoryStore.resource_files.filter(
        (f) => f.resource_id !== id
      );

    inMemoryStore.resource_links =
      inMemoryStore.resource_links.filter(
        (l) => l.resource_id !== id
      );

    inMemoryStore.notes =
      inMemoryStore.notes.filter(
        (n) => n.resource_id !== id
      );

    return {
      rows: [],
      rowCount: 1,
    };
  }

  return {
    rows: [],
    rowCount: 0,
  };
}

function uuidPattern(str) {
  return (
    typeof str === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      str
    )
  );
}

// Database transaction connection
async function connect() {
  // Cloudflare Hyperdrive transaction
  if (hyperdriveContext.getStore() || process.env.HYPERDRIVE_CONNECTION_STRING) {
    const client = new Client({
      connectionString: getHyperdriveConnectionString(),
    });

    await client.connect();

    let released = false;

    return {
      query: (...args) => client.query(...args),

      release: () => {
        if (released) return;

        released = true;

        // Existing controllers call release() without awaiting it.
        client.end().catch((err) => {
          console.error(
            '[DB] Error closing Hyperdrive transaction client:',
            err.message
          );
        });
      },
    };
  }

  // Local PostgreSQL transaction
  if (
    dbMode !== 'postgres' ||
    !localPool ||
    !isConnected
  ) {
    throw new Error(
      'PostgreSQL connection is unavailable. Cannot start a database transaction.'
    );
  }

  return localPool.connect();
}

module.exports = {
  pool,
  query,
  connect,
  initDatabase,
  closeDatabase,
  checkDatabaseHealth,
  getDbMode: () =>
    hyperdriveContext.getStore()
      ? 'hyperdrive'
      : dbMode,
  runWithHyperdrive,
  closeRequestHyperdriveClient,
  inMemoryStore,
};
