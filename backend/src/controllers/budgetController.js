const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const { toPaise, fromPaise } = require('../utils/money');
const { calculateBudgetMetrics } = require('../utils/financeCalculations');

const paiseExpr = { $ifNull: ['$amountPaise', { $round: [{ $multiply: ['$amount', 100] }, 0] }] };

// @desc    Get budgets for a given month/year (supports overall + category budgets)
// @route   GET /api/budgets
const getBudgets = async (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const budgets = await Budget.find({ userId: req.user._id, month, year }).sort({
      isOverall: -1,
      category: 1,
    });

    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const spending = await Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          type: 'expense',
          date: { $gte: startDate, $lte: endDate },
        },
      },
      { $group: { _id: '$category', spentPaise: { $sum: paiseExpr } } },
    ]);

    const spendingMap = {};
    let totalMonthExpensePaise = 0;
    for (const s of spending) {
      const val = Math.round(s.spentPaise || 0);
      spendingMap[s._id] = val;
      totalMonthExpensePaise += val;
    }

    const budgetsWithSpending = budgets.map((b) => {
      const isOverall = Boolean(b.isOverall || b.category === 'Overall');
      const allocatedPaise =
        typeof b.amountPaise === 'number' ? b.amountPaise : toPaise(b.amount);
      const spentPaise = isOverall
        ? totalMonthExpensePaise
        : spendingMap[b.category] || 0;
      const metrics = calculateBudgetMetrics({ allocatedPaise, spentPaise });

      return {
        _id: b._id,
        category: isOverall ? 'Overall' : b.category,
        isOverall,
        month: b.month,
        year: b.year,
        ...metrics,
      };
    });

    res.json({
      success: true,
      data: budgetsWithSpending,
      meta: {
        month,
        year,
        totalMonthExpense: fromPaise(totalMonthExpensePaise),
        totalMonthExpensePaise,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get budget performance history across recent months
// @route   GET /api/budgets/history
const getBudgetHistory = async (req, res, next) => {
  try {
    const monthsCount = Math.min(12, Math.max(1, parseInt(req.query.months, 10) || 6));
    const now = new Date();
    const history = [];

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth() + 1;
      const year = d.getFullYear();
      const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
      const endDate = new Date(year, month, 0, 23, 59, 59, 999);

      const [budgets, expensesAgg] = await Promise.all([
        Budget.find({ userId: req.user._id, month, year }),
        Transaction.aggregate([
          {
            $match: {
              userId: req.user._id,
              type: 'expense',
              date: { $gte: startDate, $lte: endDate },
            },
          },
          { $group: { _id: '$category', spentPaise: { $sum: paiseExpr } } },
        ]),
      ]);

      const totalSpentPaise = expensesAgg.reduce((s, r) => s + Math.round(r.spentPaise || 0), 0);
      const overallBudget = budgets.find((b) => b.isOverall || b.category === 'Overall');
      const categoryBudgetsSumPaise = budgets
        .filter((b) => !(b.isOverall || b.category === 'Overall'))
        .reduce((s, b) => s + (typeof b.amountPaise === 'number' ? b.amountPaise : toPaise(b.amount)), 0);

      const allocatedPaise = overallBudget
        ? typeof overallBudget.amountPaise === 'number'
          ? overallBudget.amountPaise
          : toPaise(overallBudget.amount)
        : categoryBudgetsSumPaise;

      const metrics = calculateBudgetMetrics({ allocatedPaise, spentPaise: totalSpentPaise });

      history.push({
        month,
        year,
        label: d.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
        budgetCount: budgets.length,
        hasOverallBudget: Boolean(overallBudget),
        ...metrics,
      });
    }

    res.json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or upsert monthly budget (overall or category)
// @route   POST /api/budgets
const createBudget = async (req, res, next) => {
  try {
    const { category, isOverall, amount, month, year } = req.body;
    const now = new Date();
    const budgetMonth = month ? parseInt(month, 10) : now.getMonth() + 1;
    const budgetYear = year ? parseInt(year, 10) : now.getFullYear();

    const overallFlag = Boolean(isOverall || category.trim().toLowerCase() === 'overall');
    const normalizedCategory = overallFlag ? 'Overall' : category.trim();
    const amountPaise = toPaise(amount);
    const rupees = fromPaise(amountPaise);

    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, category: normalizedCategory, month: budgetMonth, year: budgetYear },
      {
        category: normalizedCategory,
        isOverall: overallFlag,
        amountPaise,
        amount: rupees,
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );

    res.status(201).json({ success: true, data: budget });
  } catch (error) {
    next(error);
  }
};

// @desc    Update budget
// @route   PUT /api/budgets/:id
const updateBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    const amountPaise = toPaise(req.body.amount);
    budget.amountPaise = amountPaise;
    budget.amount = fromPaise(amountPaise);
    await budget.save();

    res.json({ success: true, data: budget });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete budget
// @route   DELETE /api/budgets/:id
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, message: 'Budget deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBudgets, getBudgetHistory, createBudget, updateBudget, deleteBudget };
