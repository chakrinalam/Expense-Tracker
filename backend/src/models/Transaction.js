const mongoose = require('mongoose');
const { toPaise, fromPaise } = require('../utils/money');

const EXPENSE_CATEGORIES = [
  'Food',
  'Groceries',
  'Transportation',
  'Fuel',
  'Shopping',
  'Education',
  'Entertainment',
  'Accommodation',
  'Healthcare',
  'Subscriptions',
  'Personal care',
  'Other',
];

const INCOME_CATEGORIES = [
  'Family allowance',
  'Salary',
  'Internship',
  'Freelancing',
  'Refunds',
  'Other income',
];

const PAYMENT_METHODS = ['UPI', 'Cash', 'Debit Card', 'Bank Transfer', 'Credit Card', 'Other'];

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: [true, 'Transaction type is required'],
    },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Amount must be positive'],
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be positive'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'UPI',
    },
    merchant: {
      type: String,
      trim: true,
      maxlength: [120, 'Merchant cannot exceed 120 characters'],
      default: '',
    },
    source: {
      type: String,
      trim: true,
      maxlength: [120, 'Source cannot exceed 120 characters'],
      default: '',
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    recurringId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecurringTransaction',
      default: null,
    },
    recurringPeriodKey: {
      type: String,
      default: null,
    },
    clientMutationId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// Keep amountPaise and amount synchronized cleanly
transactionSchema.pre('validate', function () {
  if (typeof this.amountPaise === 'number' && Number.isInteger(this.amountPaise) && this.amountPaise > 0) {
    this.amount = fromPaise(this.amountPaise);
  } else if (typeof this.amount === 'number' && Number.isFinite(this.amount) && this.amount > 0) {
    this.amountPaise = toPaise(this.amount);
    this.amount = fromPaise(this.amountPaise);
  }
});

// Indexes for common queries & idempotency
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1 });
transactionSchema.index(
  { userId: 1, recurringId: 1, recurringPeriodKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      recurringId: { $type: 'objectId' },
      recurringPeriodKey: { $type: 'string' },
    },
  }
);
transactionSchema.index(
  { userId: 1, clientMutationId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMutationId: { $type: 'string' } },
  }
);

module.exports = mongoose.model('Transaction', transactionSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
module.exports.INCOME_CATEGORIES = INCOME_CATEGORIES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
