const mongoose = require('mongoose');
const { toPaise, fromPaise } = require('../utils/money');
const { PAYMENT_METHODS } = require('./Transaction');

const recurringTransactionSchema = new mongoose.Schema(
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
      required: true,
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
      required: true,
      min: [0.01, 'Amount must be positive'],
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly'],
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      default: null,
    },
    nextRunDate: {
      type: Date,
      required: true,
    },
    lastGeneratedAt: {
      type: Date,
      default: null,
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
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

recurringTransactionSchema.pre('validate', function () {
  if (typeof this.amountPaise === 'number' && Number.isInteger(this.amountPaise) && this.amountPaise > 0) {
    this.amount = fromPaise(this.amountPaise);
  } else if (typeof this.amount === 'number' && Number.isFinite(this.amount) && this.amount > 0) {
    this.amountPaise = toPaise(this.amount);
    this.amount = fromPaise(this.amountPaise);
  }
});

recurringTransactionSchema.index({ userId: 1, isActive: 1, nextRunDate: 1 });

module.exports = mongoose.model('RecurringTransaction', recurringTransactionSchema);
