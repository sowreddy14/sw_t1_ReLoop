const { z } = require('zod');
const { ITEM_CATEGORIES, ITEM_CONDITIONS, ITEM_STATUS, LISTING_TYPE } = require('../utils/constants');

const pricePreprocessor = (val) => {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(val);
  return Number.isFinite(num) ? num : val;
};

const baseItemFields = {
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(2, 'Title must be at least 2 characters')
    .max(150, 'Title must be at most 150 characters'),
  description: z
    .string({ required_error: 'Description is required' })
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(2000, 'Description must be at most 2000 characters'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .refine((val) => ITEM_CATEGORIES.includes(val), {
      message: `Category must be one of: ${ITEM_CATEGORIES.join(', ')}`,
    }),
  condition: z
    .string({ required_error: 'Condition is required' })
    .trim()
    .refine((val) => ITEM_CONDITIONS.includes(val), {
      message: `Condition must be one of: ${ITEM_CONDITIONS.join(', ')}`,
    }),
  listing_type: z
    .string({ required_error: 'Listing type is required' })
    .trim()
    .toUpperCase()
    .refine((val) => Object.values(LISTING_TYPE).includes(val), {
      message: 'Listing type must be DONATE or SELL',
    }),
  price: z.preprocess(
    pricePreprocessor,
    z.number({ invalid_type_error: 'Price must be a valid number' }).min(0, 'Price cannot be negative').max(100000, 'Price is too high')
  ),
  pickup_location: z.preprocess(
    (val) => {
      if (val === undefined || val === null) return '';
      return String(val).trim();
    },
    z.string().max(150, 'Pickup location must be at most 150 characters')
  ),
  college_name: z.preprocess(
    (val) => {
      if (val === undefined || val === null) return null;
      const trimmed = String(val).trim();
      return trimmed === '' ? null : trimmed;
    },
    z
      .string()
      .min(2, 'College name must be at least 2 characters')
      .max(150, 'College name must be at most 150 characters')
      .nullable()
  ),
};

const createItemSchema = z
  .object(baseItemFields)
  .superRefine((data, ctx) => {
    if (data.listing_type === LISTING_TYPE.SELL && data.price <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['price'],
        message: 'Price must be greater than 0 for sale listings',
      });
    }
  })
  .transform((data) => ({
    ...data,
    price: data.listing_type === LISTING_TYPE.DONATE ? 0 : Number(data.price.toFixed(2)),
  }));

const updateItemSchema = createItemSchema;

const listItemsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  college: z.string().trim().max(150).optional(),
  listing_type: z
    .string()
    .trim()
    .toUpperCase()
    .refine((val) => !val || Object.values(LISTING_TYPE).includes(val), {
      message: 'listing_type must be DONATE or SELL',
    })
    .optional(),
  status: z
    .string()
    .trim()
    .toUpperCase()
    .refine((val) => !val || val === 'ALL' || Object.values(ITEM_STATUS).includes(val), {
      message: 'Invalid status filter',
    })
    .optional(),
  limit: z.preprocess(
    (v) => (v === undefined || v === '' ? undefined : Number(v)),
    z.number().int().min(1).max(100).optional()
  ),
  offset: z.preprocess(
    (v) => (v === undefined || v === '' ? undefined : Number(v)),
    z.number().int().min(0).optional()
  ),
});

module.exports = {
  createItemSchema,
  updateItemSchema,
  listItemsQuerySchema,
};
