const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { fromPaise } = require('../utils/money');

const paiseExpr = { $ifNull: ['$amountPaise', { $round: [{ $multiply: ['$amount', 100] }, 0] }] };

// @desc    Get admin stats
// @route   GET /api/admin/stats
const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalTransactions,
      incomeAgg,
      expenseAgg,
      activeUsersToday,
      topCategory,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Transaction.countDocuments(),
      Transaction.aggregate([{ $match: { type: 'income' } }, { $group: { _id: null, totalPaise: { $sum: paiseExpr } } }]),
      Transaction.aggregate([{ $match: { type: 'expense' } }, { $group: { _id: null, totalPaise: { $sum: paiseExpr } } }]),
      User.countDocuments({ updatedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      Transaction.aggregate([
        { $match: { type: 'expense' } },
        { $group: { _id: '$category', totalPaise: { $sum: paiseExpr } } },
        { $sort: { totalPaise: -1 } },
        { $limit: 1 },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalTransactions,
        totalIncome: fromPaise(incomeAgg[0]?.totalPaise || 0),
        totalExpenses: fromPaise(expenseAgg[0]?.totalPaise || 0),
        activeUsers: activeUsersToday,
        topExpenseCategory: topCategory[0]?._id || 'N/A',
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get admin analytics
// @route   GET /api/admin/analytics
const getAdminAnalytics = async (req, res, next) => {
  try {
    const now = new Date();
    const startDate = new Date(now.getFullYear() - 1, now.getMonth() + 1, 1);

    const monthlyTxns = await Transaction.aggregate([
      { $match: { date: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          totalPaise: { $sum: paiseExpr },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        month: monthNames[d.getMonth()],
        monthNum: d.getMonth() + 1,
        year: d.getFullYear(),
        income: 0,
        expense: 0,
        users: 0,
      });
    }

    monthlyTxns.forEach((r) => {
      const slot = months.find((m) => m.monthNum === r._id.month && m.year === r._id.year);
      if (slot) {
        if (r._id.type === 'income') slot.income = fromPaise(r.totalPaise);
        if (r._id.type === 'expense') slot.expense = fromPaise(r.totalPaise);
      }
    });

    userGrowth.forEach((r) => {
      const slot = months.find((m) => m.monthNum === r._id.month && m.year === r._id.year);
      if (slot) slot.users = r.count;
    });

    res.json({ success: true, data: months });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStats, getUsers, getAdminAnalytics };
