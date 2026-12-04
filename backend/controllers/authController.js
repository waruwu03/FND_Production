import bcrypt from 'bcryptjs'
import fs from 'fs'
import path from 'path'
import { pool } from '../config/db.js'
import {
  ACCESS_TOKEN_MAX_AGE_SECONDS,
  REFRESH_TOKEN_MAX_AGE_SECONDS,
  findActiveRefreshToken,
  hashToken,
  issueTokenPair,
  publicUser,
  revokeRefreshToken,
  revokeUserRefreshTokens,
  verifyRefreshToken,
} from '../utils/authTokens.js'
import { toPublicUploadUrl, s3 } from '../middlewares/upload.js'
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

const uploadRoot = path.resolve('uploads')

function readCookie(req, name) {
  const cookieHeader = req.headers.cookie
  if (!cookieHeader) return null

  return cookieHeader
    .split(';')
    .map((entry) => entry.trim())
    .reduce((value, entry) => {
      const [key, ...rest] = entry.split('=')
      return key === name ? decodeURIComponent(rest.join('=')) : value
    }, null)
}

function removeLocalUpload(publicUrl) {
  if (!publicUrl) return
  if (publicUrl.startsWith('/uploads/')) {
    const relativePath = publicUrl.replace('/uploads/', '')
    const targetPath = path.resolve(uploadRoot, relativePath)
    if (!targetPath.startsWith(uploadRoot)) return
    fs.promises.unlink(targetPath).catch(() => {})
  } else if (publicUrl.startsWith(process.env.R2_PUBLIC_URL)) {
    const key = publicUrl.replace(`${process.env.R2_PUBLIC_URL}/`, '')
    s3.send(new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key
    })).catch(() => {})
  }
}

async function findUserById(userId) {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, phone, avatar_url, push_notif, email_notif, dark_mode FROM users WHERE id = ? LIMIT 1',
    [userId],
  )
  return rows[0] || null
}

function tokenResponse(user, tokens) {
  return {
    token: tokens.accessToken,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: ACCESS_TOKEN_MAX_AGE_SECONDS,
    refreshExpiresIn: REFRESH_TOKEN_MAX_AGE_SECONDS,
    user: publicUser(user),
  }
}

export async function login(req, res) {
  const { email, password } = req.body

  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, password, role, phone, avatar_url, push_notif, email_notif, dark_mode FROM users WHERE email = ? LIMIT 1',
      [email],
    )
    const user = rows[0]
    if (!user || !user.password) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' })
    }

    const matched = await bcrypt.compare(password, user.password)
    if (!matched) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' })
    }

    const tokens = await issueTokenPair(user, req)
    res.json({ success: true, data: tokenResponse(user, tokens) })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Login failed due to server error' })
  }
}

// Cache hasil rotasi refresh token selama masa tenggang singkat.
// Tujuannya: jika beberapa request paralel membawa refresh token yang sama
// (mis. beberapa fetch bersamaan saat access token kedaluwarsa), semuanya
// menerima pasangan token baru yang sama, bukan 401 karena token sudah dicabut.
const REFRESH_ROTATION_GRACE_MS = 30 * 1000
const refreshRotationCache = new Map()

function pruneRefreshRotationCache(now) {
  for (const [key, entry] of refreshRotationCache) {
    if (entry.expiresAt <= now) refreshRotationCache.delete(key)
  }
}

export async function refresh(req, res) {
  const refreshToken = req.body?.refreshToken || readCookie(req, 'refresh_token')
  if (!refreshToken) {
    return res.status(401).json({ success: false, error: 'Refresh token is required' })
  }

  try {
    verifyRefreshToken(refreshToken)
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Refresh token is invalid or expired' })
  }

  const now = Date.now()
  pruneRefreshRotationCache(now)

  const cacheKey = hashToken(refreshToken)
  let entry = refreshRotationCache.get(cacheKey)

  if (!entry) {
    const promise = (async () => {
      const activeSession = await findActiveRefreshToken(refreshToken)
      if (!activeSession) return null

      const user = publicUser(activeSession)
      await revokeRefreshToken(refreshToken)
      const tokens = await issueTokenPair(user, req)
      return tokenResponse(user, tokens)
    })()

    entry = { promise, expiresAt: now + REFRESH_ROTATION_GRACE_MS }
    refreshRotationCache.set(cacheKey, entry)

    // Jangan cache kegagalan agar percobaan berikutnya dievaluasi ulang
    promise
      .then((result) => {
        if (!result) refreshRotationCache.delete(cacheKey)
      })
      .catch(() => refreshRotationCache.delete(cacheKey))
  }

  try {
    const data = await entry.promise
    if (!data) {
      return res.status(401).json({ success: false, error: 'Refresh token is invalid or expired' })
    }
    res.json({ success: true, data })
  } catch (error) {
    console.error('Refresh token rotation failed:', error)
    return res.status(500).json({ success: false, error: 'Failed to refresh session' })
  }
}

export async function logout(req, res) {
  const refreshToken = req.body?.refreshToken || readCookie(req, 'refresh_token')

  try {
    if (refreshToken) {
      await revokeRefreshToken(refreshToken)
    }
    res.json({ success: true, message: 'Logged out' })
  } catch (error) {
    res.json({ success: true, message: 'Logged out' })
  }
}

export async function logoutAll(req, res) {
  try {
    await revokeUserRefreshTokens(req.user.id)
    res.json({ success: true, message: 'All sessions revoked' })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to revoke sessions' })
  }
}

export async function signup(req, res) {
  const { name, email, password, role, phone } = req.body

  if (role === 'crew' || role === 'admin') {
    return res.status(400).json({ success: false, error: 'Registrasi akun crew/admin hanya dapat ditambahkan oleh admin' })
  }

  const hashed = await bcrypt.hash(password, 12)
  const connection = await pool.getConnection()
  
  try {
    await connection.beginTransaction()
    
    const [result] = await connection.query(
      'INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hashed, 'client', phone || null],
    )
    
    await connection.commit()
    res.status(201).json({ success: true, data: { userId: result.insertId, email } })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'Email already exists' })
    }
    res.status(500).json({ success: false, error: 'Registration failed' })
  } finally {
    connection.release()
  }
}

export async function profile(req, res) {
  try {
    const user = await findUserById(req.user.id)
    if (!user) return res.status(404).json({ success: false, error: 'User not found' })
    res.json({ success: true, data: publicUser(user) })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch profile' })
  }
}

export async function updateProfile(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : undefined
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : undefined

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()

    const [userRows] = await connection.query('SELECT role FROM users WHERE id = ?', [req.user.id])
    const userRole = userRows[0]?.role

    await connection.query(
      'UPDATE users SET name = COALESCE(NULLIF(?, \'\'), name), phone = ? WHERE id = ?',
      [name ?? '', phone ?? null, req.user.id],
    )
    
    // Update crew table if user is a crew
    if (userRole === 'crew' && (name !== undefined || phone !== undefined)) {
      const crewUpdates = []
      const crewParams = []
      if (name !== undefined) {
        crewUpdates.push('name = ?')
        crewParams.push(name)
      }
      if (phone !== undefined) {
        crewUpdates.push('phone = ?')
        crewParams.push(phone || null)
      }
      
      if (crewUpdates.length > 0) {
        crewParams.push(req.user.id)
        await connection.query(`UPDATE crew SET ${crewUpdates.join(', ')} WHERE user_id = ?`, crewParams)
      }
    }

    await connection.commit()
    const user = await findUserById(req.user.id)
    res.json({ success: true, data: publicUser(user) })
  } catch (error) {
    await connection.rollback()
    console.error('updateProfile error:', error)
    res.status(500).json({ success: false, error: 'Failed to update profile' })
  } finally {
    connection.release()
  }
}

export async function updatePreferences(req, res) {
  const { push_notif, email_notif, dark_mode } = req.body

  const connection = await pool.getConnection()
  try {
    const updates = []
    const params = []

    if (push_notif !== undefined) {
      updates.push('push_notif = ?')
      params.push(Boolean(push_notif))
    }
    if (email_notif !== undefined) {
      updates.push('email_notif = ?')
      params.push(Boolean(email_notif))
    }
    if (dark_mode !== undefined) {
      updates.push('dark_mode = ?')
      params.push(Boolean(dark_mode))
    }

    if (updates.length > 0) {
      params.push(req.user.id)
      await connection.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const user = await findUserById(req.user.id)
    res.json({ success: true, data: publicUser(user), message: 'Preferences updated successfully' })
  } catch (error) {
    console.error('updatePreferences error:', error)
    res.status(500).json({ success: false, error: 'Failed to update preferences' })
  } finally {
    connection.release()
  }
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    return res.status(400).json({ success: false, error: 'Password baru minimal 8 karakter' })
  }

  try {
    const [rows] = await pool.query('SELECT id, password FROM users WHERE id = ? LIMIT 1', [req.user.id])
    const user = rows[0]
    if (!user) return res.status(404).json({ success: false, error: 'User not found' })

    const matched = await bcrypt.compare(currentPassword, user.password)
    if (!matched) {
      return res.status(400).json({ success: false, error: 'Password saat ini tidak sesuai' })
    }

    const hashed = await bcrypt.hash(newPassword, 12)
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id])
    await revokeUserRefreshTokens(req.user.id)

    res.json({ success: true, message: 'Password berhasil diganti. Silakan login ulang.' })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to change password' })
  }
}

export async function uploadAvatar(req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No file uploaded' })
  }

  try {
    const [currentRows] = await pool.query('SELECT avatar_url FROM users WHERE id = ? LIMIT 1', [req.user.id])
    const oldAvatarUrl = currentRows[0]?.avatar_url
    const avatarUrl = toPublicUploadUrl(req.file)

    await pool.query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id])
    removeLocalUpload(oldAvatarUrl)

    const user = await findUserById(req.user.id)
    res.json({ success: true, data: publicUser(user), message: 'Avatar berhasil diperbarui' })
  } catch (error) {
    removeLocalUpload(toPublicUploadUrl(req.file))
    res.status(500).json({ success: false, error: 'Failed to upload avatar' })
  }
}

export async function uploadAvatarBase64(req, res) {
  const { image, mimeType } = req.body
  if (!image) {
    return res.status(400).json({ success: false, error: 'No image data provided' })
  }

  try {
    // Deteksi mime type dari header base64 terlebih dahulu
    const headerMatch = image.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/)
    const detectedMime = headerMatch ? headerMatch[1].toLowerCase() : null
    const rawMime = detectedMime || (mimeType ? mimeType.toLowerCase() : 'image/jpeg')

    // Normalisasi: heic/heif dari iPhone → simpan sebagai jpg
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
    if (!allowedTypes.includes(rawMime)) {
      return res.status(400).json({ success: false, error: 'Format file tidak didukung. Gunakan JPG, PNG, atau WebP.' })
    }

    const finalMime = (rawMime === 'image/heic' || rawMime === 'image/heif') ? 'image/jpeg' : rawMime

    const base64Data = image.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
    const buffer = Buffer.from(base64Data, 'base64')
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: 'Ukuran file maksimal 5MB' })
    }

    const extMap = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
    const ext = extMap[finalMime] || 'jpg'
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
    const filename = `avatars/avatar-u${req.user.id}-${uniqueSuffix}.${ext}`
    
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: filename,
      Body: buffer,
      ContentType: finalMime
    })
    
    await s3.send(command)

    const [currentRows] = await pool.query('SELECT avatar_url FROM users WHERE id = ? LIMIT 1', [req.user.id])
    const oldAvatarUrl = currentRows[0]?.avatar_url
    
    const baseUrl = process.env.R2_PUBLIC_URL || 'https://pub-055e43670ea7462fb9dfe8e3cb7f222a.r2.dev'
    const avatarUrl = `${baseUrl}/${filename}`

    await pool.query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id])
    removeLocalUpload(oldAvatarUrl)

    const user = await findUserById(req.user.id)
    res.json({ success: true, data: publicUser(user), message: 'Avatar berhasil diperbarui' })
  } catch (error) {
    console.error('uploadAvatarBase64 error:', error)
    res.status(500).json({ success: false, error: 'Failed to upload avatar' })
  }
}

export async function deleteAvatar(req, res) {
  try {
    const [currentRows] = await pool.query('SELECT avatar_url FROM users WHERE id = ? LIMIT 1', [req.user.id])
    await pool.query('UPDATE users SET avatar_url = NULL WHERE id = ?', [req.user.id])
    removeLocalUpload(currentRows[0]?.avatar_url)

    const user = await findUserById(req.user.id)
    res.json({ success: true, data: publicUser(user), message: 'Avatar berhasil dihapus' })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete avatar' })
  }
}

export async function getUsers(req, res) {
  const { role, search = '' } = req.query
  let query = 'SELECT id, name AS full_name, name, email, role, phone, avatar_url FROM users'
  const params = []
  const conditions = []
  
  if (role) {
    conditions.push('role = ?')
    params.push(role)
  }

  if (search) {
    conditions.push('(name LIKE ? OR email LIKE ?)')
    params.push(`%${search}%`, `%${search}%`)
  }

  if (conditions.length) {
    query += ` WHERE ${conditions.join(' AND ')}`
  }
  
  query += ' ORDER BY name ASC LIMIT 200'
  
  try {
    const [rows] = await pool.query(query, params)
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch users' })
  }
}

export async function createUser(req, res) {
  const { name, email, password, role, phone } = req.body
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()

    const hashed = await bcrypt.hash(password, 12)
    const [result] = await connection.query(
      'INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashed, role, phone || null],
    )

    if (role === 'crew') {
      await connection.query(
        'INSERT INTO crew (user_id, name, role, phone) VALUES (?, ?, ?, ?)',
        [result.insertId, name, 'Technician', phone || null]
      )
    }

    await connection.commit()
    const user = await findUserById(result.insertId)
    res.status(201).json({ success: true, data: publicUser(user), message: 'User berhasil dibuat' })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'Email already exists' })
    }
    res.status(500).json({ success: false, error: 'Failed to create user' })
  } finally {
    connection.release()
  }
}

export async function updateUser(req, res) {
  const userId = Number(req.params.id)
  const { name, email, password, role, phone } = req.body
  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()

    const [existingRows] = await connection.query('SELECT role, name, phone FROM users WHERE id = ?', [userId])
    const existing = existingRows[0]
    if (!existing) {
      await connection.rollback()
      return res.status(404).json({ success: false, error: 'User not found' })
    }

    const updates = []
    const params = []

    if (name !== undefined) {
      updates.push('name = ?')
      params.push(name)
    }
    if (email !== undefined) {
      updates.push('email = ?')
      params.push(email)
    }
    if (role !== undefined) {
      updates.push('role = ?')
      params.push(role)
    }
    if (phone !== undefined) {
      updates.push('phone = ?')
      params.push(phone || null)
    }
    if (password) {
      updates.push('password = ?')
      params.push(await bcrypt.hash(password, 12))
    }

    // Jika role berubah dari 'crew' ke yang lain
    if (role !== undefined && existing.role === 'crew' && role !== 'crew') {
      const [crewRows] = await connection.query('SELECT id FROM crew WHERE user_id = ?', [userId])
      if (crewRows.length > 0) {
        const crewId = crewRows[0].id
        const [activeAssignments] = await connection.query(
          `SELECT ec.id FROM event_crew ec
           JOIN events e ON ec.event_id = e.id
           WHERE ec.crew_id = ? AND e.status NOT IN ('selesai', 'cancel')`,
          [crewId]
        )
        if (activeAssignments.length > 0) {
          await connection.rollback()
          return res.status(400).json({
            success: false,
            error: `Tidak dapat mengubah role. User ini terdaftar sebagai crew dan masih ditugaskan di ${activeAssignments.length} event aktif.`
          })
        }
        await connection.query('DELETE FROM crew WHERE id = ?', [crewId])
      }
    }

    if (updates.length) {
      params.push(userId)
      await connection.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    // Jika role berubah dari non-crew ke 'crew'
    if (role !== undefined && existing.role !== 'crew' && role === 'crew') {
      const [crewRows] = await connection.query('SELECT id FROM crew WHERE user_id = ?', [userId])
      if (crewRows.length === 0) {
        await connection.query(
          'INSERT INTO crew (user_id, name, role, phone) VALUES (?, ?, ?, ?)',
          [userId, name !== undefined ? name : existing.name, 'Technician', phone !== undefined ? phone : existing.phone]
        )
      }
    }

    // Jika user saat ini adalah crew (atau diupdate menjadi crew) dan ada perubahan nama/phone
    const isNowCrew = role !== undefined ? role === 'crew' : existing.role === 'crew'
    if (isNowCrew && (name !== undefined || phone !== undefined)) {
      const [crewRows] = await connection.query('SELECT id FROM crew WHERE user_id = ?', [userId])
      if (crewRows.length > 0) {
        const crewUpdates = []
        const crewParams = []
        if (name !== undefined) {
          crewUpdates.push('name = ?')
          crewParams.push(name)
        }
        if (phone !== undefined) {
          crewUpdates.push('phone = ?')
          crewParams.push(phone || null)
        }
        if (crewUpdates.length > 0) {
          crewParams.push(userId)
          await connection.query(`UPDATE crew SET ${crewUpdates.join(', ')} WHERE user_id = ?`, crewParams)
        }
      }
    }

    await connection.commit()

    if (password || role !== undefined) {
      await revokeUserRefreshTokens(userId)
    }

    const user = await findUserById(userId)
    res.json({ success: true, data: publicUser(user), message: 'User berhasil diperbarui' })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'Email already exists' })
    }
    res.status(500).json({ success: false, error: 'Failed to update user' })
  } finally {
    connection.release()
  }
}

export async function deleteUser(req, res) {
  const userId = Number(req.params.id)
  if (userId === req.user.id) {
    return res.status(400).json({ success: false, error: 'Tidak dapat menghapus akun sendiri' })
  }

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()

    const [userRows] = await connection.query('SELECT role, avatar_url FROM users WHERE id = ?', [userId])
    const user = userRows[0]
    if (!user) {
      await connection.rollback()
      return res.status(404).json({ success: false, error: 'User not found' })
    }

    // Jika user adalah crew, cek tugas aktif di event_crew
    const [crewRows] = await connection.query('SELECT id FROM crew WHERE user_id = ?', [userId])
    if (crewRows.length > 0) {
      const crewId = crewRows[0].id
      const [activeAssignments] = await connection.query(
        `SELECT ec.id FROM event_crew ec
         JOIN events e ON ec.event_id = e.id
         WHERE ec.crew_id = ? AND e.status NOT IN ('selesai', 'cancel')`,
        [crewId]
      )
      if (activeAssignments.length > 0) {
        await connection.rollback()
        return res.status(400).json({
          success: false,
          error: `User ini adalah crew yang masih ditugaskan di ${activeAssignments.length} event aktif. Selesaikan atau batalkan event terlebih dahulu.`
        })
      }
      await connection.query('DELETE FROM crew WHERE id = ?', [crewId])
    }

    await revokeUserRefreshTokens(userId)
    removeLocalUpload(user.avatar_url)
    await connection.query('DELETE FROM users WHERE id = ?', [userId])

    await connection.commit()
    res.json({ success: true, message: 'User berhasil dihapus' })
  } catch (error) {
    await connection.rollback()
    console.error('deleteUser error:', error)
    res.status(500).json({ success: false, error: 'Failed to delete user' })
  } finally {
    connection.release()
  }
}

export async function deleteSelf(req, res) {
  const userId = req.user.id;
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()

    const [userRows] = await connection.query('SELECT role, avatar_url FROM users WHERE id = ?', [userId])
    const user = userRows[0]
    if (!user) {
      await connection.rollback()
      return res.status(404).json({ success: false, error: 'User not found' })
    }

    if (user.role === 'crew') {
      const [crewRows] = await connection.query('SELECT id FROM crew WHERE user_id = ?', [userId])
      if (crewRows.length > 0) {
        const crewId = crewRows[0].id
        const [activeAssignments] = await connection.query(
          `SELECT ec.id FROM event_crew ec
           JOIN events e ON ec.event_id = e.id
           WHERE ec.crew_id = ? AND e.status NOT IN ('selesai', 'cancel')`,
          [crewId]
        )
        if (activeAssignments.length > 0) {
          await connection.rollback()
          return res.status(400).json({
            success: false,
            error: `Gagal menghapus akun. Anda masih ditugaskan di ${activeAssignments.length} event aktif.`
          })
        }
        await connection.query('DELETE FROM crew WHERE id = ?', [crewId])
      }
    }

    await revokeUserRefreshTokens(userId)
    removeLocalUpload(user.avatar_url)
    await connection.query('DELETE FROM users WHERE id = ?', [userId])

    await connection.commit()
    res.json({ success: true, message: 'Akun berhasil dihapus' })
  } catch (error) {
    await connection.rollback()
    console.error('deleteSelf error:', error)
    res.status(500).json({ success: false, error: 'Gagal menghapus akun' })
  } finally {
    connection.release()
  }
}
