const mongoose = require('mongoose');
const { toPaise, fromPaise } = require('../utils/money');
const { PAYMENT_METHODS } = require('./Transaction');

const borrowingRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    personId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: true,
      index: true,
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
    purpose: {
      type: String,
      required: [true, 'Purpose is required'],
      trim: true,
      maxlength: [200, 'Purpose cannot exceed 200 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    clientMutationId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

borrowingRecordSchema.pre('validate', function () {
  if (typeof this.amountPaise === 'number' && Number.isInteger(this.amountPaise) && this.amountPaise > 0) {
    this.amount = fromPaise(this.amountPaise);
  } else if (typeof this.amount === 'number' && Number.isFinite(this.amount) && this.amount > 0) {
    this.amountPaise = toPaise(this.amount);
    this.amount = fromPaise(this.amountPaise);
  }
});

borrowingRecordSchema.index({ userId: 1, personId: 1, date: -1 });
borrowingRecordSchema.index({ userId: 1, date: -1 });
borrowingRecordSchema.index(
  { userId: 1, clientMutationId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMutationId: { $type: 'string' } },
  }
);

module.exports = mongoose.model('BorrowingRecord', borrowingRecordSchema);
