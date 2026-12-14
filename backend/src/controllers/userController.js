const User = require('../models/User');
const { serializeUser } = require('./authController');

// @desc    Get user profile
// @route   GET /api/users/profile
const getProfile = async (req, res) => {
  res.json({
    success: true,
    data: serializeUser(req.user),
  });
};

// @desc    Update user profile
// @route   PUT /api/users/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, customExpenseCategories, customIncomeCategories } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (email && email.toLowerCase() !== user.email) {
      const normalized = email.toLowerCase();
      const existing = await User.findOne({ email: normalized });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      user.email = normalized;
    }

    if (name) user.name = name.trim();
    if (Array.isArray(customExpenseCategories)) {
      user.customExpenseCategories = [...new Set(customExpenseCategories.map((c) => c.trim()).filter(Boolean))];
    }
    if (Array.isArray(customIncomeCategories)) {
      user.customIncomeCategories = [...new Set(customIncomeCategories.map((c) => c.trim()).filter(Boolean))];
    }

    await user.save();

    res.json({
      success: true,
      data: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/users/password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile, changePassword };
