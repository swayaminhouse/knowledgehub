const { z } = require('zod');

const allowedResourceTypes = ['document', 'video', 'website', 'image', 'audio', 'note', 'other'];

const createResourceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255, 'Title must not exceed 255 characters'),
  description: z.string().trim().optional().default(''),
  resource_type: z.enum(allowedResourceTypes, {
    errorMap: () => ({ message: `Resource type must be one of: ${allowedResourceTypes.join(', ')}` }),
  }),
  subject: z.string().trim().max(150, 'Subject must not exceed 150 characters').optional().nullable(),
});

const createLinkSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255),
  url: z.string().trim().url('Invalid URL format'),
  description: z.string().trim().optional().default(''),
  subject: z.string().trim().max(150).optional().nullable(),
});

const updateResourceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255).optional(),
  description: z.string().trim().optional(),
  subject: z.string().trim().max(150).optional().nullable(),
  status: z.enum(['active', 'archived']).optional(),
  url: z.string().trim().url('Invalid URL format').optional(),
});

module.exports = {
  allowedResourceTypes,
  createResourceSchema,
  createLinkSchema,
  updateResourceSchema,
};
