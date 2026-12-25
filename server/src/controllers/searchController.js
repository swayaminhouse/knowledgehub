const db = require('../config/db');

// GET /api/v1/search?q=...&resource_type=...&file_type=...&from=...&to=...
async function searchResources(req, res, next) {
  try {
    const userId = req.user.id;
    const {
      q = '',
      resource_type,
      file_type,
      from,
      to,
      page = '1',
      limit = '20',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const offset = (pageNum - 1) * limitNum;

    const conditions = ['r.user_id = $1', "r.status = 'active'"];
    const params = [userId];
    let paramIndex = 2;

    if (q && q.trim()) {
      const term = `%${q.trim()}%`;
      // Search title, description, subject, or associated notes content/title!
      conditions.push(`(
        r.title ILIKE $${paramIndex} 
        OR r.description ILIKE $${paramIndex} 
        OR r.subject ILIKE $${paramIndex}
        OR EXISTS (
          SELECT 1 FROM notes n 
          WHERE n.resource_id = r.id 
          AND (n.title ILIKE $${paramIndex} OR n.content ILIKE $${paramIndex})
        )
      )`);
      params.push(term);
      paramIndex++;
    }

    if (resource_type && resource_type !== 'all') {
      conditions.push(`r.resource_type = $${paramIndex}`);
      params.push(resource_type);
      paramIndex++;
    }

    if (file_type && file_type !== 'all') {
      conditions.push(`(rf.mime_type ILIKE $${paramIndex} OR rf.original_name ILIKE $${paramIndex})`);
      params.push(`%${file_type}%`);
      paramIndex++;
    }

    if (from) {
      conditions.push(`r.created_at >= $${paramIndex}`);
      params.push(new Date(from).toISOString());
      paramIndex++;
    }

    if (to) {
      conditions.push(`r.created_at <= $${paramIndex}`);
      params.push(new Date(to).toISOString());
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    // Total matching
    const countSql = `
      SELECT COUNT(DISTINCT r.id) as total 
      FROM resources r
      LEFT JOIN resource_files rf ON rf.resource_id = r.id
      WHERE ${whereClause}
    `;

    // Fetch matching resources with rank/relevance
    const sql = `
      SELECT 
        r.id,
        r.title,
        r.description,
        r.resource_type,
        r.subject,
        r.created_at,
        r.last_accessed_at,
        rf.id as file_id,
        rf.original_name as file_name,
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
      GROUP BY r.id, rf.id, rl.id
      ORDER BY r.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataParams = [...params, limitNum, offset];
    const [countRes, dataRes] = await Promise.all([
      db.query(countSql, params),
      db.query(sql, dataParams),
    ]);
    const total = parseInt(countRes.rows[0]?.total || '0', 10);

    const results = dataRes.rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      resourceType: row.resource_type,
      subject: row.subject,
      createdAt: row.created_at,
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
        query: q,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum) || 1,
        results,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  searchResources,
};
