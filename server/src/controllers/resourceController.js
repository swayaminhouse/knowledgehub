const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const { storageService } = require('../services/storageService');
const { detectResourceType } = require('../middleware/uploadMiddleware');
const {
  createResourceSchema,
  createLinkSchema,
  updateResourceSchema,
} = require('../validators/resourceValidator');

// Helper to determine link provider and resource type
function analyzeUrl(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      return { provider: 'YouTube', resourceType: 'video' };
    }
    if (host.includes('vimeo.com')) {
      return { provider: 'Vimeo', resourceType: 'video' };
    }
    if (host.includes('coursera.org') || host.includes('udemy.com') || host.includes('edx.org')) {
      return { provider: host.split('.')[0].toUpperCase(), resourceType: 'website' };
    }
    if (host.includes('github.com')) {
      return { provider: 'GitHub', resourceType: 'website' };
    }
    if (host.includes('medium.com') || host.includes('dev.to')) {
      return { provider: 'Blog', resourceType: 'website' };
    }

    const cleanHost = host.replace(/^www\./, '');
    return {
      provider: cleanHost.charAt(0).toUpperCase() + cleanHost.slice(1),
      resourceType: 'website',
    };
  } catch {
    return { provider: 'External', resourceType: 'website' };
  }
}

// GET /api/v1/resources
// All authenticated users can view resources from every user.
async function listResources(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || '12', 10)));
    const offset = (page - 1) * limit;

    const { search, type, sort = 'newest', status = 'active' } = req.query;

    // Shared library: no user_id restriction.
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (status) {
      conditions.push(`r.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (type && type !== 'all') {
      conditions.push(`r.resource_type = $${paramIndex}`);
      params.push(type);
      paramIndex++;
    }

    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      conditions.push(`(r.title ILIKE $${paramIndex} OR r.description ILIKE $${paramIndex} OR r.subject ILIKE $${paramIndex})`);
      params.push(searchTerm);
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    let orderClause = 'r.created_at DESC';
    if (sort === 'oldest') {
      orderClause = 'r.created_at ASC';
    } else if (sort === 'title') {
      orderClause = 'r.title ASC';
    } else if (sort === 'accessed') {
      orderClause = 'r.last_accessed_at DESC NULLS LAST, r.created_at DESC';
    }

    const countSql = `SELECT COUNT(*) as total FROM resources r WHERE ${whereClause}`;

    // Fetch data with files, links and note count
    const querySql = `
      SELECT
        r.id,
        r.user_id,
        r.title,
        r.description,
        r.resource_type,
        r.subject,
        r.status,
        r.created_at,
        r.updated_at,
        r.last_accessed_at,
        rf.id as file_id,
        rf.original_name as file_name,
        rf.storage_key,
        rf.mime_type,
        rf.file_size,
        rl.id as link_id,
        rl.url as link_url,
        rl.provider as link_provider,
        (SELECT COUNT(*) FROM notes n WHERE n.resource_id = r.id) as notes_count
      FROM resources r
      LEFT JOIN resource_files rf ON rf.resource_id = r.id
      LEFT JOIN resource_links rl ON rl.resource_id = r.id
      WHERE ${whereClause}
      ORDER BY ${orderClause}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataParams = [...params, limit, offset];
    const [countResult, dataResult] = await Promise.all([
      db.query(countSql, params),
      db.query(querySql, dataParams),
    ]);
    const total = parseInt(countResult.rows[0]?.total || '0', 10);

    const formattedResources = dataResult.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      description: row.description,
      resourceType: row.resource_type,
      subject: row.subject,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastAccessedAt: row.last_accessed_at,
      notesCount: parseInt(row.notes_count || '0', 10),
      file: row.file_id
        ? {
          id: row.file_id,
          originalName: row.file_name,
          mimeType: row.mime_type,
          fileSize: row.file_size,
        }
        : null,
      link: row.link_id
        ? {
          id: row.link_id,
          url: row.link_url,
          provider: row.link_provider,
        }
        : null,
    }));

    return res.status(200).json({
      success: true,
      data: {
        resources: formattedResources,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/resources/:id
// All authenticated users can view any resource.
async function getResourceById(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const resourceRes = await db.query(
      `SELECT
        r.id,
        r.user_id,
        r.title,
        r.description,
        r.resource_type,
        r.subject,
        r.status,
        r.created_at,
        r.updated_at,
        r.last_accessed_at,
        rf.id as file_id,
        rf.original_name as file_name,
        rf.storage_key,
        rf.mime_type,
        rf.file_size,
        rl.id as link_id,
        rl.url as link_url,
        rl.provider as link_provider
      FROM resources r
      LEFT JOIN resource_files rf ON rf.resource_id = r.id
      LEFT JOIN resource_links rl ON rl.resource_id = r.id
      WHERE r.id = $1`,
      [id]
    );

    if (resourceRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      });
    }

    const row = resourceRes.rows[0];

    // Notes remain private to the logged-in user.
    const notesRes = await db.query(
      `SELECT id, title, content, created_at, updated_at
       FROM notes
       WHERE resource_id = $1 AND user_id = $2
       ORDER BY created_at DESC`,
      [id, userId]
    );

    // Update last accessed automatically
    await db.query('UPDATE resources SET last_accessed_at = NOW() WHERE id = $1', [id]);

    const resource = {
      id: row.id,
      userId: row.user_id,
      title: row.title,
      description: row.description,
      resourceType: row.resource_type,
      subject: row.subject,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastAccessedAt: new Date(),
      file: row.file_id
        ? {
          id: row.file_id,
          originalName: row.file_name,
          storageKey: row.storage_key,
          mimeType: row.mime_type,
          fileSize: row.file_size,
        }
        : null,
      link: row.link_id
        ? {
          id: row.link_id,
          url: row.link_url,
          provider: row.link_provider,
        }
        : null,
      notes: notesRes.rows.map((n) => ({
        id: n.id,
        title: n.title,
        content: n.content,
        createdAt: n.created_at,
        updatedAt: n.updated_at,
      })),
    };

    return res.status(200).json({
      success: true,
      data: { resource },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/resources/upload
// Any authenticated user can upload a resource.
async function uploadResource(req, res, next) {
  try {
    const userId = req.user.id;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file was uploaded.',
      });
    }

    const { title, description = '', subject = null } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Resource title is required.',
      });
    }

    const resourceType = detectResourceType(file.mimetype, file.originalname);

    // Save file via storage abstraction
    const saved = await storageService.saveFile(file);

    let resource;
    let fileResult;
    try {
      // Create resource in DB
      const resResult = await db.query(
        `INSERT INTO resources (user_id, title, description, resource_type, subject, status)
         VALUES ($1, $2, $3, $4, $5, 'active')
         RETURNING *`,
        [userId, title.trim(), description.trim(), resourceType, subject?.trim() || null]
      );

      resource = resResult.rows[0];

      // Create resource_files record
      fileResult = await db.query(
        `INSERT INTO resource_files (resource_id, original_name, storage_key, mime_type, file_size)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [resource.id, saved.originalName, saved.storageKey, saved.mimeType, saved.size]
      );
    } catch (dbError) {
      await storageService.deleteFile(saved.storageKey).catch(() => {});
      throw dbError;
    }

    return res.status(201).json({
      success: true,
      message: 'Resource uploaded successfully.',
      data: {
        resource: {
          ...resource,
          file: fileResult.rows[0],
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/resources/link
// Any authenticated user can create a link resource.
async function createLinkResource(req, res, next) {
  try {
    const userId = req.user.id;
    const validatedData = createLinkSchema.parse(req.body);
    const { title, url, description, subject } = validatedData;

    const { provider, resourceType } = analyzeUrl(url);

    // Insert resource
    const resResult = await db.query(
      `INSERT INTO resources (user_id, title, description, resource_type, subject, status)
       VALUES ($1, $2, $3, $4, $5, 'active')
       RETURNING *`,
      [userId, title.trim(), description.trim(), resourceType, subject?.trim() || null]
    );

    const resource = resResult.rows[0];

    // Insert link
    const linkResult = await db.query(
      `INSERT INTO resource_links (resource_id, url, provider)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [resource.id, url.trim(), provider]
    );

    return res.status(201).json({
      success: true,
      message: 'Learning link saved successfully.',
      data: {
        resource: {
          ...resource,
          link: linkResult.rows[0],
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/resources
// Any authenticated user can create a resource.
async function createResource(req, res, next) {
  try {
    const userId = req.user.id;
    const validatedData = createResourceSchema.parse(req.body);
    const { title, description, resource_type, subject } = validatedData;

    const resResult = await db.query(
      `INSERT INTO resources (user_id, title, description, resource_type, subject, status)
       VALUES ($1, $2, $3, $4, $5, 'active')
       RETURNING *`,
      [userId, title.trim(), description.trim(), resource_type, subject?.trim() || null]
    );

    return res.status(201).json({
      success: true,
      message: 'Resource created successfully.',
      data: { resource: resResult.rows[0] },
    });
  } catch (error) {
    next(error);
  }
}
// PATCH /api/v1/resources/:id
// Admins can edit any resource; regular users can edit only their own.
async function updateResource(req, res, next) {
  try {
    const { id } = req.params;
    const validatedData = updateResourceSchema.parse(req.body);

    const check = await db.query(
      'SELECT * FROM resources WHERE id = $1',
      [id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      });
    }

    const current = check.rows[0];

    if (req.user.role !== 'admin' && current.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can edit only your own resources.',
      });
    }

    const newTitle =
      validatedData.title !== undefined
        ? validatedData.title.trim()
        : current.title;

    const newDesc =
      validatedData.description !== undefined
        ? validatedData.description.trim()
        : current.description;

    const newSubject =
      validatedData.subject !== undefined
        ? (validatedData.subject ? validatedData.subject.trim() : null)
        : current.subject;

    const newStatus =
      validatedData.status !== undefined
        ? validatedData.status
        : current.status;

    // Optional URL update for link resources
    if (validatedData.url) {
      const { provider } = analyzeUrl(validatedData.url);

      await db.query(
        'UPDATE resource_links SET url = $1, provider = $2 WHERE resource_id = $3',
        [validatedData.url, provider, id]
      );
    }

    // Optional replacement file
    if (req.file) {
      const saved = await storageService.saveFile(req.file);
      const newType = detectResourceType(
        req.file.mimetype,
        req.file.originalname
      );

      let oldStorageKey = null;
      try {
        const existingFile = await db.query(
          'SELECT storage_key FROM resource_files WHERE resource_id = $1',
          [id]
        );

        if (existingFile.rows.length > 0) {
          oldStorageKey = existingFile.rows[0].storage_key;
          await db.query(
            `UPDATE resource_files
             SET original_name = $1, storage_key = $2, mime_type = $3, file_size = $4
             WHERE resource_id = $5`,
            [saved.originalName, saved.storageKey, saved.mimeType, saved.size, id]
          );
        } else {
          await db.query(
            `INSERT INTO resource_files
             (resource_id, original_name, storage_key, mime_type, file_size)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, saved.originalName, saved.storageKey, saved.mimeType, saved.size]
          );
        }

        await db.query(
          'UPDATE resources SET resource_type = $1 WHERE id = $2',
          [newType, id]
        );
      } catch (dbError) {
        await storageService.deleteFile(saved.storageKey).catch(() => {});
        throw dbError;
      }

      if (oldStorageKey && oldStorageKey !== saved.storageKey) {
        await storageService.deleteFile(oldStorageKey).catch(() => {});
      }
    }

    const updateRes = await db.query(
      `UPDATE resources
       SET title = $1, description = $2, subject = $3, status = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [newTitle, newDesc, newSubject, newStatus, id]
    );

    return res.status(200).json({
      success: true,
      message: 'Resource updated successfully.',
      data: { resource: updateRes.rows[0] },
    });
  } catch (error) {
    next(error);
  }
}
// DELETE /api/v1/resources/:id
// Only admins can delete resources.
async function deleteResource(req, res, next) {
  try {
    const { id } = req.params;

    // Backend permission check
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin permission required to delete resources.',
      });
    }

    const check = await db.query(
      'SELECT id FROM resources WHERE id = $1',
      [id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      });
    }

    // Retrieve stored files so they can be removed
    const fileRes = await db.query(
      'SELECT storage_key FROM resource_files WHERE resource_id = $1',
      [id]
    );

    for (const file of fileRes.rows) {
      if (file.storage_key) {
        await storageService.deleteFile(file.storage_key);
      }
    }

    // Delete resource; related records should cascade if configured
    await db.query(
      'DELETE FROM resources WHERE id = $1',
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Resource deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
// GET /api/v1/resources/:id/file
// Any authenticated user can preview shared resource files (inline only).
async function getResourceFile(req, res, next) {
  try {
    const { id } = req.params;

    // Check that the resource exists; no ownership restriction.
    const resourceRes = await db.query(
      'SELECT id FROM resources WHERE id = $1',
      [id]
    );

    if (resourceRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      });
    }

    const fileRes = await db.query(
      'SELECT * FROM resource_files WHERE resource_id = $1',
      [id]
    );

    if (fileRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No file associated with this resource.',
      });
    }

    const fileInfo = fileRes.rows[0];
    const fileStreamData = await storageService.getFileStream(fileInfo.storage_key);

    if (!fileStreamData) {
      return res.status(404).json({
        success: false,
        message: 'Physical file not found on server storage.',
      });
    }

    // Update last accessed
    await db.query(
      'UPDATE resources SET last_accessed_at = NOW() WHERE id = $1',
      [id]
    );

    const disposition = 'inline';
    const safeName = (fileInfo.original_name || 'file').replace(/["\r\n]/g, '_');
    res.setHeader(
      'Content-Type',
      fileInfo.mime_type || fileStreamData.mimeType || 'application/octet-stream'
    );
    if (fileStreamData.size || fileInfo.file_size) {
      res.setHeader('Content-Length', String(fileStreamData.size || fileInfo.file_size));
    }
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(fileInfo.original_name || 'file')}`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=120, stale-while-revalidate=300');

    return fileStreamData.stream.pipe(res);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/v1/resources/:id/accessed
// Any authenticated user can mark a shared resource as accessed.
async function markAccessed(req, res, next) {
  try {
    const { id } = req.params;

    const result = await db.query(
      'UPDATE resources SET last_accessed_at = NOW() WHERE id = $1 RETURNING last_accessed_at',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: { lastAccessedAt: result.rows[0].last_accessed_at },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listResources,
  getResourceById,
  uploadResource,
  createLinkResource,
  createResource,
  updateResource,
  deleteResource,
  getResourceFile,
  markAccessed,
};