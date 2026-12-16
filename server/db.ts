import pg from 'pg';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

let pgPool: pg.Pool | null = null;
let mysqlPool: mysql.Pool | null = null;
let dbBackend: 'mysql' | 'postgres' | 'local' = 'local';
const localFilePath = path.join(process.cwd(), 'db.json');
let localData: Record<string, Record<string, any>> = {};
let dbInitPromise: Promise<void> | null = null;

function loadLocalData() {
  try {
    if (fs.existsSync(localFilePath)) {
      const content = fs.readFileSync(localFilePath, 'utf8');
      localData = JSON.parse(content);
    } else {
      localData = {};
    }
  } catch (err) {
    console.error('Failed to read local db.json:', err);
    localData = {};
  }
}

function saveLocalData() {
  try {
    fs.writeFileSync(localFilePath, JSON.stringify(localData, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write local db.json:', err);
  }
}

function parseJsonData(raw: any): any {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}

export function getDbBackend(): 'mysql' | 'postgres' | 'local' {
  return dbBackend;
}

async function initMysql(mysqlUrl?: string) {
  const useSsl = process.env.MYSQL_SSL === 'true';

  if (mysqlUrl) {
    const normalizedUrl = mysqlUrl.replace(/^mysql2:\/\//i, 'mysql://');
    const urlObj = new URL(normalizedUrl);
    mysqlPool = mysql.createPool({
      host: urlObj.hostname,
      port: Number(urlObj.port || 3306),
      user: decodeURIComponent(urlObj.username),
      password: decodeURIComponent(urlObj.password),
      database: urlObj.pathname.replace(/^\//, ''),
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 8000,
      charset: 'utf8mb4',
    });
  } else {
    mysqlPool = mysql.createPool({
      host: (process.env.MYSQL_HOST || '').trim(),
      port: parseInt(String(process.env.MYSQL_PORT || '3306'), 10) || 3306,
      user: (process.env.MYSQL_USER || '').trim(),
      password: process.env.MYSQL_PASSWORD || '',
      database: (process.env.MYSQL_DATABASE || '').trim(),
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 8000,
      charset: 'utf8mb4',
    });
  }

  try {
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS documents (
        collection VARCHAR(64) NOT NULL,
        id VARCHAR(127) NOT NULL,
        data JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (collection, id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (ddlErr: any) {
    // Fallback for older cPanel MySQL 5.6 / older MariaDB versions without native JSON column type
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS documents (
        collection VARCHAR(64) NOT NULL,
        id VARCHAR(127) NOT NULL,
        data LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (collection, id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  dbBackend = 'mysql';
  console.log('Database initialized successfully with MySQL (cPanel / external host).');
}

export function initDB(): Promise<void> {
  if (dbInitPromise) return dbInitPromise;

  dbInitPromise = (async () => {
    const databaseUrl = (process.env.DATABASE_URL || '').trim();
    const mysqlHost = (process.env.MYSQL_HOST || '').trim();
    const sqlHost = (process.env.SQL_HOST || '').trim();

    const isMysqlUrl = /^mysql2?:\/\//i.test(databaseUrl);

    if (!mysqlHost && !isMysqlUrl && !databaseUrl && !sqlHost) {
      console.warn('No SQL database configured (MYSQL_HOST / DATABASE_URL unset). Using local db.json storage.');
      dbBackend = 'local';
      loadLocalData();
      return;
    }

    try {
      if (mysqlHost || isMysqlUrl) {
        await initMysql(isMysqlUrl ? databaseUrl : undefined);
        return;
      }

      if (databaseUrl) {
        const isLocalPg =
          databaseUrl.includes('localhost') ||
          databaseUrl.includes('127.0.0.1') ||
          databaseUrl.includes('sslmode=disable') ||
          databaseUrl.includes('/cloudsql/') ||
          databaseUrl.includes('.s.PGSQL');

        pgPool = new pg.Pool({
          connectionString: databaseUrl,
          ssl: isLocalPg ? false : { rejectUnauthorized: false },
          connectionTimeoutMillis: 5000,
        });

        pgPool.on('error', (err) => {
          console.error('Unexpected error on idle SQL pool client:', err.message);
        });

        await pgPool.query(`
          CREATE TABLE IF NOT EXISTS documents (
            collection VARCHAR(255) NOT NULL,
            id VARCHAR(255) NOT NULL,
            data JSONB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (collection, id)
          );
        `);
        dbBackend = 'postgres';
        console.log('Database initialized successfully with PostgreSQL (DATABASE_URL).');
        return;
      }

      pgPool = new pg.Pool({
        host: sqlHost,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        connectionTimeoutMillis: 3000,
      });

      pgPool.on('error', (err) => {
        console.error('Unexpected error on idle SQL pool client:', err.message);
      });

      const adminUser = process.env.SQL_ADMIN_USER || process.env.SQL_USER;
      const adminPassword = process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD;

      const adminPool = new pg.Pool({
        host: sqlHost,
        user: adminUser,
        password: adminPassword,
        database: process.env.SQL_DB_NAME,
        connectionTimeoutMillis: 3000,
      });

      adminPool.on('error', (err) => {
        console.warn('Admin SQL pool error:', err.message);
      });

      try {
        await adminPool.query(`
          CREATE TABLE IF NOT EXISTS documents (
            collection VARCHAR(255) NOT NULL,
            id VARCHAR(255) NOT NULL,
            data JSONB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (collection, id)
          );
        `);
      } finally {
        await adminPool.end();
      }

      dbBackend = 'postgres';
      console.log('Database initialized successfully with PostgreSQL.');
    } catch (error: any) {
      console.error('Failed to initialize external SQL database. Falling back to local db.json:', error?.message || error);
      if (mysqlPool) {
        mysqlPool.end().catch(() => {});
        mysqlPool = null;
      }
      if (pgPool) {
        pgPool.end().catch(() => {});
        pgPool = null;
      }
      dbBackend = 'local';
      loadLocalData();
    }
  })();

  return dbInitPromise;
}

export async function getDoc(collection: string, id: string) {
  if (dbInitPromise) await dbInitPromise;
  if (dbBackend === 'local') {
    loadLocalData();
    return localData[collection]?.[id] || null;
  }
  if (dbBackend === 'mysql' && mysqlPool) {
    try {
      const [rows] = await mysqlPool.execute<mysql.RowDataPacket[]>(
        'SELECT data FROM documents WHERE collection = ? AND id = ? LIMIT 1',
        [collection, id]
      );
      return rows.length > 0 ? parseJsonData(rows[0].data) : null;
    } catch (err: any) {
      console.error(`MySQL getDoc failed for ${collection}/${id}:`, err?.message || err);
      return null;
    }
  }
  if (!pgPool) return null;
  try {
    const res = await pgPool.query('SELECT data FROM documents WHERE collection = $1 AND id = $2', [collection, id]);
    return res.rows[0]?.data || null;
  } catch (err: any) {
    console.error(`getDoc failed for ${collection}/${id}:`, err?.message || err);
    return null;
  }
}

export async function setDoc(collection: string, id: string, data: any, options?: any) {
  if (dbInitPromise) await dbInitPromise;
  if (dbBackend === 'local') {
    loadLocalData();
    if (!localData[collection]) {
      localData[collection] = {};
    }
    if (options && options.merge) {
      const existing = localData[collection][id] || {};
      localData[collection][id] = { ...existing, ...data };
    } else {
      localData[collection][id] = data;
    }
    saveLocalData();
    return;
  }
  if (dbBackend === 'mysql' && mysqlPool) {
    try {
      let mergedData = data;
      if (options && options.merge) {
        const existing = await getDoc(collection, id);
        if (existing && typeof existing === 'object') {
          mergedData = { ...existing, ...data };
        }
      }
      await mysqlPool.execute(
        `INSERT INTO documents (collection, id, data)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP`,
        [collection, id, JSON.stringify(mergedData)]
      );
    } catch (err: any) {
      console.error(`MySQL setDoc failed for ${collection}/${id}:`, err?.message || err);
    }
    return;
  }
  if (!pgPool) return;
  try {
    let mergedData = data;
    if (options && options.merge) {
      const res = await pgPool.query('SELECT data FROM documents WHERE collection = $1 AND id = $2', [collection, id]);
      if (res.rows.length > 0) {
        mergedData = { ...res.rows[0].data, ...data };
      }
    }
    await pgPool.query(`
      INSERT INTO documents (collection, id, data, updated_at) 
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP) 
      ON CONFLICT (collection, id) 
      DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP
    `, [collection, id, JSON.stringify(mergedData)]);
  } catch (err: any) {
    console.error(`setDoc failed for ${collection}/${id}:`, err?.message || err);
  }
}

function applyDocUpdates(existingData: Record<string, any>, updates: Record<string, any>) {
  const updatedData = { ...existingData };
  Object.keys(updates).forEach((key) => {
    const value = updates[key];
    if (value && typeof value === 'object' && value.type === 'increment') {
      updatedData[key] = (updatedData[key] || 0) + value.n;
    } else if (value && typeof value === 'object' && value.type === 'arrayUnion') {
      updatedData[key] = [...(updatedData[key] || []), value.item];
    } else {
      updatedData[key] = value;
    }
  });
  return updatedData;
}

export async function updateDoc(collection: string, id: string, data: any) {
  if (dbInitPromise) await dbInitPromise;
  if (dbBackend === 'local') {
    loadLocalData();
    if (!localData[collection] || !localData[collection][id]) return;
    localData[collection][id] = applyDocUpdates(localData[collection][id], data);
    saveLocalData();
    return;
  }
  if (dbBackend === 'mysql' && mysqlPool) {
    try {
      const existingData = await getDoc(collection, id);
      if (!existingData) return;
      const updatedData = applyDocUpdates(existingData, data);
      await mysqlPool.execute(
        'UPDATE documents SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE collection = ? AND id = ?',
        [JSON.stringify(updatedData), collection, id]
      );
    } catch (err: any) {
      console.error(`MySQL updateDoc failed for ${collection}/${id}:`, err?.message || err);
    }
    return;
  }
  if (!pgPool) return;
  try {
    const res = await pgPool.query('SELECT data FROM documents WHERE collection = $1 AND id = $2', [collection, id]);
    if (res.rows.length === 0) return;

    const updatedData = applyDocUpdates(res.rows[0].data, data);
    await pgPool.query(`
      UPDATE documents 
      SET data = $1, updated_at = CURRENT_TIMESTAMP
      WHERE collection = $2 AND id = $3
    `, [JSON.stringify(updatedData), collection, id]);
  } catch (err: any) {
    console.error(`updateDoc failed for ${collection}/${id}:`, err?.message || err);
  }
}

export async function deleteDoc(collection: string, id: string) {
  if (dbInitPromise) await dbInitPromise;
  if (dbBackend === 'local') {
    loadLocalData();
    if (localData[collection] && localData[collection][id]) {
      delete localData[collection][id];
      saveLocalData();
    }
    return;
  }
  if (dbBackend === 'mysql' && mysqlPool) {
    try {
      await mysqlPool.execute('DELETE FROM documents WHERE collection = ? AND id = ?', [collection, id]);
    } catch (err: any) {
      console.error(`MySQL deleteDoc failed for ${collection}/${id}:`, err?.message || err);
    }
    return;
  }
  if (!pgPool) return;
  try {
    await pgPool.query('DELETE FROM documents WHERE collection = $1 AND id = $2', [collection, id]);
  } catch (err: any) {
    console.error(`deleteDoc failed for ${collection}/${id}:`, err?.message || err);
  }
}

export async function getDocs(collection: string) {
  if (dbInitPromise) await dbInitPromise;
  if (dbBackend === 'local') {
    loadLocalData();
    const colData = localData[collection] || {};
    return Object.keys(colData).map(id => ({ id, ...colData[id] }));
  }
  if (dbBackend === 'mysql' && mysqlPool) {
    try {
      const [rows] = await mysqlPool.execute<mysql.RowDataPacket[]>(
        'SELECT id, data FROM documents WHERE collection = ?',
        [collection]
      );
      return rows.map((row) => ({ id: row.id, ...parseJsonData(row.data) }));
    } catch (err: any) {
      console.error(`MySQL getDocs failed for ${collection}:`, err?.message || err);
      return [];
    }
  }
  if (!pgPool) return [];
  try {
    const res = await pgPool.query('SELECT id, data FROM documents WHERE collection = $1', [collection]);
    return res.rows.map(row => ({ id: row.id, ...row.data }));
  } catch (err: any) {
    console.error(`getDocs failed for ${collection}:`, err?.message || err);
    return [];
  }
}
