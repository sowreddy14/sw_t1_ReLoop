const { z } = require('zod');

const createRequestSchema = z.object({
  item_id: z
    .string({ required_error: 'item_id is required' })
    .uuid('item_id must be a valid UUID'),
  message: z
    .string()
    .trim()
    .max(500, 'Request message must be at most 500 characters')
    .optional()
    .default(''),
});

const sendMessageSchema = z.object({
  body: z
    .string({ required_error: 'Message cannot be empty' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message must be at most 2000 characters'),
});

module.exports = {
  createRequestSchema,
  sendMessageSchema,
};
