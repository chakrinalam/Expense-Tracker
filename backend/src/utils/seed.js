require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Person = require('../models/Person');
const LendingRecord = require('../models/LendingRecord');
const Repayment = require('../models/Repayment');
const connectDB = require('../config/db');
const { toPaise } = require('./money');

/**
 * Development-only seed script.
 * Requires SEED_USER_EMAIL & SEED_USER_PASSWORD (and optionally SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
 * so no hardcoded credentials are stored in source control.
 */
const seed = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Refusing to run seed script in production.');
    process.exit(1);
  }

  const userEmail = process.env.SEED_USER_EMAIL;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!userEmail || !userPassword) {
    console.error('❌ Set SEED_USER_EMAIL and SEED_USER_PASSWORD in backend/.env before seeding.');
    process.exit(1);
  }

  await connectDB();
  console.log('🌱 Starting development seed...');

  let user = await User.findOne({ email: userEmail.toLowerCase() });
  if (user) {
    await Promise.all([
      Transaction.deleteMany({ userId: user._id }),
      Budget.deleteMany({ userId: user._id }),
      LendingRecord.deleteMany({ userId: user._id }),
      Repayment.deleteMany({ userId: user._id }),
      Person.deleteMany({ userId: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);
  }

  user = await User.create({
    name: process.env.SEED_USER_NAME || 'ExpenseFlow User',
    email: userEmail.toLowerCase(),
    password: userPassword,
    role: 'user',
  });

  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    const existingAdmin = await User.findOne({ email: process.env.SEED_ADMIN_EMAIL.toLowerCase() });
    if (!existingAdmin) {
      await User.create({
        name: 'Admin',
        email: process.env.SEED_ADMIN_EMAIL.toLowerCase(),
        password: process.env.SEED_ADMIN_PASSWORD,
        role: 'admin',
      });
    }
  }

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  const txSeeds = [
    { type: 'income', amount: 45000, category: 'Salary', description: 'Monthly Salary', source: 'Employer', day: 1, paymentMethod: 'Bank Transfer' },
    { type: 'income', amount: 8000, category: 'Freelancing', description: 'UI Consulting', source: 'Client', day: 10, paymentMethod: 'UPI' },
    { type: 'expense', amount: 12000, category: 'Accommodation', description: 'Monthly Rent', merchant: 'Landlord', day: 2, paymentMethod: 'Bank Transfer' },
    { type: 'expense', amount: 2400, category: 'Groceries', description: 'Weekly Groceries', merchant: 'BigBasket', day: 4, paymentMethod: 'UPI' },
    { type: 'expense', amount: 850, category: 'Food', description: 'Lunch with friends', merchant: 'Cafe', day: 6, paymentMethod: 'UPI' },
    { type: 'expense', amount: 650, category: 'Transportation', description: 'Metro & Auto', merchant: 'Metro', day: 8, paymentMethod: 'UPI' },
    { type: 'expense', amount: 499, category: 'Subscriptions', description: 'Cloud & Music', merchant: 'Spotify', day: 9, paymentMethod: 'Debit Card' },
  ];

  await Transaction.insertMany(
    txSeeds.map((t) => ({
      userId: user._id,
      type: t.type,
      amountPaise: toPaise(t.amount),
      amount: t.amount,
      category: t.category,
      description: t.description,
      merchant: t.merchant || '',
      source: t.source || '',
      date: new Date(y, m, Math.min(t.day, now.getDate())),
      paymentMethod: t.paymentMethod,
    }))
  );

  await Budget.insertMany([
    { userId: user._id, category: 'Overall', isOverall: true, amountPaise: toPaise(25000), amount: 25000, month: m + 1, year: y },
    { userId: user._id, category: 'Food', isOverall: false, amountPaise: toPaise(4000), amount: 4000, month: m + 1, year: y },
    { userId: user._id, category: 'Groceries', isOverall: false, amountPaise: toPaise(5000), amount: 5000, month: m + 1, year: y },
  ]);

  const rahul = await Person.create({ userId: user._id, name: 'Rahul', phone: '9876543210', notes: 'College friend' });
  await LendingRecord.create({
    userId: user._id,
    personId: rahul._id,
    amountPaise: toPaise(2000),
    amount: 2000,
    date: new Date(y, m, Math.max(1, now.getDate() - 3)),
    paymentMethod: 'UPI',
    purpose: 'Trip split',
  });
  await Repayment.create({
    userId: user._id,
    personId: rahul._id,
    direction: 'receivable',
    amountPaise: toPaise(700),
    amount: 700,
    date: now,
    paymentMethod: 'UPI',
    notes: 'Partial UPI return',
  });

  console.log('✅ Development seed complete.');
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
