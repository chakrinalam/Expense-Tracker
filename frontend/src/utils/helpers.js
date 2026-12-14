export const EXPENSE_CATEGORIES = [
  'Food',
  'Groceries',
  'Transportation',
  'Fuel',
  'Shopping',
  'Education',
  'Entertainment',
  'Accommodation',
  'Healthcare',
  'Subscriptions',
  'Personal care',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Family allowance',
  'Salary',
  'Internship',
  'Freelancing',
  'Refunds',
  'Other income',
];

export const PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Debit Card',
  'Bank Transfer',
  'Credit Card',
  'Other',
];

// Local YYYY-MM-DD without UTC midnight shift
export const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Format currency in INR using Indian numbering system
export const formatCurrency = (amount, compact = false) => {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) return '₹0';
  const num = Number(amount);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (compact && abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
  }
  if (compact && abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  }
  if (compact && abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }

  const hasDecimals = Math.round(abs * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
};

// Safe INR formatting for standard jsPDF Helvetica fonts
export const formatPdfINR = (amount) => {
  const num = Number(amount || 0);
  const hasDecimals = Math.round(Math.abs(num) * 100) % 100 !== 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
  return `Rs. ${formatted}`;
};

// Format date
export const formatDate = (date) => {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Short format date for charts
export const formatShortDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};

// Get greeting based on time
export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

// Get color for category
export const getCategoryColor = (category) => {
  const colors = {
    Food: '#f59e0b',
    Groceries: '#84cc16',
    Transportation: '#3b82f6',
    Fuel: '#0ea5e9',
    Shopping: '#8b5cf6',
    Education: '#06b6d4',
    Entertainment: '#ec4899',
    Accommodation: '#6366f1',
    Healthcare: '#10b981',
    Subscriptions: '#a855f7',
    'Personal care': '#f43f5e',
    Bills: '#ef4444',
    Health: '#10b981',
    Travel: '#f97316',
    Rent: '#6366f1',
    'Family allowance': '#14b8a6',
    Salary: '#10b981',
    Internship: '#3b82f6',
    Freelancing: '#6366f1',
    Freelance: '#6366f1',
    Refunds: '#06b6d4',
    'Other income': '#22c55e',
    Business: '#8b5cf6',
    Investment: '#f59e0b',
    Gift: '#ec4899',
    Overall: '#4f46e5',
    Other: '#94a3b8',
  };
  return colors[category] || '#64748b';
};

// Get progress bar color based on percentage
export const getProgressColor = (percentage) => {
  if (percentage >= 100) return '#ef4444';
  if (percentage >= 80) return '#f59e0b';
  if (percentage >= 60) return '#3b82f6';
  return '#10b981';
};

// Truncate text
export const truncate = (str, n = 30) => {
  if (!str) return '';
  return str.length > n ? str.substring(0, n) + '...' : str;
};

// Get current month/year
export const getCurrentMonthYear = () => {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
};

// Format month name
export const getMonthName = (month) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return months[month - 1] || '';
};
