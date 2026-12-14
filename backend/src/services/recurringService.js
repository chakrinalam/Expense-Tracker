const RecurringTransaction = require('../models/RecurringTransaction');
const Transaction = require('../models/Transaction');
const { computeNextRunDate, toPeriodKey } = require('../utils/financeCalculations');
const { fromPaise, readDocPaise } = require('../utils/money');

/**
 * Process all due recurring rules (optionally scoped to a single userId).
 * Uses unique compound index (userId, recurringId, recurringPeriodKey) to guarantee
 * zero duplicate transactions even under concurrent execution.
 */
const processDueRecurringTransactions = async ({ userId = null, asOfDate = new Date(), maxCatchUp = 24 } = {}) => {
  const cutoff = new Date(asOfDate);
  const query = {
    isActive: true,
    nextRunDate: { $lte: cutoff },
  };
  if (userId) query.userId = userId;

  const dueRules = await RecurringTransaction.find(query);
  let generatedCount = 0;

  for (const rule of dueRules) {
    let iterations = 0;
    let currentRun = new Date(rule.nextRunDate);

    while (rule.isActive && currentRun <= cutoff && iterations < maxCatchUp) {
      if (rule.endDate && currentRun > new Date(rule.endDate)) {
        rule.isActive = false;
        break;
      }

      const periodKey = toPeriodKey(currentRun);
      const amountPaise = readDocPaise(rule);

      try {
        await Transaction.create({
          userId: rule.userId,
          type: rule.type,
          amountPaise,
          amount: fromPaise(amountPaise),
          category: rule.category,
          description: rule.description,
          date: currentRun,
          paymentMethod: rule.paymentMethod || 'UPI',
          merchant: rule.merchant || '',
          source: rule.source || '',
          notes: rule.notes ? `${rule.notes} (Recurring)` : 'Auto-generated recurring transaction',
          recurringId: rule._id,
          recurringPeriodKey: periodKey,
        });
        generatedCount += 1;
      } catch (err) {
        // Ignore duplicate key error (11000) — idempotency guard worked
        if (err.code !== 11000) {
          throw err;
        }
      }

      rule.lastGeneratedAt = currentRun;
      const nextDate = computeNextRunDate(currentRun, rule.frequency);
      if (rule.endDate && nextDate > new Date(rule.endDate)) {
        rule.isActive = false;
      }
      rule.nextRunDate = nextDate;
      currentRun = nextDate;
      iterations += 1;
    }

    await rule.save();
  }

  return { processedRules: dueRules.length, generatedCount };
};

let schedulerInterval = null;

const startRecurringScheduler = () => {
  if (process.env.NODE_ENV === 'test' || schedulerInterval) return;

  // Run shortly after startup, then every 60 minutes
  setTimeout(() => {
    processDueRecurringTransactions().catch((err) => {
      console.error('Recurring scheduler initial run error:', err.message);
    });
  }, 5000);

  schedulerInterval = setInterval(() => {
    processDueRecurringTransactions().catch((err) => {
      console.error('Recurring scheduler error:', err.message);
    });
  }, 60 * 60 * 1000);
};

const stopRecurringScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
};

module.exports = {
  processDueRecurringTransactions,
  startRecurringScheduler,
  stopRecurringScheduler,
};
