const { z } = require('zod');

const PAYMENT_METHODS = ['UPI', 'Cash', 'Debit Card', 'Bank Transfer', 'Credit Card', 'Other'];

const normalizePaymentMethod = (val) => {
  if (!val || typeof val !== 'string') return 'Cash';
  const lower = val.trim().toLowerCase();
  const map = {
    upi: 'UPI',
    cash: 'Cash',
    'debit card': 'Debit Card',
    'bank transfer': 'Bank Transfer',
    'credit card': 'Credit Card',
    other: 'Other',
  };
  return map[lower] || val;
};

const amountSchema = z.preprocess(
  (val) => (typeof val === 'string' ? Number(val.trim()) : val),
  z
    .number({ invalid_type_error: 'Amount must be a valid number' })
    .finite('Amount must be finite')
    .positive('Amount must be greater than zero')
    .max(1000000000, 'Amount exceeds maximum allowed limit')
);

const optionalDateSchema = z
  .union([z.string(), z.date()])
  .optional()
  .refine(
    (val) => {
      if (val === undefined || val === null || val === '') return true;
      const d = new Date(val);
      return !Number.isNaN(d.getTime());
    },
    { message: 'Invalid date format' }
  );

const requiredDateSchema = z
  .union([z.string(), z.date()])
  .refine(
    (val) => {
      if (!val) return false;
      const d = new Date(val);
      return !Number.isNaN(d.getTime());
    },
    { message: 'Valid date is required' }
  );

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
    email: z.string().trim().toLowerCase().email('Invalid email address').optional(),
    customExpenseCategories: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
    customIncomeCategories: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

const transactionCreateSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: amountSchema,
  category: z.string().trim().min(1, 'Category is required').max(60),
  description: z.string().trim().min(1, 'Description is required').max(200),
  date: optionalDateSchema,
  paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional().default('UPI'),
  merchant: z.string().trim().max(120).optional().default(''),
  source: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  clientMutationId: z.string().trim().max(100).optional().nullable(),
});

const transactionUpdateSchema = z
  .object({
    type: z.enum(['income', 'expense']).optional(),
    amount: amountSchema.optional(),
    category: z.string().trim().min(1).max(60).optional(),
    description: z.string().trim().min(1).max(200).optional(),
    date: optionalDateSchema,
    paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional(),
    merchant: z.string().trim().max(120).optional(),
    source: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const budgetUpsertSchema = z.object({
  category: z.string().trim().min(1, 'Category is required').max(60),
  isOverall: z.boolean().optional(),
  amount: amountSchema,
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

const budgetUpdateSchema = z.object({
  amount: amountSchema,
});

const personCreateSchema = z.object({
  name: z.string().trim().min(1, 'Person name is required').max(100),
  phone: z.string().trim().max(25).optional().default(''),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === '' || /^\S+@\S+\.\S+$/.test(v), 'Invalid email address')
    .optional()
    .default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

const personUpdateSchema = personCreateSchema.partial().refine((d) => Object.keys(d).length > 0, {
  message: 'Provide at least one field to update',
});

const lendingOrBorrowingCreateSchema = z.object({
  personId: z.string().trim().min(1).optional(),
  personName: z.string().trim().min(1).max(100).optional(),
  personPhone: z.string().trim().max(25).optional().default(''),
  personEmail: z.string().trim().max(100).optional().default(''),
  amount: amountSchema,
  date: requiredDateSchema,
  paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional().default('UPI'),
  purpose: z.string().trim().min(1, 'Purpose or description is required').max(200),
  notes: z.string().trim().max(500).optional().default(''),
  clientMutationId: z.string().trim().max(100).optional().nullable(),
}).refine((d) => d.personId || d.personName, {
  message: 'Either an existing personId or a new personName is required',
});

const lendingOrBorrowingUpdateSchema = z
  .object({
    amount: amountSchema.optional(),
    date: optionalDateSchema,
    paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional(),
    purpose: z.string().trim().min(1).max(200).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one field to update',
  });

const repaymentCreateSchema = z.object({
  personId: z.string().trim().min(1, 'Person is required'),
  direction: z.enum(['receivable', 'payable']).optional().default('receivable'),
  amount: amountSchema,
  date: requiredDateSchema,
  paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional().default('UPI'),
  notes: z.string().trim().max(500).optional().default(''),
  allowAdvance: z.boolean().optional().default(false),
  clientMutationId: z.string().trim().max(100).optional().nullable(),
});

const repaymentUpdateSchema = z
  .object({
    amount: amountSchema.optional(),
    date: optionalDateSchema,
    paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional(),
    notes: z.string().trim().max(500).optional(),
    allowAdvance: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one field to update',
  });

const recurringCreateSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: amountSchema,
  category: z.string().trim().min(1, 'Category is required').max(60),
  description: z.string().trim().min(1, 'Description is required').max(200),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  startDate: requiredDateSchema,
  endDate: z.union([z.string(), z.date(), z.null()]).optional(),
  paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional().default('UPI'),
  merchant: z.string().trim().max(120).optional().default(''),
  source: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const recurringUpdateSchema = z
  .object({
    type: z.enum(['income', 'expense']).optional(),
    amount: amountSchema.optional(),
    category: z.string().trim().min(1).max(60).optional(),
    description: z.string().trim().min(1).max(200).optional(),
    frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
    startDate: optionalDateSchema,
    endDate: z.union([z.string(), z.date(), z.null()]).optional(),
    paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS)).optional(),
    merchant: z.string().trim().max(120).optional(),
    source: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one field to update',
  });

module.exports = {
  PAYMENT_METHODS,
  normalizePaymentMethod,
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  passwordChangeSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
  budgetUpsertSchema,
  budgetUpdateSchema,
  personCreateSchema,
  personUpdateSchema,
  lendingOrBorrowingCreateSchema,
  lendingOrBorrowingUpdateSchema,
  repaymentCreateSchema,
  repaymentUpdateSchema,
  recurringCreateSchema,
  recurringUpdateSchema,
};
