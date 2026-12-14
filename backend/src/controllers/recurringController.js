const RecurringTransaction = require('../models/RecurringTransaction');
const { toPaise, fromPaise } = require('../utils/money');
const { processDueRecurringTransactions } = require('../services/recurringService');

// @desc    Get recurring transactions for user
// @route   GET /api/recurring
const getRecurring = async (req, res, next) => {
  try {
    const items = await RecurringTransaction.find({ userId: req.user._id }).sort({
      isActive: -1,
      nextRunDate: 1,
    });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

// @desc    Create recurring transaction
// @route   POST /api/recurring
const createRecurring = async (req, res, next) => {
  try {
    const {
      type,
      amount,
      category,
      description,
      frequency,
      startDate,
      endDate,
      paymentMethod,
      merchant,
      source,
      notes,
      isActive = true,
    } = req.body;

    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : null;
    if (end && end < start) {
      return res.status(400).json({ success: false, message: 'End date cannot be earlier than start date' });
    }

    const amountPaise = toPaise(amount);
    const rule = await RecurringTransaction.create({
      userId: req.user._id,
      type,
      amountPaise,
      amount: fromPaise(amountPaise),
      category: category.trim(),
      description: description.trim(),
      frequency,
      startDate: start,
      endDate: end,
      nextRunDate: start,
      paymentMethod: paymentMethod || 'UPI',
      merchant: merchant || '',
      source: source || '',
      notes: notes || '',
      isActive: Boolean(isActive),
    });

    // If startDate is already <= today and active, process immediately (idempotent)
    if (rule.isActive && rule.nextRunDate <= new Date()) {
      await processDueRecurringTransactions({ userId: req.user._id });
    }

    const updated = await RecurringTransaction.findById(rule._id);
    res.status(201).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update recurring transaction
// @route   PUT /api/recurring/:id
const updateRecurring = async (req, res, next) => {
  try {
    const rule = await RecurringTransaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Recurring transaction not found' });
    }

    const {
      type,
      amount,
      category,
      description,
      frequency,
      startDate,
      endDate,
      paymentMethod,
      merchant,
      source,
      notes,
      isActive,
    } = req.body;

    if (type !== undefined) rule.type = type;
    if (amount !== undefined) {
      const amountPaise = toPaise(amount);
      rule.amountPaise = amountPaise;
      rule.amount = fromPaise(amountPaise);
    }
    if (category !== undefined) rule.category = category.trim();
    if (description !== undefined) rule.description = description.trim();
    if (frequency !== undefined) rule.frequency = frequency;
    if (startDate !== undefined) {
      rule.startDate = new Date(startDate);
      if (!rule.lastGeneratedAt) rule.nextRunDate = rule.startDate;
    }
    if (endDate !== undefined) rule.endDate = endDate ? new Date(endDate) : null;
    if (paymentMethod !== undefined) rule.paymentMethod = paymentMethod;
    if (merchant !== undefined) rule.merchant = merchant;
    if (source !== undefined) rule.source = source;
    if (notes !== undefined) rule.notes = notes;
    if (isActive !== undefined) rule.isActive = Boolean(isActive);

    if (rule.endDate && rule.endDate < rule.startDate) {
      return res.status(400).json({ success: false, message: 'End date cannot be earlier than start date' });
    }

    await rule.save();
    res.json({ success: true, data: rule });
  } catch (error) {
    next(error);
  }
};

// @desc    Pause or resume recurring transaction
// @route   PATCH /api/recurring/:id/toggle
const toggleRecurring = async (req, res, next) => {
  try {
    const rule = await RecurringTransaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Recurring transaction not found' });
    }

    rule.isActive = !rule.isActive;
    await rule.save();
    res.json({ success: true, data: rule });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete recurring transaction
// @route   DELETE /api/recurring/:id
const deleteRecurring = async (req, res, next) => {
  try {
    const rule = await RecurringTransaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Recurring transaction not found' });
    }
    res.json({ success: true, message: 'Recurring transaction deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger processing of due recurring rules for current user
// @route   POST /api/recurring/process
const processMyRecurring = async (req, res, next) => {
  try {
    const result = await processDueRecurringTransactions({ userId: req.user._id });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecurring,
  createRecurring,
  updateRecurring,
  toggleRecurring,
  deleteRecurring,
  processMyRecurring,
};
