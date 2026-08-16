const Transaction = require('../models/Transaction');

// Helper: get date range for a period
const getDateRange = (period) => {
  const now = new Date();
  let startDate, endDate;

  switch (period) {
    case 'this_month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;
    case 'last_month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      break;
    case 'last_3_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;
    case 'last_6_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;
    case 'this_year':
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
      break;
    default:
      startDate = null;
      endDate = null;
  }

  return { startDate, endDate };
};

// @desc    Get financial summary
// @route   GET /api/analytics/summary
const getSummary = async (req, res, next) => {
  try {
    const { period = 'this_month' } = req.query;
    const { startDate, endDate } = getDateRange(period);

    const matchFilter = { userId: req.user._id };
    if (startDate) matchFilter.date = { $gte: startDate, $lte: endDate };

    const results = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    results.forEach((r) => {
      if (r._id === 'income') { totalIncome = r.total; incomeCount = r.count; }
      if (r._id === 'expense') { totalExpenses = r.total; expenseCount = r.count; }
    });

    // Days in range for avg daily spending
    let days = 30;
    if (startDate && endDate) {
      days = Math.max(1, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)));
    }

    // Largest transaction
    const largest = await Transaction.findOne(matchFilter)
      .sort({ amount: -1 });

    res.json({
      success: true,
      data: {
        totalIncome,
        totalExpenses,
        savings: totalIncome - totalExpenses,
        balance: totalIncome - totalExpenses,
        incomeCount,
        expenseCount,
        totalTransactions: incomeCount + expenseCount,
        avgDailySpending: days > 0 ? Math.round(totalExpenses / days) : 0,
        largestTransaction: largest,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get spending by category
// @route   GET /api/analytics/categories
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const { period = 'this_month' } = req.query;
    const { startDate, endDate } = getDateRange(period);

    const matchFilter = { userId: req.user._id, type: 'expense' };
    if (startDate) matchFilter.date = { $gte: startDate, $lte: endDate };

    const categories = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const grandTotal = categories.reduce((sum, c) => sum + c.total, 0);

    const data = categories.map((c) => ({
      category: c._id,
      total: c.total,
      count: c.count,
      percentage: grandTotal > 0 ? Math.round((c.total / grandTotal) * 100) : 0,
    }));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Get monthly income vs expenses (last 12 months)
// @route   GET /api/analytics/monthly
const getMonthlyData = async (req, res, next) => {
  try {
    const now = new Date();
    const startDate = new Date(now.getFullYear() - 1, now.getMonth() + 1, 1);

    const results = await Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Build 12-month array
    const months = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ month: monthNames[d.getMonth()], year: d.getFullYear(), income: 0, expense: 0 });
    }

    results.forEach((r) => {
      const idx = months.findIndex((m) => {
        const mNum = monthNames.indexOf(m.month) + 1;
        return mNum === r._id.month && m.year === r._id.year;
      });
      if (idx !== -1) {
        if (r._id.type === 'income') months[idx].income = r.total;
        if (r._id.type === 'expense') months[idx].expense = r.total;
      }
    });

    res.json({ success: true, data: months });
  } catch (error) {
    next(error);
  }
};

// @desc    Get spending trend (daily for last 30 days)
// @route   GET /api/analytics/trend
const getSpendingTrend = async (req, res, next) => {
  try {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);

    const results = await Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          type: 'expense',
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            day: { $dayOfMonth: '$date' },
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    // Fill 30-day array
    const trend = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const found = results.find(
        (r) => r._id.year === d.getFullYear() && r._id.month === d.getMonth() + 1 && r._id.day === d.getDate()
      );
      trend.push({
        date: `${d.getDate()}/${d.getMonth() + 1}`,
        amount: found ? found.total : 0,
      });
    }

    res.json({ success: true, data: trend });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyData, getSpendingTrend };
