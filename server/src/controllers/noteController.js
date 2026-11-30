const db = require('../config/db');
const { createNoteSchema, updateNoteSchema } = require('../validators/noteValidator');

// GET /api/v1/notes
async function listNotes(req, res, next) {
  try {
    const userId = req.user.id;
    const { resource_id, search } = req.query;

    const conditions = ['n.user_id = $1'];
    const params = [userId];
    let paramIndex = 2;

    if (resource_id) {
      conditions.push(`n.resource_id = $${paramIndex}`);
      params.push(resource_id);
      paramIndex++;
    }

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push(`(n.title ILIKE $${paramIndex} OR n.content ILIKE $${paramIndex})`);
      params.push(term);
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    const sql = `
      SELECT 
        n.id,
        n.user_id,
        n.resource_id,
        n.title,
        n.content,
        n.created_at,
        n.updated_at,
        r.title as resource_title,
        r.resource_type
      FROM notes n
      LEFT JOIN resources r ON r.id = n.resource_id
      WHERE ${whereClause}
      ORDER BY n.updated_at DESC
    `;

    const result = await db.query(sql, params);

    const notes = result.rows.map((row) => ({
      id: row.id,
      resourceId: row.resource_id,
      title: row.title,
      content: row.content,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      resource: {
        id: row.resource_id,
        title: row.resource_title || 'Untitled Resource',
        resourceType: row.resource_type || 'other',
      },
    }));

    return res.status(200).json({
      success: true,
      data: { notes },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/notes
async function createNote(req, res, next) {
  try {
    const userId = req.user.id;
    const validatedData = createNoteSchema.parse(req.body);
    const { resource_id, title = '', content } = validatedData;

    // Verify resource ownership
    const resCheck = await db.query('SELECT id, title, resource_type FROM resources WHERE id = $1 AND user_id = $2', [
      resource_id,
      userId,
    ]);

    if (resCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found or unauthorized.',
      });
    }

    const insertResult = await db.query(
      `INSERT INTO notes (user_id, resource_id, title, content)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, resource_id, title.trim(), content.trim()]
    );

    const note = insertResult.rows[0];

    return res.status(201).json({
      success: true,
      message: 'Note created successfully.',
      data: {
        note: {
          id: note.id,
          resourceId: note.resource_id,
          title: note.title,
          content: note.content,
          createdAt: note.created_at,
          updatedAt: note.updated_at,
          resource: resCheck.rows[0],
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/notes/:id
async function getNoteById(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await db.query(
      `SELECT n.*, r.title as resource_title, r.resource_type 
       FROM notes n
       LEFT JOIN resources r ON r.id = n.resource_id
       WHERE n.id = $1 AND n.user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or unauthorized.',
      });
    }

    const row = result.rows[0];
    return res.status(200).json({
      success: true,
      data: {
        note: {
          id: row.id,
          resourceId: row.resource_id,
          title: row.title,
          content: row.content,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          resource: {
            id: row.resource_id,
            title: row.resource_title,
            resourceType: row.resource_type,
          },
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/v1/notes/:id
async function updateNote(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const validatedData = updateNoteSchema.parse(req.body);

    const check = await db.query('SELECT * FROM notes WHERE id = $1 AND user_id = $2', [id, userId]);
    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or unauthorized.',
      });
    }

    const current = check.rows[0];
    const newTitle = validatedData.title !== undefined ? validatedData.title.trim() : current.title;
    const newContent = validatedData.content !== undefined ? validatedData.content.trim() : current.content;

    const updateRes = await db.query(
      `UPDATE notes 
       SET title = $1, content = $2, updated_at = NOW() 
       WHERE id = $3 
       RETURNING *`,
      [newTitle, newContent, id]
    );

    return res.status(200).json({
      success: true,
      message: 'Note updated successfully.',
      data: { note: updateRes.rows[0] },
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/v1/notes/:id
async function deleteNote(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const check = await db.query('SELECT id FROM notes WHERE id = $1 AND user_id = $2', [id, userId]);
    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or unauthorized.',
      });
    }

    await db.query('DELETE FROM notes WHERE id = $1', [id]);

    return res.status(200).json({
      success: true,
      message: 'Note deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listNotes,
  createNote,
  getNoteById,
  updateNote,
  deleteNote,
};
