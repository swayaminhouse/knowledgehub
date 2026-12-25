const db = require('../config/db');

// GET /api/v1/dashboard/summary
async function getSummary(req, res, next) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    const resourceCountsQuery = isAdmin
      ? db.query(
          `SELECT
             COUNT(DISTINCT r.id) AS total_resources,
             COUNT(DISTINCT rf.resource_id) AS total_documents,
             COUNT(DISTINCT rl.resource_id) AS total_links
           FROM resources r
           LEFT JOIN resource_files rf ON rf.resource_id = r.id
           LEFT JOIN resource_links rl ON rl.resource_id = r.id
           WHERE r.status = 'active'`
        )
      : db.query(
          `SELECT
             COUNT(DISTINCT r.id) AS total_resources,
             COUNT(DISTINCT rf.resource_id) AS total_documents,
             COUNT(DISTINCT rl.resource_id) AS total_links
           FROM resources r
           LEFT JOIN resource_files rf ON rf.resource_id = r.id
           LEFT JOIN resource_links rl ON rl.resource_id = r.id
           WHERE r.user_id = $1 AND r.status = 'active'`,
          [userId]
        );

    const totalNotesQuery = db.query(
      `SELECT COUNT(*) AS count
       FROM notes
       WHERE user_id = $1`,
      [userId]
    );

    const [countsRes, totalNotesRes] = await Promise.all([
      resourceCountsQuery,
      totalNotesQuery,
    ]);

    const counts = countsRes.rows[0] || {};

    return res.status(200).json({
      success: true,
      data: {
        totalResources: parseInt(counts.total_resources || '0', 10),
        totalDocuments: parseInt(counts.total_documents || '0', 10),
        totalLinks: parseInt(counts.total_links || '0', 10),
        totalNotes: parseInt(totalNotesRes.rows[0]?.count || '0', 10),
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

    const recentlyAddedQuery = isAdmin
      ? db.query(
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
          ORDER BY r.created_at DESC
          LIMIT 24`
        )
      : db.query(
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
          ORDER BY r.created_at DESC
          LIMIT 24`,
          [userId]
        );

    // Recently accessed resources remain limited to the logged-in user.
    const recentlyAccessedQuery = db.query(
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
      ORDER BY r.last_accessed_at DESC
      LIMIT 24`,
      [userId]
    );

    const [recentlyAddedRes, recentlyAccessedRes] = await Promise.all([
      recentlyAddedQuery,
      recentlyAccessedQuery,
    ]);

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