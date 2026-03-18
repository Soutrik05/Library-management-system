import React, { useState, useEffect, useCallback } from 'react';
import { BookMarked, Search, Filter } from 'lucide-react';
import api from '../utils/api';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => {
  const map = { issued: 'badge-blue', returned: 'badge-green', overdue: 'badge-red' };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
};

const MyTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTxns = useCallback(() => {
    setLoading(true);
    api.get('/transactions/', { params: { search, status, page, per_page: 10 } })
      .then(res => { setTransactions(res.data.transactions); setTotal(res.data.total); setPages(res.data.pages); })
      .finally(() => setLoading(false));
  }, [search, status, page]);

  useEffect(() => { fetchTxns(); }, [fetchTxns]);

  const totalFine = transactions
    .filter(t => t.fine_amount > 0 && !t.fine_paid)
    .reduce((sum, t) => sum + t.fine_amount, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">My Transactions</div>
          <div className="page-subtitle">{total} total borrowing records</div>
        </div>
        {totalFine > 0 && (
          <div style={{ background: 'var(--danger-light)', border: '1px solid #fad4d0', borderRadius: 'var(--radius)', padding: '10px 16px', fontSize: 13.5, color: 'var(--danger)', fontWeight: 500 }}>
            Pending Fine: ₹{totalFine.toFixed(2)}
          </div>
        )}
      </div>

      <div className="search-bar">
        <div className="search-input-wrap" style={{ flex: 1 }}>
          <Search size={15} />
          <input className="form-input" placeholder="Search by book title…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="form-input form-select" style={{ width: 150 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="issued">Issued</option>
          <option value="returned">Returned</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <BookMarked size={36} />
            <h3>No transactions found</h3>
            <p>You haven't borrowed any books yet</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Book</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Return Date</th>
                <th>Fine</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id}>
                  <td className="text-muted text-sm">#{t.id}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{t.book_title}</div>
                    <div className="text-muted text-sm">{t.book_author}</div>
                  </td>
                  <td className="text-muted">{format(new Date(t.issue_date), 'dd MMM yyyy')}</td>
                  <td style={{ color: t.status === 'overdue' ? 'var(--danger)' : 'var(--text-muted)', fontWeight: t.status === 'overdue' ? 500 : 400 }}>
                    {format(new Date(t.due_date), 'dd MMM yyyy')}
                    {t.status === 'overdue' && <div style={{ fontSize: 11.5 }}>Overdue</div>}
                  </td>
                  <td className="text-muted">{t.return_date ? format(new Date(t.return_date), 'dd MMM yyyy') : '—'}</td>
                  <td>
                    {t.fine_amount > 0
                      ? <span style={{ color: t.fine_paid ? 'var(--accent)' : 'var(--danger)', fontWeight: 500 }}>
                          ₹{t.fine_amount} {t.fine_paid ? '(paid)' : '(unpaid)'}
                        </span>
                      : '—'}
                  </td>
                  <td><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Page {page} of {pages} · {total} records</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyTransactions;
