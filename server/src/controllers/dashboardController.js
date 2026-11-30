const db = require('../config/db');

// GET /api/v1/dashboard/summary
async function getSummary(req, res, next) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    let totalResourcesRes;
    let totalDocumentsRes;
    let totalLinksRes;

    if (isAdmin) {
      // Admin: count active resources uploaded by all users.
      totalResourcesRes = await db.query(
        `SELECT COUNT(*) AS count
         FROM resources
         WHERE status = 'active'`
      );

      // Admin: count all resources that have an uploaded file.
      totalDocumentsRes = await db.query(
        `SELECT COUNT(DISTINCT r.id) AS count
         FROM resources r
         INNER JOIN resource_files rf ON rf.resource_id = r.id
         WHERE r.status = 'active'`
      );

      // Admin: count all saved learning links.
      totalLinksRes = await db.query(
        `SELECT COUNT(DISTINCT r.id) AS count
         FROM resources r
         INNER JOIN resource_links rl ON rl.resource_id = r.id
         WHERE r.status = 'active'`
      );
    } else {
      // Regular user: count only their own resources.
      totalResourcesRes = await db.query(
        `SELECT COUNT(*) AS count
         FROM resources
         WHERE user_id = $1 AND status = 'active'`,
        [userId]
      );

      totalDocumentsRes = await db.query(
        `SELECT COUNT(DISTINCT r.id) AS count
         FROM resources r
         INNER JOIN resource_files rf ON rf.resource_id = r.id
         WHERE r.user_id = $1 AND r.status = 'active'`,
        [userId]
      );

      totalLinksRes = await db.query(
        `SELECT COUNT(DISTINCT r.id) AS count
         FROM resources r
         INNER JOIN resource_links rl ON rl.resource_id = r.id
         WHERE r.user_id = $1 AND r.status = 'active'`,
        [userId]
      );
    }

    // Notes are private, so count only the logged-in user's notes.
    const totalNotesRes = await db.query(
      `SELECT COUNT(*) AS count
       FROM notes
       WHERE user_id = $1`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: {
        totalResources: parseInt(
          totalResourcesRes.rows[0]?.count || '0',
          10
        ),
        totalDocuments: parseInt(
          totalDocumentsRes.rows[0]?.count || '0',
          10
        ),
        totalLinks: parseInt(
          totalLinksRes.rows[0]?.count || '0',
          10
        ),
        totalNotes: parseInt(
          totalNotesRes.rows[0]?.count || '0',
          10
        ),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/dashboard/recent
async function getRecent(req, res, next) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    let recentlyAddedRes;

    if (isAdmin) {
      // Admin: latest active resources uploaded by all users.
      recentlyAddedRes = await db.query(
        `SELECT
          r.id,
          r.title,
          r.description,
          r.resource_type,
          r.subject,
          r.created_at,
          r.last_accessed_at,
          rf.id AS file_id,
          rf.original_name AS file_name,
          rf.mime_type,
          rl.id AS link_id,
          rl.url AS link_url,
          rl.provider AS link_provider,
          u.name AS uploader_name,
          u.email AS uploader_email
        FROM resources r
        LEFT JOIN resource_files rf ON rf.resource_id = r.id
        LEFT JOIN resource_links rl ON rl.resource_id = r.id
        LEFT JOIN users u ON u.id = r.user_id
        WHERE r.status = 'active'
        ORDER BY r.created_at DESC`
      );
    } else {
      // Regular user: latest active resources uploaded by themselves.
      recentlyAddedRes = await db.query(
        `SELECT
          r.id,
          r.title,
          r.description,
          r.resource_type,
          r.subject,
          r.created_at,
          r.last_accessed_at,
          rf.id AS file_id,
          rf.original_name AS file_name,
          rf.mime_type,
          rl.id AS link_id,
          rl.url AS link_url,
          rl.provider AS link_provider
        FROM resources r
        LEFT JOIN resource_files rf ON rf.resource_id = r.id
        LEFT JOIN resource_links rl ON rl.resource_id = r.id
        WHERE r.user_id = $1 AND r.status = 'active'
        ORDER BY r.created_at DESC`,
        [userId]
      );
    }

    // Recently accessed resources remain limited to the logged-in user.
    const recentlyAccessedRes = await db.query(
      `SELECT
        r.id,
        r.title,
        r.description,
        r.resource_type,
        r.subject,
        r.created_at,
        r.last_accessed_at,
        rf.id AS file_id,
        rf.original_name AS file_name,
        rf.mime_type,
        rl.id AS link_id,
        rl.url AS link_url,
        rl.provider AS link_provider
      FROM resources r
      LEFT JOIN resource_files rf ON rf.resource_id = r.id
      LEFT JOIN resource_links rl ON rl.resource_id = r.id
      WHERE r.user_id = $1
        AND r.status = 'active'
        AND r.last_accessed_at IS NOT NULL
      ORDER BY r.last_accessed_at DESC`,
      [userId]
    );

    const mapResource = (row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      resourceType: row.resource_type,
      subject: row.subject,
      createdAt: row.created_at,
      lastAccessedAt: row.last_accessed_at,

      // Available for admin's Recently Added list.
      uploaderName: row.uploader_name || null,
      uploaderEmail: row.uploader_email || null,

      file: row.file_id
        ? {
          id: row.file_id,
          originalName: row.file_name,
          mimeType: row.mime_type,
        }
        : null,

      link: row.link_id
        ? {
          id: row.link_id,
          url: row.link_url,
          provider: row.link_provider,
        }
        : null,
    });

    return res.status(200).json({
      success: true,
      data: {
        recentlyAdded: recentlyAddedRes.rows.map(mapResource),
        recentlyAccessed: recentlyAccessedRes.rows.map(mapResource),
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSummary,
  getRecent,
};