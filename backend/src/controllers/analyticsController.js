const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const LendingRecord = require('../models/LendingRecord');
const BorrowingRecord = require('../models/BorrowingRecord');
const Repayment = require('../models/Repayment');
const Person = require('../models/Person');
const { fromPaise, toPaise } = require('../utils/money');
const {
  calculateAvailableBalancePaise,
  calculateBudgetMetrics,
  calculatePersonLedger,
  getPeriodRange,
} = require('../utils/financeCalculations');

const paiseExpr = { $ifNull: ['$amountPaise', { $round: [{ $multiply: ['$amount', 100] }, 0] }] };

const sumPaise = async (Model, match) => {
  const agg = await Model.aggregate([
    { $match: match },
    { $group: { _id: null, totalPaise: { $sum: paiseExpr }, count: { $sum: 1 } } },
  ]);
  return {
    totalPaise: Math.round(agg[0]?.totalPaise || 0),
    count: agg[0]?.count || 0,
  };
};

// @desc    Get comprehensive financial summary (strictly separating personal, lending, borrowing)
// @route   GET /api/analytics/summary
const getSummary = async (req, res, next) => {
  try {
    const { period = 'this_month', startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = getPeriodRange(period, customStart, customEnd);
    const userId = req.user._id;

    const periodDateFilter = startDate || endDate ? {} : null;
    if (periodDateFilter) {
      if (startDate) periodDateFilter.$gte = startDate;
      if (endDate) periodDateFilter.$lte = endDate;
    }

    const txPeriodMatch = { userId };
    const lendPeriodMatch = { userId };
    const borrowPeriodMatch = { userId };
    const repayRecPeriodMatch = { userId, direction: 'receivable' };
    const repayPayPeriodMatch = { userId, direction: 'payable' };

    if (periodDateFilter) {
      txPeriodMatch.date = periodDateFilter;
      lendPeriodMatch.date = periodDateFilter;
      borrowPeriodMatch.date = periodDateFilter;
      repayRecPeriodMatch.date = periodDateFilter;
      repayPayPeriodMatch.date = periodDateFilter;
    }

    // Current calendar month bounds for monthly spending & budget utilisation
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const [
      periodTxAgg,
      allTimeTxAgg,
      periodLent,
      periodRecBack,
      periodBorrowed,
      periodRepaid,
      allLent,
      allRecBack,
      allBorrowed,
      allRepaid,
      monthIncomeAgg,
      monthExpenseAgg,
      monthBudgets,
      largest,
    ] = await Promise.all([
      Transaction.aggregate([
        { $match: txPeriodMatch },
        { $group: { _id: '$type', totalPaise: { $sum: paiseExpr }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { userId } },
        { $group: { _id: '$type', totalPaise: { $sum: paiseExpr } } },
      ]),
      sumPaise(LendingRecord, lendPeriodMatch),
      sumPaise(Repayment, repayRecPeriodMatch),
      sumPaise(BorrowingRecord, borrowPeriodMatch),
      sumPaise(Repayment, repayPayPeriodMatch),
      sumPaise(LendingRecord, { userId }),
      sumPaise(Repayment, { userId, direction: 'receivable' }),
      sumPaise(BorrowingRecord, { userId }),
      sumPaise(Repayment, { userId, direction: 'payable' }),
      sumPaise(Transaction, { userId, type: 'income', date: { $gte: monthStart, $lte: monthEnd } }),
      sumPaise(Transaction, { userId, type: 'expense', date: { $gte: monthStart, $lte: monthEnd } }),
      Budget.find({ userId, month: now.getMonth() + 1, year: now.getFullYear() }),
      Transaction.findOne(txPeriodMatch).sort({ amountPaise: -1, amount: -1 }),
    ]);

    let periodIncomePaise = 0;
    let periodExpensePaise = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    for (const r of periodTxAgg) {
      if (r._id === 'income') {
        periodIncomePaise = Math.round(r.totalPaise || 0);
        incomeCount = r.count;
      } else if (r._id === 'expense') {
        periodExpensePaise = Math.round(r.totalPaise || 0);
        expenseCount = r.count;
      }
    }

    let allIncomePaise = 0;
    let allExpensePaise = 0;
    for (const r of allTimeTxAgg) {
      if (r._id === 'income') allIncomePaise = Math.round(r.totalPaise || 0);
      if (r._id === 'expense') allExpensePaise = Math.round(r.totalPaise || 0);
    }

    const availableBalancePaise = calculateAvailableBalancePaise({
      incomePaise: allIncomePaise,
      expensePaise: allExpensePaise,
      lentPaise: allLent.totalPaise,
      receivedBackPaise: allRecBack.totalPaise,
      borrowedPaise: allBorrowed.totalPaise,
      repaidPaise: allRepaid.totalPaise,
    });

    const outstandingToCollectPaise = Math.max(0, allLent.totalPaise - allRecBack.totalPaise);
    const outstandingToReturnPaise = Math.max(0, allBorrowed.totalPaise - allRepaid.totalPaise);
    const periodSavingsPaise = periodIncomePaise - periodExpensePaise;
    const monthlySavingsPaise = monthIncomeAgg.totalPaise - monthExpenseAgg.totalPaise;

    // Budget utilisation for current month: prefer Overall budget if present, else sum of category budgets
    const overallBudget = monthBudgets.find((b) => b.isOverall || b.category === 'Overall');
    const allocatedPaise = overallBudget
      ? typeof overallBudget.amountPaise === 'number'
        ? overallBudget.amountPaise
        : toPaise(overallBudget.amount)
      : monthBudgets.reduce(
          (sum, b) => sum + (typeof b.amountPaise === 'number' ? b.amountPaise : toPaise(b.amount)),
          0
        );

    const budgetMetrics = calculateBudgetMetrics({
      allocatedPaise,
      spentPaise: monthExpenseAgg.totalPaise,
    });

    let days = 30;
    if (startDate && endDate) {
      days = Math.max(1, Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)));
    }

    res.json({
      success: true,
      data: {
        availableBalance: fromPaise(availableBalancePaise),
        totalIncome: fromPaise(periodIncomePaise),
        totalExpenses: fromPaise(periodExpensePaise),
        savings: fromPaise(periodSavingsPaise),
        balance: fromPaise(availableBalancePaise), // backward-compatible key
        moneyGiven: fromPaise(periodLent.totalPaise),
        moneyReceivedBack: fromPaise(periodRecBack.totalPaise),
        moneyBorrowed: fromPaise(periodBorrowed.totalPaise),
        moneyRepaid: fromPaise(periodRepaid.totalPaise),
        outstandingToCollect: fromPaise(outstandingToCollectPaise),
        outstandingToReturn: fromPaise(outstandingToReturnPaise),
        monthlyIncome: fromPaise(monthIncomeAgg.totalPaise),
        monthlySpending: fromPaise(monthExpenseAgg.totalPaise),
        monthlySavings: fromPaise(monthlySavingsPaise),
        budgetUtilisation: budgetMetrics.percentage,
        budgetAllocated: budgetMetrics.amount,
        budgetRemaining: budgetMetrics.remaining,
        budgetAlertLevel: budgetMetrics.alertLevel,
        incomeCount,
        expenseCount,
        totalTransactions: incomeCount + expenseCount,
        avgDailySpending: days > 0 ? fromPaise(Math.round(periodExpensePaise / days)) : 0,
        largestTransaction: largest,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get breakdown by category (expense or income)
// @route   GET /api/analytics/categories
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const {
      period = 'this_month',
      type = 'expense',
      startDate: customStart,
      endDate: customEnd,
    } = req.query;
    const { startDate, endDate } = getPeriodRange(period, customStart, customEnd);

    const matchFilter = {
      userId: req.user._id,
      type: type === 'income' ? 'income' : 'expense',
    };
    if (startDate || endDate) {
      matchFilter.date = {};
      if (startDate) matchFilter.date.$gte = startDate;
      if (endDate) matchFilter.date.$lte = endDate;
    }

    const categories = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          totalPaise: { $sum: paiseExpr },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalPaise: -1 } },
    ]);

    const grandTotalPaise = categories.reduce((sum, c) => sum + Math.round(c.totalPaise || 0), 0);

    const data = categories.map((c) => {
      const totalPaise = Math.round(c.totalPaise || 0);
      return {
        category: c._id,
        total: fromPaise(totalPaise),
        count: c.count,
        percentage: grandTotalPaise > 0 ? Math.round((totalPaise / grandTotalPaise) * 100) : 0,
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Get monthly income vs expenses vs savings vs lending/borrowing (last 12 months)
// @route   GET /api/analytics/monthly
const getMonthlyData = async (req, res, next) => {
  try {
    const now = new Date();
    const startDate = new Date(now.getFullYear() - 1, now.getMonth() + 1, 1, 0, 0, 0, 0);
    const userId = req.user._id;

    const [txResults, lendResults, repayResults, borrowResults] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId, date: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
            totalPaise: { $sum: paiseExpr },
          },
        },
      ]),
      LendingRecord.aggregate([
        { $match: { userId, date: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            totalPaise: { $sum: paiseExpr },
          },
        },
      ]),
      Repayment.aggregate([
        { $match: { userId, date: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' }, direction: '$direction' },
            totalPaise: { $sum: paiseExpr },
          },
        },
      ]),
      BorrowingRecord.aggregate([
        { $match: { userId, date: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            totalPaise: { $sum: paiseExpr },
          },
        },
      ]),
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
        savings: 0,
        lent: 0,
        receivedBack: 0,
        borrowed: 0,
        repaid: 0,
      });
    }

    const findSlot = (year, month) => months.find((m) => m.monthNum === month && m.year === year);

    for (const r of txResults) {
      const slot = findSlot(r._id.year, r._id.month);
      if (slot) {
        if (r._id.type === 'income') slot.income = fromPaise(r.totalPaise);
        if (r._id.type === 'expense') slot.expense = fromPaise(r.totalPaise);
      }
    }
    for (const r of lendResults) {
      const slot = findSlot(r._id.year, r._id.month);
      if (slot) slot.lent = fromPaise(r.totalPaise);
    }
    for (const r of borrowResults) {
      const slot = findSlot(r._id.year, r._id.month);
      if (slot) slot.borrowed = fromPaise(r.totalPaise);
    }
    for (const r of repayResults) {
      const slot = findSlot(r._id.year, r._id.month);
      if (slot) {
        if (r._id.direction === 'payable') slot.repaid = fromPaise(r.totalPaise);
        else slot.receivedBack = fromPaise(r.totalPaise);
      }
    }

    for (const m of months) {
      m.savings = Number((m.income - m.expense).toFixed(2));
    }

    res.json({ success: true, data: months });
  } catch (error) {
    next(error);
  }
};

// @desc    Get daily spending trend + day-of-week spending patterns
// @route   GET /api/analytics/trend
const getSpendingTrend = async (req, res, next) => {
  try {
    const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 30));
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1), 0, 0, 0, 0);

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
          totalPaise: { $sum: paiseExpr },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    const trend = [];
    const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekdayTotalsPaise = Array(7).fill(0);
    const weekdayCounts = Array(7).fill(0);

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const found = results.find(
        (r) => r._id.year === d.getFullYear() && r._id.month === d.getMonth() + 1 && r._id.day === d.getDate()
      );
      const totalPaise = Math.round(found?.totalPaise || 0);
      const dow = d.getDay();
      weekdayTotalsPaise[dow] += totalPaise;
      weekdayCounts[dow] += 1;

      trend.push({
        date: `${d.getDate()}/${d.getMonth() + 1}`,
        isoDate: d.toISOString().slice(0, 10),
        amount: fromPaise(totalPaise),
      });
    }

    const dailyPattern = weekdayNames.map((day, idx) => ({
      day,
      total: fromPaise(weekdayTotalsPaise[idx]),
      average: weekdayCounts[idx] > 0 ? fromPaise(Math.round(weekdayTotalsPaise[idx] / weekdayCounts[idx])) : 0,
    }));

    res.json({ success: true, data: trend, dailyPattern });
  } catch (error) {
    next(error);
  }
};

// @desc    Get lending & borrowing analytics (outstanding receivables & payables)
// @route   GET /api/analytics/people
const getPeopleAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [people, lendings, borrowings, repayments] = await Promise.all([
      Person.find({ userId }),
      LendingRecord.find({ userId }),
      BorrowingRecord.find({ userId }),
      Repayment.find({ userId }),
    ]);

    const receivables = [];
    const payables = [];

    for (const p of people) {
      const pid = String(p._id);
      const ledger = calculatePersonLedger({
        lendingRecords: lendings.filter((l) => String(l.personId) === pid),
        borrowingRecords: borrowings.filter((b) => String(b.personId) === pid),
        repayments: repayments.filter((r) => String(r.personId) === pid),
      });

      if (ledger.outstandingReceivablePaise > 0) {
        receivables.push({
          personId: p._id,
          name: p.name,
          amount: ledger.outstandingReceivable,
          totalGiven: ledger.totalGiven,
          totalReceivedBack: ledger.totalReceivedBack,
        });
      }
      if (ledger.outstandingPayablePaise > 0) {
        payables.push({
          personId: p._id,
          name: p.name,
          amount: ledger.outstandingPayable,
          totalBorrowed: ledger.totalBorrowed,
          totalRepaid: ledger.totalRepaid,
        });
      }
    }

    receivables.sort((a, b) => b.amount - a.amount);
    payables.sort((a, b) => b.amount - a.amount);

    res.json({
      success: true,
      data: {
        receivables,
        payables,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyData,
  getSpendingTrend,
  getPeopleAnalytics,
};
