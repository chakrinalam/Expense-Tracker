const User = require('../models/User');
const Transaction = require('../models/Transaction');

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
      Transaction.aggregate([{ $match: { type: 'income' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([{ $match: { type: 'expense' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      User.countDocuments({ updatedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      Transaction.aggregate([
        { $match: { type: 'expense' } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
        { $limit: 1 },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalTransactions,
        totalIncome: incomeAgg[0]?.total || 0,
        totalExpenses: expenseAgg[0]?.total || 0,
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

    // Monthly transactions
    const monthlyTxns = await Transaction.aggregate([
      { $match: { date: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // User growth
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
        year: d.getFullYear(),
        income: 0,
        expense: 0,
        users: 0,
      });
    }

    monthlyTxns.forEach((r) => {
      const idx = months.findIndex((m) => {
        const mNum = monthNames.indexOf(m.month) + 1;
        return mNum === r._id.month && m.year === r._id.year;
      });
      if (idx !== -1) {
        if (r._id.type === 'income') months[idx].income = r.total;
        if (r._id.type === 'expense') months[idx].expense = r.total;
      }
    });

    userGrowth.forEach((r) => {
      const idx = months.findIndex((m) => {
        const mNum = monthNames.indexOf(m.month) + 1;
        return mNum === r._id.month && m.year === r._id.year;
      });
      if (idx !== -1) months[idx].users = r.count;
    });

    res.json({ success: true, data: months });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStats, getUsers, getAdminAnalytics };
