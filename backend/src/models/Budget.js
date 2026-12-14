const mongoose = require('mongoose');
const { toPaise, fromPaise } = require('../utils/money');

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    isOverall: {
      type: Boolean,
      default: false,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Budget amount must be positive'],
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    amount: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [0.01, 'Budget amount must be positive'],
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 2100,
    },
  },
  { timestamps: true }
);

budgetSchema.pre('validate', function () {
  if (this.category && this.category.toLowerCase() === 'overall') {
    this.category = 'Overall';
    this.isOverall = true;
  }
  if (typeof this.amountPaise === 'number' && Number.isInteger(this.amountPaise) && this.amountPaise > 0) {
    this.amount = fromPaise(this.amountPaise);
  } else if (typeof this.amount === 'number' && Number.isFinite(this.amount) && this.amount > 0) {
    this.amountPaise = toPaise(this.amount);
    this.amount = fromPaise(this.amountPaise);
  }
});

// Unique budget per user/category/month/year
budgetSchema.index({ userId: 1, category: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
