import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { mockPool } from './mockDb.js'

dotenv.config()
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') })

let pool

async function tryCreateMySqlPool(config, label) {
  const candidate = mysql.createPool({
    host: config.host,
    port: Number(config.port || 3306),
    user: config.user || 'root',
    password: config.password ?? '',
    database: config.database || 'event_lighting',
    ssl:
      config.host &&
      (config.host.includes('aivencloud.com') || config.host.includes('tidbcloud.com'))
        ? { rejectUnauthorized: true }
        : undefined,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 2500),
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  })

  candidate.on('error', (err) => {
    console.warn(`MySQL pool error (${label}):`, err.message)
  })

  try {
    const connection = await candidate.getConnection()
    await connection.query('SELECT 1')
    connection.release()
    console.log(`Connected to MySQL database (${label}: ${config.host}:${config.port || 3306}/${config.database || 'event_lighting'})`)
    return candidate
  } catch (err) {
    try {
      await candidate.end()
    } catch (_) {}
    throw err
  }
}

async function createDatabasePool() {
  const primaryHost = process.env.DB_HOST || '127.0.0.1'
  const primaryPort = Number(process.env.DB_PORT || 3306)
  const primaryUser = process.env.DB_USER || 'root'
  const primaryPassword = process.env.DB_PASSWORD || ''
  const primaryDb = process.env.DB_NAME || 'event_lighting'

  try {
    return await tryCreateMySqlPool(
      {
        host: primaryHost,
        port: primaryPort,
        user: primaryUser,
        password: primaryPassword,
        database: primaryDb,
      },
      'primary'
    )
  } catch (primaryErr) {
    // Jika primary host bukan localhost (mis. TiDB Cloud saat offline), coba MySQL lokal (Laragon 127.0.0.1:3306)
    const isRemote = primaryHost !== '127.0.0.1' && primaryHost !== 'localhost'
    if (isRemote) {
      try {
        return await tryCreateMySqlPool(
          {
            host: '127.0.0.1',
            port: 3306,
            user: 'root',
            password: '',
            database: 'event_lighting',
          },
          'local-laragon'
        )
      } catch (_localErr) {
        // Lanjut ke fallback mockPool di bawah
      }
    }

    if (process.env.NODE_ENV === 'production') {
      throw primaryErr
    }
    console.warn('MySQL unavailable, using transactional in-memory database (mockPool):', primaryErr.message)
    return mockPool
  }
}

try {
  pool = await createDatabasePool()
} catch (err) {
  if (process.env.NODE_ENV === 'production') {
    throw err
  }
  console.warn('Failed to initialize database pool, using mock database:', err.message)
  pool = mockPool
}

export { pool }
