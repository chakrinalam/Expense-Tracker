import { Link } from 'react-router-dom';
import {
  Wallet, BarChart3, Shield, Users, PiggyBank,
  ArrowRight, CheckCircle2, Smartphone, Repeat
} from 'lucide-react';

const features = [
  { icon: Users, title: 'People & Lending Tracker', desc: 'Track money lent and borrowed per person with partial repayments and an audit trail.', color: '#0284c7' },
  { icon: PiggyBank, title: 'Monthly Budgets', desc: 'Set overall and category budgets with 80% warning and 100% exceeded alerts.', color: '#10b981' },
  { icon: BarChart3, title: 'Rich Analytics', desc: 'Interactive Recharts insights for spending, savings, income, and lending trends.', color: '#6366f1' },
  { icon: Repeat, title: 'Recurring Automation', desc: 'Schedule daily, weekly, monthly, or yearly bills and allowances without duplicates.', color: '#8b5cf6' },
  { icon: Smartphone, title: 'Android PWA & Offline', desc: 'Install on Android Chrome and record offline drafts that auto-sync when online.', color: '#f59e0b' },
  { icon: Shield, title: 'Strict Isolation & Security', desc: 'JWT auth, bcrypt hashing, Zod validation, and user-isolated financial data.', color: '#ec4899' },
];

const highlights = [
  'Separate personal spending from lending & borrowing',
  'Exact INR (₹) formatting with paise-level accuracy',
  'Partial repayments & settle-up tracking per person',
  'CSV & PDF financial report exports',
  'Offline transaction drafts with auto-sync',
  'Dark & light mode with mobile bottom navigation',
];

const LandingPage = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f1f5f9', fontFamily: 'Inter, sans-serif' }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 24px', maxWidth: 1240, margin: '0 auto',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Wallet size={20} color="white" />
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: '#f8fafc' }}>ExpenseFlow</span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Link to="/login" style={{
            padding: '8px 16px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.18)',
            color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontSize: 14, fontWeight: 500,
          }}>
            Login
          </Link>
          <Link to="/register" style={{
            padding: '8px 16px', borderRadius: 10,
            background: '#4f46e5', color: 'white', textDecoration: 'none', fontSize: 14, fontWeight: 600,
          }}>
            Get Started
          </Link>
        </div>
      </nav>

      <section style={{ padding: '72px 24px 64px', textAlign: 'center', maxWidth: 960, margin: '0 auto' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 14px',
          background: 'rgba(79,70,229,0.18)', borderRadius: 20, border: '1px solid rgba(129,140,248,0.3)',
          marginBottom: 24, fontSize: 13, color: '#c7d2fe',
        }}>
          Personal Finance, Budgets &amp; People Lending Tracker
        </div>

        <h1 style={{
          fontSize: 'clamp(34px, 6vw, 64px)', fontWeight: 800, lineHeight: 1.1,
          marginBottom: 20, letterSpacing: '-0.02em', color: '#f8fafc',
        }}>
          Take Complete Control of<br />Your Money
        </h1>

        <p style={{
          fontSize: 17, color: 'rgba(241,245,249,0.68)', maxWidth: 580,
          margin: '0 auto 32px', lineHeight: 1.7,
        }}>
          Track daily expenses, income, monthly budgets, recurring bills, and money lent or borrowed with people — built for desktop and Android PWA.
        </p>

        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '13px 26px', borderRadius: 12, background: '#4f46e5',
            color: 'white', textDecoration: 'none', fontSize: 15, fontWeight: 700,
          }}>
            Create Free Account <ArrowRight size={18} />
          </Link>
          <Link to="/login" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '13px 26px', borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.2)',
            color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontSize: 15, fontWeight: 600,
          }}>
            Sign In
          </Link>
        </div>
      </section>

      <section style={{ padding: '48px 24px', maxWidth: 1140, margin: '0 auto' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
          gap: 18,
        }}>
          {features.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="feature-card">
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: `${color}22`, display: 'flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: 14,
              }}>
                <Icon size={22} color={color} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{title}</h3>
              <p style={{ fontSize: 14, color: 'rgba(241,245,249,0.62)', lineHeight: 1.6 }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: '48px 24px 80px', maxWidth: 1140, margin: '0 auto' }}>
        <div className="responsive-2col" style={{ alignItems: 'center', gap: 40 }}>
          <div>
            <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 16, lineHeight: 1.2 }}>
              Built for real-world daily accounting
            </h2>
            <p style={{ color: 'rgba(241,245,249,0.62)', fontSize: 15, marginBottom: 24, lineHeight: 1.7 }}>
              Money lent to a friend isn&apos;t an expense, and borrowed money isn&apos;t income. ExpenseFlow tracks them accurately so your available balance is always right.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {highlights.map((h) => (
                <div key={h} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={17} color="#10b981" />
                  <span style={{ fontSize: 14, color: 'rgba(241,245,249,0.85)' }}>{h}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: 20,
            border: '1px solid rgba(255,255,255,0.1)', padding: 24,
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                { label: 'Available Balance', value: '₹42,500', color: '#818cf8' },
                { label: 'Monthly Income', value: '₹65,000', color: '#34d399' },
                { label: 'Monthly Expenses', value: '₹21,200', color: '#f87171' },
                { label: 'To Collect (Rahul)', value: '₹1,300', color: '#38bdf8' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer style={{
        padding: '24px', borderTop: '1px solid rgba(255,255,255,0.08)',
        textAlign: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 13,
      }}>
        ExpenseFlow — Personal Finance &amp; Money Tracker
      </footer>
    </div>
  );
};

export default LandingPage;
