import React, { useState, useEffect } from 'react';
import { BookOpen, Users, AlertCircle, ArrowLeftRight, TrendingUp, DollarSign, RotateCcw, BookMarked } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => {
  const map = { issued: 'badge-blue', returned: 'badge-green', overdue: 'badge-red' };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isAdmin, user } = useAuth();

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(res => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="empty-state"><p>Loading dashboard…</p></div>;

  if (!stats) return null;

  if (isAdmin) {
    const cards = [
      { label: 'Total Books', value: stats.total_books, icon: BookOpen, color: '#e8f5ee', iconColor: 'var(--accent)' },
      { label: 'Active Members', value: stats.total_members, icon: Users, color: '#eff4ff', iconColor: 'var(--info)' },
      { label: 'Books Issued', value: stats.issued_books, icon: BookMarked, color: '#fef9ee', iconColor: 'var(--warning)' },
      { label: 'Overdue', value: stats.overdue_books, icon: AlertCircle, color: '#fdf2f1', iconColor: 'var(--danger)' },
      { label: 'Returned Today', value: stats.returned_today, icon: RotateCcw, color: '#f0f9ff', iconColor: '#0284c7' },
      { label: 'Pending Fines (₹)', value: stats.pending_fine, icon: DollarSign, color: '#fdf2f1', iconColor: 'var(--danger)' },
    ];

    return (
      <div>
        <div className="page-header">
          <div>
            <div className="page-title">Dashboard</div>
            <div className="page-subtitle">Library overview — {format(new Date(), 'MMMM d, yyyy')}</div>
          </div>
        </div>

        <div className="stats-grid">
          {cards.map(c => (
            <div className="stat-card" key={c.label}>
              <div className="stat-icon" style={{ background: c.color }}>
                <c.icon size={17} color={c.iconColor} />
              </div>
              <div className="stat-label">{c.label}</div>
              <div className="stat-value">{c.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div className="card">
            <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Recent Transactions</div>
            {stats.recent_transactions.length === 0
              ? <div className="text-muted text-sm">No transactions yet</div>
              : stats.recent_transactions.map(t => (
                <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 500 }}>{t.book_title}</div>
                    <div className="text-muted text-sm">{t.member_name}</div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))
            }
          </div>

          <div className="card">
            <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={15} /> Popular Books
            </div>
            {stats.popular_books.length === 0
              ? <div className="text-muted text-sm">No data yet</div>
              : stats.popular_books.map((b, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 500 }}>{b.title}</div>
                    <div className="text-muted text-sm">{b.author}</div>
                  </div>
                  <span className="badge badge-green">{b.borrow_count} borrows</span>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    );
  }

  // Member dashboard
  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">My Dashboard</div>
          <div className="page-subtitle">Welcome back, {user.name}</div>
        </div>
      </div>
      <div className="stats-grid">
        {[
          { label: 'Books Borrowed', value: stats.total_borrowed, icon: BookOpen, color: '#e8f5ee', iconColor: 'var(--accent)' },
          { label: 'Currently Issued', value: stats.active_books, icon: BookMarked, color: '#eff4ff', iconColor: 'var(--info)' },
          { label: 'Overdue', value: stats.overdue_books, icon: AlertCircle, color: '#fdf2f1', iconColor: 'var(--danger)' },
          { label: 'Pending Fine (₹)', value: stats.pending_fine, icon: DollarSign, color: '#fef9ee', iconColor: 'var(--warning)' },
        ].map(c => (
          <div className="stat-card" key={c.label}>
            <div className="stat-icon" style={{ background: c.color }}><c.icon size={17} color={c.iconColor} /></div>
            <div className="stat-label">{c.label}</div>
            <div className="stat-value">{c.value}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Currently Borrowed Books</div>
        {stats.current_books.length === 0
          ? <div className="empty-state"><BookOpen size={32} /><h3>No books borrowed</h3><p>Visit the Books page to see available titles</p></div>
          : <div className="table-wrapper" style={{ border: 'none' }}>
            <table>
              <thead><tr><th>Title</th><th>Author</th><th>Due Date</th><th>Status</th></tr></thead>
              <tbody>
                {stats.current_books.map(b => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 500 }}>{b.title}</td>
                    <td className="text-muted">{b.author}</td>
                    <td>{format(new Date(b.due_date), 'dd MMM yyyy')}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  );
};

export default Dashboard;
