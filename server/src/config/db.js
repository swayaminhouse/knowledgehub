const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

let pool = null;
let isConnected = false;
let dbMode = 'postgres'; // 'postgres' or 'fallback'
let connectionError = null;

// In-memory fallback storage in case PostgreSQL is unavailable during initial setup
const inMemoryStore = {
  users: [],
  resources: [],
  resource_files: [],
  resource_links: [],
  notes: [],
};

const databaseUrl = process.env.DATABASE_URL;

if (databaseUrl) {
  const isNeon = databaseUrl.includes('neon.tech') || databaseUrl.includes('sslmode=require');
  pool = new Pool({
    connectionString: databaseUrl,
    ssl: isNeon ? { rejectUnauthorized: false } : undefined,
    connectionTimeoutMillis: 5000,
  });

  pool.on('error', (err) => {
    console.error('[DB] Unexpected error on idle PostgreSQL client:', err.message);
  });
}

// Function to auto-run initial schema migration
async function runAutoMigration(client) {
  try {
    const migrationPath = path.join(__dirname, '../migrations/001_initial_schema.sql');
    if (fs.existsSync(migrationPath)) {
      const sql = fs.readFileSync(migrationPath, 'utf8');
      await client.query(sql);
      console.log('[DB] Auto-migration 001_initial_schema.sql executed successfully.');
    }
  } catch (err) {
    console.error('[DB] Auto-migration error:', err.message);
  }
}

// Initialize database connection
async function initDatabase() {
  if (!pool) {
    console.warn('[DB] No DATABASE_URL provided. Operating in development fallback mode.');
    dbMode = 'fallback';
    return;
  }

  try {
    const client = await pool.connect();
    const res = await client.query('SELECT NOW()');
    isConnected = true;
    dbMode = 'postgres';
    console.log('[DB] Connected to PostgreSQL successfully at:', res.rows[0].now);

    // Run schema migrations automatically
    await runAutoMigration(client);
    client.release();
  } catch (err) {
    isConnected = false;
    connectionError = err.message;
    console.warn('\n======================================================');
    console.warn('[DB WARNING] Could not connect to PostgreSQL:');
    console.warn(err.message);
    console.warn('To use Neon PostgreSQL, set your DATABASE_URL in server/.env:');
    console.warn('DATABASE_URL=postgresql://user:password@ep-xyz.neon.tech/neondb?sslmode=require');
    console.warn('Switched to resilient in-memory store so you can explore the app immediately!');
    console.warn('======================================================\n');
    dbMode = 'fallback';
  }
}

// Health check function
async function checkDatabaseHealth() {
  if (dbMode === 'postgres' && pool && isConnected) {
    try {
      const start = Date.now();
      const res = await pool.query('SELECT NOW() as current_time, count(*) as user_count FROM users');
      const latency = Date.now() - start;
      return {
        status: 'healthy',
        database: 'PostgreSQL (Neon/Local)',
        latency: `${latency}ms`,
        timestamp: res.rows[0]?.current_time,
        tables_verified: true,
      };
    } catch (err) {
      return {
        status: 'degraded',
        database: 'PostgreSQL',
        error: err.message,
      };
    }
  }

  return {
    status: 'development_fallback',
    database: 'In-Memory Relational Fallback (Ready for Neon PostgreSQL)',
    warning: 'To connect to Neon PostgreSQL, update DATABASE_URL in server/.env',
    connection_error: connectionError,
  };
}

// Unified query wrapper supporting PostgreSQL and fallback
async function query(text, params = []) {
  if (dbMode === 'postgres' && pool && isConnected) {
    return await pool.query(text, params);
  }

  // Fallback simulator for common operations if PG is not yet configured
  return executeFallbackQuery(text, params);
}

// Fallback execution logic for development when PostgreSQL is not yet configured
function executeFallbackQuery(text, params) {
  const normalized = text.trim();

  // Handle SELECT 1
  if (normalized.startsWith('SELECT 1')) {
    return { rows: [{ '?column?': 1 }], rowCount: 1 };
  }

  // Users: INSERT INTO users ... RETURNING *
  if (normalized.startsWith('INSERT INTO users')) {
    const [name, email, password_hash] = params;
    const existing = inMemoryStore.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      const error = new Error('duplicate key value violates unique constraint "users_email_key"');
      error.code = '23505';
      throw error;
    }
    const newUser = {
      id: uuidv4(),
      name,
      email,
      password_hash,
      created_at: new Date(),
      updated_at: new Date(),
    };
    inMemoryStore.users.push(newUser);
    return { rows: [newUser], rowCount: 1 };
  }

  // Users: SELECT * FROM users WHERE email = $1
  if (normalized.includes('FROM users WHERE email =')) {
    const email = params[0];
    const user = inMemoryStore.users.find((u) => u.email.toLowerCase() === (email || '').toLowerCase());
    return { rows: user ? [user] : [], rowCount: user ? 1 : 0 };
  }

  // Users: SELECT * FROM users WHERE id = $1
  if (normalized.includes('FROM users WHERE id =')) {
    const id = params[0];
    const user = inMemoryStore.users.find((u) => u.id === id);
    return { rows: user ? [user] : [], rowCount: user ? 1 : 0 };
  }

  // Resources: INSERT INTO resources ... RETURNING *
  if (normalized.startsWith('INSERT INTO resources')) {
    const [user_id, title, description, resource_type, subject, status] = params;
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
    return { rows: [newResource], rowCount: 1 };
  }

  // Resource files: INSERT INTO resource_files
  if (normalized.startsWith('INSERT INTO resource_files')) {
    const [resource_id, original_name, storage_key, mime_type, file_size] = params;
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
    return { rows: [newFile], rowCount: 1 };
  }

  // Resource links: INSERT INTO resource_links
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
    return { rows: [newLink], rowCount: 1 };
  }

  // Notes: INSERT INTO notes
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
    return { rows: [newNote], rowCount: 1 };
  }

  // Resources: SELECT COUNT
  if (normalized.includes('COUNT(*) as total FROM resources') || normalized.includes('COUNT(DISTINCT r.id) as total FROM resources')) {
    const userId = params[0];
    const userRes = inMemoryStore.resources.filter((r) => r.user_id === userId && r.status === 'active');
    return { rows: [{ total: userRes.length }], rowCount: 1 };
  }

  // Dashboard Summary: Total resources
  if (normalized.includes('COUNT(*) as count FROM resources')) {
    const userId = params[0];
    const count = inMemoryStore.resources.filter((r) => r.user_id === userId && r.status === 'active').length;
    return { rows: [{ count }], rowCount: 1 };
  }

  // Dashboard Summary: Total documents
  if (normalized.includes('resource_files rf ON rf.resource_id = r.id')) {
    const userId = params[0];
    const fileResIds = new Set(inMemoryStore.resource_files.map((f) => f.resource_id));
    const count = inMemoryStore.resources.filter((r) => r.user_id === userId && r.status === 'active' && fileResIds.has(r.id)).length;
    return { rows: [{ count }], rowCount: 1 };
  }

  // Dashboard Summary: Total links
  if (normalized.includes('resource_links rl ON rl.resource_id = r.id')) {
    const userId = params[0];
    const linkResIds = new Set(inMemoryStore.resource_links.map((l) => l.resource_id));
    const count = inMemoryStore.resources.filter((r) => r.user_id === userId && r.status === 'active' && linkResIds.has(r.id)).length;
    return { rows: [{ count }], rowCount: 1 };
  }

  // Dashboard Summary: Total notes
  if (normalized.includes('COUNT(*) as count FROM notes')) {
    const userId = params[0];
    const count = inMemoryStore.notes.filter((n) => n.user_id === userId).length;
    return { rows: [{ count }], rowCount: 1 };
  }

  // Single Resource: SELECT ... FROM resources WHERE id = $1 AND user_id = $2
  if (normalized.includes('FROM resources WHERE id = $1 AND user_id = $2') || normalized.includes('FROM resources r') && normalized.includes('WHERE r.id = $1 AND r.user_id = $2')) {
    const [resId, userId] = params;
    const r = inMemoryStore.resources.find((item) => item.id === resId && item.user_id === userId);
    if (!r) return { rows: [], rowCount: 0 };

    const file = inMemoryStore.resource_files.find((f) => f.resource_id === r.id);
    const link = inMemoryStore.resource_links.find((l) => l.resource_id === r.id);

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

  // Resources List Query: SELECT ... FROM resources r ...
  if (normalized.includes('FROM resources r')) {
    const userId = params[0];
    let list = inMemoryStore.resources.filter((r) => r.user_id === userId && r.status === 'active');

    // Filter by type if present in params
    const typeParam = params.find((p) => ['document', 'video', 'website', 'image', 'audio', 'note', 'other'].includes(p));
    if (typeParam) {
      list = list.filter((r) => r.resource_type === typeParam);
    }

    // Filter by search query if present
    const searchParam = params.find((p) => typeof p === 'string' && p.startsWith('%') && p.endsWith('%'));
    if (searchParam) {
      const q = searchParam.slice(1, -1).toLowerCase();
      list = list.filter((r) => 
        r.title.toLowerCase().includes(q) || 
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.subject && r.subject.toLowerCase().includes(q))
      );
    }

    const rows = list.map((r) => {
      const file = inMemoryStore.resource_files.find((f) => f.resource_id === r.id);
      const link = inMemoryStore.resource_links.find((l) => l.resource_id === r.id);
      const noteCount = inMemoryStore.notes.filter((n) => n.resource_id === r.id).length;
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

    return { rows, rowCount: rows.length };
  }

  // Notes List Query: SELECT ... FROM notes n
  if (normalized.includes('FROM notes n') || normalized.includes('FROM notes WHERE')) {
    const userId = params[0];
    const resourceId = params.length > 1 && uuidPattern(params[1]) ? params[1] : null;

    let list = inMemoryStore.notes.filter((n) => n.user_id === userId);
    if (resourceId) {
      list = list.filter((n) => n.resource_id === resourceId);
    }

    const rows = list.map((n) => {
      const res = inMemoryStore.resources.find((r) => r.id === n.resource_id);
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
    return { rows, rowCount: rows.length };
  }

  // Resource files: SELECT * FROM resource_files WHERE resource_id = $1
  if (normalized.includes('FROM resource_files WHERE resource_id =')) {
    const resId = params[0];
    const files = inMemoryStore.resource_files.filter((f) => f.resource_id === resId);
    return { rows: files, rowCount: files.length };
  }

  // Single Note: SELECT ... FROM notes ... WHERE n.id = $1 AND n.user_id = $2
  if (normalized.includes('FROM notes') && normalized.includes('id = $1')) {
    const [noteId, userId] = params;
    const note = inMemoryStore.notes.find((n) => n.id === noteId && (!userId || n.user_id === userId));
    return { rows: note ? [note] : [], rowCount: note ? 1 : 0 };
  }

  // UPDATE resources
  if (normalized.startsWith('UPDATE resources SET last_accessed_at = NOW() WHERE id = $1')) {
    const [resId] = params;
    const r = inMemoryStore.resources.find((item) => item.id === resId);
    if (r) r.last_accessed_at = new Date();
    return { rows: r ? [{ last_accessed_at: r.last_accessed_at }] : [], rowCount: r ? 1 : 0 };
  }

  if (normalized.startsWith('UPDATE resources')) {
    const id = params[params.length - 1];
    const r = inMemoryStore.resources.find((item) => item.id === id);
    if (r) {
      if (params.length >= 4) {
        r.title = params[0] !== undefined ? params[0] : r.title;
        r.description = params[1] !== undefined ? params[1] : r.description;
        r.subject = params[2] !== undefined ? params[2] : r.subject;
        r.status = params[3] !== undefined ? params[3] : r.status;
      }
      r.updated_at = new Date();
    }
    return { rows: r ? [r] : [], rowCount: r ? 1 : 0 };
  }

  // UPDATE notes
  if (normalized.startsWith('UPDATE notes')) {
    const id = params[params.length - 1];
    const n = inMemoryStore.notes.find((item) => item.id === id);
    if (n) {
      n.title = params[0] !== undefined ? params[0] : n.title;
      n.content = params[1] !== undefined ? params[1] : n.content;
      n.updated_at = new Date();
    }
    return { rows: n ? [n] : [], rowCount: n ? 1 : 0 };
  }

  // DELETE FROM notes
  if (normalized.startsWith('DELETE FROM notes WHERE id = $1')) {
    const [id] = params;
    const idx = inMemoryStore.notes.findIndex((n) => n.id === id);
    if (idx !== -1) inMemoryStore.notes.splice(idx, 1);
    return { rows: [], rowCount: 1 };
  }

  // DELETE FROM resources
  if (normalized.startsWith('DELETE FROM resources WHERE id = $1')) {
    const [id] = params;
    const idx = inMemoryStore.resources.findIndex((r) => r.id === id);
    if (idx !== -1) inMemoryStore.resources.splice(idx, 1);
    inMemoryStore.resource_files = inMemoryStore.resource_files.filter((f) => f.resource_id !== id);
    inMemoryStore.resource_links = inMemoryStore.resource_links.filter((l) => l.resource_id !== id);
    inMemoryStore.notes = inMemoryStore.notes.filter((n) => n.resource_id !== id);
    return { rows: [], rowCount: 1 };
  }

  return { rows: [], rowCount: 0 };
}

function uuidPattern(str) {
  return typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

async function connect() {
  if (dbMode !== 'postgres' || !pool || !isConnected) {
    throw new Error(
      'PostgreSQL connection is unavailable. Cannot start a database transaction.'
    );
  }

  return await pool.connect();
}
module.exports = {
  pool,
  query,
  connect, // Added missing export
  initDatabase,
  checkDatabaseHealth,
  getDbMode: () => dbMode,
  inMemoryStore,
};
