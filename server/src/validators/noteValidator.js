const { z } = require('zod');

const createNoteSchema = z.object({
  resource_id: z.string().uuid('Invalid resource ID'),
  title: z.string().trim().max(255).optional().default(''),
  content: z.string().trim().min(1, 'Note content cannot be empty'),
});

const updateNoteSchema = z.object({
  title: z.string().trim().max(255).optional(),
  content: z.string().trim().min(1, 'Note content cannot be empty').optional(),
});

module.exports = {
  createNoteSchema,
  updateNoteSchema,
};
