require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startRecurringScheduler } = require('./services/recurringService');

const startServer = async () => {
  await connectDB();
  startRecurringScheduler();

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 ExpenseFlow API running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

startServer().catch((err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});

module.exports = app;
