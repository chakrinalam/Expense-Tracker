import { useState, useEffect } from 'react';
import {
  Users, ArrowLeftRight, TrendingUp, TrendingDown,
  Activity, Shield, ShieldCheck, Tag, Calendar, UserCheck
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, LineChart, Line, AreaChart, Area
} from 'recharts';
import { adminService } from '../services/services';
import { formatCurrency, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, analyticsRes] = await Promise.all([
        adminService.getStats(),
        adminService.getUsers(),
        adminService.getAnalytics(),
      ]);
      setStats(statsRes.data.data);
      setUsers(usersRes.data.data);
      setAnalytics(analyticsRes.data.data);
    } catch (err) {
      toast.error('Failed to load admin dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '10px 14px', fontSize: 13,
        }}>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>{label}</p>
          {payload.map((p) => (
            <p key={p.name} style={{ color: p.color }}>
              {p.name}: {p.name === 'New Users' ? p.value : formatCurrency(p.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ fontSize: 24, fontWeight: 800 }}>Admin Command Center</h2>
            <span style={{
              background: 'rgba(245,158,11,0.15)', color: '#d97706',
              fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
              display: 'inline-flex', alignItems: 'center', gap: 4
            }}>
              <Shield size={13} />
              SYSTEM LEVEL
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            System overview, global analytics, and registered user directory
          </p>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="summary-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Registered Users', value: stats?.totalUsers || 0, icon: Users, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
          { label: 'Global Transactions', value: stats?.totalTransactions || 0, icon: ArrowLeftRight, color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
          { label: 'Total System Inflow', value: formatCurrency(stats?.totalIncome), icon: TrendingUp, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'Total System Expenses', value: formatCurrency(stats?.totalExpenses), icon: TrendingDown, color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="summary-card">
            <div className="summary-icon" style={{ background: bg }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
                {loading ? '...' : value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Secondary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCheck size={22} color="#10b981" />
          </div>
          <div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Active Users (Last 24h)</p>
            <p style={{ fontSize: 20, fontWeight: 700 }}>{stats?.activeUsers ?? 0} active</p>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(245,158,11,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Tag size={22} color="#f59e0b" />
          </div>
          <div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Most Popular Category</p>
            <p style={{ fontSize: 20, fontWeight: 700 }}>{stats?.topExpenseCategory || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>
        {/* System Income vs Expense */}
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>System Volume (Income vs Expense)</h3>
          {loading ? (
            <div style={{ height: 240 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={analytics.slice(-6)} barSize={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" name="Income Flow" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expense Flow" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* User Growth */}
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>User Registrations Trend</h3>
          {loading ? (
            <div style={{ height: 240 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={analytics.slice(-6)}>
                <defs>
                  <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="users" name="New Users" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#userGrad)" dot={{ r: 4, fill: '#8b5cf6' }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>System Users Directory</h3>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{users.length} accounts found</span>
        </div>

        {loading ? (
          <div style={{ padding: 24 }}>
            {Array(5).fill(0).map((_, i) => (
              <div key={i} style={{ height: 40, marginBottom: 12 }} className="skeleton" />
            ))}
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Registered On</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%',
                          background: u.role === 'admin' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 13, fontWeight: 700, color: 'white',
                        }}>
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{u.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td>
                      <span style={{
                        padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                        background: u.role === 'admin' ? 'rgba(245,158,11,0.12)' : 'rgba(99,102,241,0.12)',
                        color: u.role === 'admin' ? '#d97706' : '#6366f1',
                      }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{formatDate(u.createdAt)}</td>
                    <td>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        fontSize: 12, color: '#10b981', fontWeight: 600
                      }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile View */}
            <div className="mobile-cards" style={{ padding: 16 }}>
              {users.map((u) => (
                <div key={u._id} style={{ background: 'var(--bg-secondary)', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontWeight: 600 }}>{u.name}</span>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                      background: u.role === 'admin' ? 'rgba(245,158,11,0.12)' : 'rgba(99,102,241,0.12)',
                      color: u.role === 'admin' ? '#d97706' : '#6366f1',
                    }}>
                      {u.role}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{u.email}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Joined {formatDate(u.createdAt)}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
