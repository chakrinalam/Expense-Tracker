// Format currency in INR
export const formatCurrency = (amount, compact = false) => {
  if (amount === undefined || amount === null) return '₹0';
  const num = parseFloat(amount);
  if (compact && num >= 100000) {
    return `₹${(num / 100000).toFixed(1)}L`;
  }
  if (compact && num >= 1000) {
    return `₹${(num / 1000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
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
    Transportation: '#3b82f6',
    Shopping: '#8b5cf6',
    Entertainment: '#ec4899',
    Bills: '#ef4444',
    Education: '#06b6d4',
    Health: '#10b981',
    Travel: '#f97316',
    Groceries: '#84cc16',
    Rent: '#6366f1',
    Salary: '#10b981',
    Freelance: '#3b82f6',
    Business: '#8b5cf6',
    Investment: '#f59e0b',
    Gift: '#ec4899',
    Other: '#94a3b8',
  };
  return colors[category] || '#94a3b8';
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
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return months[month - 1];
};
