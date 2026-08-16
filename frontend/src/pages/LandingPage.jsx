import { Link } from 'react-router-dom';
import {
  Wallet, BarChart3, Shield, Zap, TrendingUp, PiggyBank,
  ArrowRight, CheckCircle2, Star, Cloud
} from 'lucide-react';

const features = [
  { icon: BarChart3, title: 'Smart Analytics', desc: 'Visualize your spending patterns with beautiful charts and detailed reports.', color: '#6366f1' },
  { icon: PiggyBank, title: 'Budget Tracking', desc: 'Set monthly budgets per category and get alerts before you overspend.', color: '#10b981' },
  { icon: Cloud, title: 'Cloud Synced', desc: 'Your data is securely stored on MongoDB Atlas and accessible from anywhere.', color: '#3b82f6' },
  { icon: Shield, title: 'Bank-Level Security', desc: 'JWT authentication and bcrypt password hashing keep your data safe.', color: '#f59e0b' },
  { icon: TrendingUp, title: 'Spending Trends', desc: 'Track daily, weekly and monthly spending trends with interactive line charts.', color: '#ec4899' },
  { icon: Zap, title: 'Lightning Fast', desc: 'Built with React + Vite for a blazing fast, smooth user experience.', color: '#8b5cf6' },
];

const highlights = [
  'Track income and expenses',
  'Category-based budgets',
  'Monthly financial reports',
  'Beautiful analytics charts',
  'Secure cloud storage',
  'Dark & light mode',
];

const LandingPage = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f1f5f9', fontFamily: 'Inter, sans-serif' }}>
      {/* Navbar */}
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 60px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        position: 'sticky', top: 0, background: 'rgba(15,23,42,0.9)',
        backdropFilter: 'blur(20px)', zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Wallet size={20} color="white" />
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, background: 'linear-gradient(135deg, #a5b4fc, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            ExpenseFlow
          </span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Link to="/login" style={{
            padding: '9px 20px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)',
            color: 'rgba(255,255,255,0.8)', textDecoration: 'none', fontSize: 14, fontWeight: 500,
            transition: 'all 0.2s',
          }}
            onMouseEnter={e => e.target.style.borderColor = 'rgba(255,255,255,0.4)'}
            onMouseLeave={e => e.target.style.borderColor = 'rgba(255,255,255,0.15)'}
          >
            Login
          </Link>
          <Link to="/register" style={{
            padding: '9px 20px', borderRadius: 10,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: 'white', textDecoration: 'none', fontSize: 14, fontWeight: 600,
            boxShadow: '0 4px 12px rgba(99,102,241,0.35)',
            transition: 'all 0.2s',
          }}>
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ padding: '100px 60px 80px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Background glow */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-60%)',
          width: 600, height: 400, background: 'radial-gradient(ellipse, rgba(99,102,241,0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px',
          background: 'rgba(99,102,241,0.15)', borderRadius: 20, border: '1px solid rgba(99,102,241,0.3)',
          marginBottom: 32, fontSize: 13, color: '#a5b4fc',
        }}>
          <Star size={14} fill="currentColor" />
          Cloud-Based Personal Finance Tracker
        </div>

        <h1 style={{
          fontSize: 'clamp(40px, 6vw, 72px)', fontWeight: 800, lineHeight: 1.1,
          background: 'linear-gradient(135deg, #f1f5f9 0%, #a5b4fc 50%, #c084fc 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: 24, letterSpacing: '-0.02em',
        }}>
          Take Control of<br />Your Money
        </h1>

        <p style={{
          fontSize: 18, color: 'rgba(241,245,249,0.6)', maxWidth: 520,
          margin: '0 auto 40px', lineHeight: 1.7,
        }}>
          Track expenses, manage budgets, and understand your spending with a simple cloud-based financial dashboard.
        </p>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '14px 28px', borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: 'white', textDecoration: 'none', fontSize: 16, fontWeight: 700,
            boxShadow: '0 8px 24px rgba(99,102,241,0.4)',
            transition: 'all 0.3s',
          }}>
            Get Started Free <ArrowRight size={18} />
          </Link>
          <Link to="/login" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '14px 28px', borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.15)',
            color: 'rgba(255,255,255,0.8)', textDecoration: 'none', fontSize: 16, fontWeight: 600,
            backdropFilter: 'blur(10px)', background: 'rgba(255,255,255,0.05)',
          }}>
            Sign In
          </Link>
        </div>

        {/* Hero stats */}
        <div style={{
          display: 'flex', gap: 40, justifyContent: 'center', marginTop: 64, flexWrap: 'wrap',
        }}>
          {[
            { label: 'Expense Categories', value: '11+' },
            { label: 'Income Sources', value: '6+' },
            { label: 'Chart Types', value: '4' },
            { label: 'Cloud Storage', value: '∞' },
          ].map(({ label, value }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#a5b4fc' }}>{value}</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 60px', background: 'rgba(255,255,255,0.02)' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <h2 style={{ fontSize: 40, fontWeight: 800, marginBottom: 16 }}>
            Everything you need to
            <span style={{ background: 'linear-gradient(135deg, #6366f1, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}> manage money</span>
          </h2>
          <p style={{ color: 'rgba(241,245,249,0.5)', fontSize: 16, maxWidth: 480, margin: '0 auto' }}>
            A complete financial management toolkit built for students, freelancers, and professionals.
          </p>
        </div>

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 20, maxWidth: 1100, margin: '0 auto',
        }}>
          {features.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="feature-card" style={{ cursor: 'default' }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: `${color}20`, display: 'flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: 16,
              }}>
                <Icon size={24} color={color} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{title}</h3>
              <p style={{ fontSize: 14, color: 'rgba(241,245,249,0.5)', lineHeight: 1.6 }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Highlights */}
      <section style={{ padding: '80px 60px' }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center',
        }}>
          <div>
            <h2 style={{ fontSize: 40, fontWeight: 800, marginBottom: 20, lineHeight: 1.2 }}>
              Your complete financial command center
            </h2>
            <p style={{ color: 'rgba(241,245,249,0.5)', fontSize: 16, marginBottom: 32, lineHeight: 1.7 }}>
              ExpenseFlow gives you a clear picture of where your money goes, helping you make smarter financial decisions every day.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {highlights.map((h) => (
                <div key={h} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <CheckCircle2 size={18} color="#10b981" fill="rgba(16,185,129,0.15)" />
                  <span style={{ fontSize: 15, color: 'rgba(241,245,249,0.8)' }}>{h}</span>
                </div>
              ))}
            </div>
            <Link to="/register" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 40,
              padding: '12px 24px', borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: 'white', textDecoration: 'none', fontSize: 15, fontWeight: 600,
              boxShadow: '0 4px 16px rgba(99,102,241,0.35)',
            }}>
              Start Tracking Now <ArrowRight size={16} />
            </Link>
          </div>

          {/* Mock dashboard preview */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: 20,
            border: '1px solid rgba(255,255,255,0.1)',
            padding: 24, overflow: 'hidden',
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              {[
                { label: 'Total Balance', value: '₹42,500', color: '#6366f1', bg: 'rgba(99,102,241,0.15)' },
                { label: 'Total Income', value: '₹65,000', color: '#10b981', bg: 'rgba(16,185,129,0.15)' },
                { label: 'Total Expenses', value: '₹22,500', color: '#ef4444', bg: 'rgba(239,68,68,0.15)' },
                { label: 'Budget Left', value: '₹7,500', color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
              ].map(({ label, value, color, bg }) => (
                <div key={label} style={{ background: bg, borderRadius: 12, padding: 16, border: `1px solid ${color}30` }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color }}>{value}</div>
                </div>
              ))}
            </div>
            {/* Mock bar chart */}
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 12 }}>Monthly Overview</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 80 }}>
                {[60, 45, 70, 55, 80, 40, 75, 65, 90, 50, 85, 70].map((h, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, height: '100%', alignItems: 'stretch', justifyContent: 'flex-end' }}>
                    <div style={{ height: `${h * 0.5}%`, background: 'rgba(16,185,129,0.6)', borderRadius: '2px 2px 0 0', minHeight: 4 }} />
                    <div style={{ height: `${h * 0.3}%`, background: 'rgba(239,68,68,0.6)', borderRadius: '2px 2px 0 0', minHeight: 2 }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 60px', textAlign: 'center' }}>
        <div style={{
          maxWidth: 600, margin: '0 auto',
          background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))',
          borderRadius: 24, padding: '60px 40px',
          border: '1px solid rgba(99,102,241,0.3)',
        }}>
          <Wallet size={48} color="#a5b4fc" style={{ marginBottom: 20 }} />
          <h2 style={{ fontSize: 36, fontWeight: 800, marginBottom: 16 }}>
            Ready to take control?
          </h2>
          <p style={{ color: 'rgba(241,245,249,0.6)', fontSize: 16, marginBottom: 32 }}>
            Join thousands of users who track their finances smarter with ExpenseFlow.
          </p>
          <Link to="/register" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '14px 32px', borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: 'white', textDecoration: 'none', fontSize: 16, fontWeight: 700,
            boxShadow: '0 8px 24px rgba(99,102,241,0.4)',
          }}>
            Create Free Account <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '32px 60px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        color: 'rgba(255,255,255,0.3)', fontSize: 13, flexWrap: 'wrap', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Wallet size={16} color="#6366f1" />
          <strong style={{ color: 'rgba(255,255,255,0.6)' }}>ExpenseFlow</strong>
          — Cloud-Based Personal Expense Tracker
        </div>
        <div>Built with React, Node.js & MongoDB Atlas</div>
      </footer>
    </div>
  );
};

export default LandingPage;
