const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const autoSeed = async () => {
  try {
    const existing = await User.findOne({ email: 'demo@expenseflow.com' });
    if (existing) return;

    console.log('🌱 Auto-seeding initial demo data...');

    // Admin
    await User.create({
      name: 'Admin',
      email: 'admin@expenseflow.com',
      password: 'Admin@12345',
      role: 'admin',
    });

    // Demo User
    const demo = await User.create({
      name: 'Demo User',
      email: 'demo@expenseflow.com',
      password: 'Demo@12345',
      role: 'user',
    });

    // Transactions
    const now = new Date();
    const transactions = [];

    for (let m = 5; m >= 0; m--) {
      const year = now.getMonth() - m < 0 ? now.getFullYear() - 1 : now.getFullYear();
      const month = (now.getMonth() - m + 12) % 12;

      transactions.push({
        userId: demo._id,
        type: 'income',
        amount: 50000,
        category: 'Salary',
        description: 'Monthly Salary',
        date: new Date(year, month, 1),
        paymentMethod: 'Bank Transfer',
      });

      if (m % 2 === 0) {
        transactions.push({
          userId: demo._id,
          type: 'income',
          amount: randomBetween(5000, 15000),
          category: 'Freelance',
          description: 'Freelance Project',
          date: new Date(year, month, 15),
          paymentMethod: 'Bank Transfer',
        });
      }

      const expenseTemplates = [
        { category: 'Rent', description: 'Monthly Rent', amount: 15000, day: 1 },
        { category: 'Groceries', description: 'Weekly Groceries', amount: randomBetween(1500, 2500), day: 5 },
        { category: 'Groceries', description: 'Weekly Groceries', amount: randomBetween(1200, 2000), day: 12 },
        { category: 'Bills', description: 'Electricity Bill', amount: randomBetween(800, 1500), day: 10 },
        { category: 'Bills', description: 'Internet Bill', amount: 999, day: 10 },
        { category: 'Food', description: 'Restaurant Dinner', amount: randomBetween(500, 1200), day: 8 },
        { category: 'Food', description: 'Lunch Out', amount: randomBetween(200, 400), day: 14 },
        { category: 'Transportation', description: 'Uber Ride', amount: randomBetween(200, 500), day: 7 },
        { category: 'Shopping', description: 'Online Shopping', amount: randomBetween(500, 3000), day: 18 },
        { category: 'Entertainment', description: 'Movie Tickets', amount: randomBetween(300, 600), day: 22 },
        { category: 'Health', description: 'Gym Membership', amount: 1200, day: 3 },
      ];

      expenseTemplates.forEach((t) => {
        transactions.push({
          userId: demo._id,
          type: 'expense',
          amount: t.amount,
          category: t.category,
          description: t.description,
          date: new Date(year, month, t.day),
          paymentMethod: ['Cash', 'UPI', 'Credit Card', 'Debit Card'][randomBetween(0, 3)],
        });
      });
    }

    await Transaction.insertMany(transactions);

    // Budgets
    const budgets = [
      { category: 'Food', amount: 5000 },
      { category: 'Transportation', amount: 3000 },
      { category: 'Shopping', amount: 5000 },
      { category: 'Entertainment', amount: 2000 },
      { category: 'Groceries', amount: 8000 },
      { category: 'Bills', amount: 4000 },
      { category: 'Health', amount: 3000 },
      { category: 'Rent', amount: 16000 },
    ];

    const budgetDocs = budgets.map((b) => ({
      userId: demo._id,
      category: b.category,
      amount: b.amount,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    }));

    await Budget.insertMany(budgetDocs);
    console.log('🎉 Auto-seed finished successfully! Demo credentials ready.');
  } catch (err) {
    console.error('Auto-seed warning:', err.message);
  }
};

module.exports = autoSeed;
