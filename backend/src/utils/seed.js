require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

const connectDB = require('../config/db');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const seed = async () => {
  await connectDB();

  console.log('🌱 Starting seed...');

  // Clean up old demo data
  const demoUser = await User.findOne({ email: 'demo@expenseflow.com' });
  if (demoUser) {
    await Transaction.deleteMany({ userId: demoUser._id });
    await Budget.deleteMany({ userId: demoUser._id });
    await User.deleteOne({ _id: demoUser._id });
  }

  // Admin
  let admin = await User.findOne({ email: 'admin@expenseflow.com' });
  if (!admin) {
    admin = await User.create({
      name: 'Admin',
      email: 'admin@expenseflow.com',
      password: 'Admin@12345',
      role: 'admin',
    });
    console.log('✅ Admin created: admin@expenseflow.com / Admin@12345');
  }

  // Demo user
  const demo = await User.create({
    name: 'Demo User',
    email: 'demo@expenseflow.com',
    password: 'Demo@12345',
    role: 'user',
  });
  console.log('✅ Demo user created: demo@expenseflow.com / Demo@12345');

  // Generate 6 months of transactions
  const now = new Date();
  const transactions = [];

  const expenseCategories = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Health', 'Travel', 'Groceries', 'Rent'];
  const incomeCategories = ['Salary', 'Freelance', 'Business'];

  for (let m = 5; m >= 0; m--) {
    const year = now.getMonth() - m < 0 ? now.getFullYear() - 1 : now.getFullYear();
    const month = ((now.getMonth() - m + 12) % 12);

    // Monthly salary
    transactions.push({
      userId: demo._id,
      type: 'income',
      amount: 50000,
      category: 'Salary',
      description: 'Monthly Salary',
      date: new Date(year, month, 1),
      paymentMethod: 'Bank Transfer',
    });

    // Freelance income (some months)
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

    // Monthly expenses
    const expenseTemplates = [
      { category: 'Rent', description: 'Monthly Rent', amount: 15000, day: 1 },
      { category: 'Groceries', description: 'Weekly Groceries', amount: randomBetween(1500, 2500), day: 5 },
      { category: 'Groceries', description: 'Weekly Groceries', amount: randomBetween(1200, 2000), day: 12 },
      { category: 'Groceries', description: 'Weekly Groceries', amount: randomBetween(1000, 1800), day: 19 },
      { category: 'Bills', description: 'Electricity Bill', amount: randomBetween(800, 1500), day: 10 },
      { category: 'Bills', description: 'Internet Bill', amount: 999, day: 10 },
      { category: 'Food', description: 'Restaurant Dinner', amount: randomBetween(500, 1200), day: 8 },
      { category: 'Food', description: 'Lunch Out', amount: randomBetween(200, 400), day: 14 },
      { category: 'Food', description: 'Cafe Coffee', amount: randomBetween(150, 300), day: 20 },
      { category: 'Transportation', description: 'Uber Ride', amount: randomBetween(200, 500), day: 7 },
      { category: 'Transportation', description: 'Metro Pass', amount: 500, day: 1 },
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
  console.log(`✅ ${transactions.length} transactions created`);

  // Create budgets for current month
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
  console.log(`✅ ${budgetDocs.length} budgets created`);

  console.log('\n🎉 Seed complete!');
  console.log('📧 Demo: demo@expenseflow.com | Demo@12345');
  console.log('🔑 Admin: admin@expenseflow.com | Admin@12345');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
