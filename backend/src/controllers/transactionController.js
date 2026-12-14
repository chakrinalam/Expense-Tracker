const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES } = require('../models/Transaction');
const { toPaise, fromPaise } = require('../utils/money');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all transactions for logged-in user
// @route   GET /api/transactions
const getTransactions = async (req, res, next) => {
  try {
    const {
      type,
      category,
      startDate,
      endDate,
      paymentMethod,
      search,
      sortBy = 'date',
      sortOrder = 'desc',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = { userId: req.user._id };

    if (type && ['income', 'expense'].includes(type)) filter.type = type;
    if (category) filter.category = category;
    if (paymentMethod) filter.paymentMethod = paymentMethod;

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        const s = new Date(startDate);
        if (!Number.isNaN(s.getTime())) {
          s.setHours(0, 0, 0, 0);
          filter.date.$gte = s;
        }
      }
      if (endDate) {
        const e = new Date(endDate);
        if (!Number.isNaN(e.getTime())) {
          e.setHours(23, 59, 59, 999);
          filter.date.$lte = e;
        }
      }
      if (Object.keys(filter.date).length === 0) delete filter.date;
    }

    if (search && String(search).trim()) {
      const safe = escapeRegex(String(search).trim());
      filter.$or = [
        { description: { $regex: safe, $options: 'i' } },
        { category: { $regex: safe, $options: 'i' } },
        { merchant: { $regex: safe, $options: 'i' } },
        { source: { $regex: safe, $options: 'i' } },
        { notes: { $regex: safe, $options: 'i' } },
      ];
    }

    const sortDir = sortOrder === 'asc' ? 1 : -1;
    const sortField = sortBy === 'amount' ? 'amountPaise' : 'date';
    const sort = { [sortField]: sortDir, _id: sortDir };

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (safePage - 1) * safeLimit;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort(sort).skip(skip).limit(safeLimit),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: transactions,
      pagination: {
        total,
        page: safePage,
        pages: Math.max(1, Math.ceil(total / safeLimit)),
        limit: safeLimit,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create transaction (with idempotent clientMutationId support for offline sync)
// @route   POST /api/transactions
const createTransaction = async (req, res, next) => {
  try {
    const {
      type,
      amount,
      category,
      description,
      date,
      paymentMethod,
      merchant,
      source,
      notes,
      clientMutationId,
    } = req.body;

    if (clientMutationId) {
      const existing = await Transaction.findOne({
        userId: req.user._id,
        clientMutationId,
      });
      if (existing) {
        return res.status(200).json({ success: true, data: existing, deduplicated: true });
      }
    }

    const amountPaise = toPaise(amount);
    if (amountPaise <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than zero' });
    }

    const transaction = await Transaction.create({
      userId: req.user._id,
      type,
      amountPaise,
      amount: fromPaise(amountPaise),
      category: category.trim(),
      description: description.trim(),
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || 'UPI',
      merchant: merchant || '',
      source: source || '',
      notes: notes || '',
      clientMutationId: clientMutationId || null,
    });

    // Save custom category automatically if not in defaults
    const defaults = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!defaults.includes(transaction.category)) {
      const field = type === 'income' ? 'customIncomeCategories' : 'customExpenseCategories';
      await User.updateOne(
        { _id: req.user._id },
        { $addToSet: { [field]: transaction.category } }
      );
    }

    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single transaction
// @route   GET /api/transactions/:id
const getTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};

// @desc    Update transaction
// @route   PUT /api/transactions/:id
const updateTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const { type, amount, category, description, date, paymentMethod, merchant, source, notes } = req.body;
    if (type !== undefined) transaction.type = type;
    if (amount !== undefined) {
      const amountPaise = toPaise(amount);
      if (amountPaise <= 0) {
        return res.status(400).json({ success: false, message: 'Amount must be greater than zero' });
      }
      transaction.amountPaise = amountPaise;
      transaction.amount = fromPaise(amountPaise);
    }
    if (category !== undefined) transaction.category = category.trim();
    if (description !== undefined) transaction.description = description.trim();
    if (date !== undefined) transaction.date = new Date(date);
    if (paymentMethod !== undefined) transaction.paymentMethod = paymentMethod;
    if (merchant !== undefined) transaction.merchant = merchant;
    if (source !== undefined) transaction.source = source;
    if (notes !== undefined) transaction.notes = notes;

    await transaction.save();
    res.json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available categories (default + user custom)
// @route   GET /api/transactions/categories
const getCategories = async (req, res) => {
  const customExp = req.user.customExpenseCategories || [];
  const customInc = req.user.customIncomeCategories || [];

  res.json({
    success: true,
    data: {
      expense: [...new Set([...EXPENSE_CATEGORIES, ...customExp])],
      income: [...new Set([...INCOME_CATEGORIES, ...customInc])],
      customExpense: customExp,
      customIncome: customInc,
    },
  });
};

module.exports = {
  getTransactions,
  createTransaction,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  getCategories,
};
