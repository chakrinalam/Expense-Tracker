import { NavLink } from 'react-router-dom';
import { Home, ArrowLeftRight, Users, PiggyBank, User } from 'lucide-react';

const items = [
  { to: '/dashboard', icon: Home, label: 'Home' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { to: '/people', icon: Users, label: 'People' },
  { to: '/budgets', icon: PiggyBank, label: 'Budgets' },
  { to: '/profile', icon: User, label: 'Profile' },
];

const MobileBottomNav = () => {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      {items.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
        >
          <Icon size={20} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileBottomNav;
