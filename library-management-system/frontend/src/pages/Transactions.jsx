import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, RotateCcw, ArrowLeftRight, X, Filter } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => {
  const map = { issued: 'badge-blue', returned: 'badge-green', overdue: 'badge-red' };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
};

// Issue Book Modal
const IssueModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({ book_id: '', member_id: '', loan_days: 14, notes: '' });
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [bookSearch, setBookSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (bookSearch.length >= 1) {
      api.get('/books/', { params: { search: bookSearch, per_page: 8 } })
        .then(res => setBooks(res.data.books));
    }
  }, [bookSearch]);

  useEffect(() => {
    if (memberSearch.length >= 1) {
      api.get('/members/', { params: { search: memberSearch, per_page: 8 } })
        .then(res => setMembers(res.data.members));
    }
  }, [memberSearch]);

  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBook || !selectedMember) {
      toast.error('Please select a book and a member');
      return;
    }
    setLoading(true);
    try {
      await api.post('/transactions/issue', {
        book_id: selectedBook.id,
        member_id: selectedMember.id,
        loan_days: Number(form.loan_days),
        notes: form.notes
      });
      toast.success('Book issued successfully');
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to issue book');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Issue Book</div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">

            {/* Book selector */}
            <div className="form-group">
              <label className="form-label">Search & Select Book *</label>
              {selectedBook ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 13px', border: '1px solid var(--accent)', borderRadius: 'var(--radius)', background: 'var(--accent-light)' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13.5 }}>{selectedBook.title}</div>
                    <div className="text-muted text-sm">{selectedBook.author} · {selectedBook.available_copies} copies available</div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSelectedBook(null); setBookSearch(''); setBooks([]); }}><X size={12} /></button>
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <input className="form-input" placeholder="Type book title or author…"
                    value={bookSearch} onChange={e => setBookSearch(e.target.value)} autoFocus />
                  {books.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow)', zIndex: 10, maxHeight: 200, overflowY: 'auto' }}>
                      {books.map(b => (
                        <div key={b.id} onClick={() => { setSelectedBook(b); setBookSearch(''); setBooks([]); }}
                          style={{ padding: '10px 13px', cursor: 'pointer', borderBottom: '1px solid var(--border-light)', opacity: b.available_copies === 0 ? 0.4 : 1 }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                          onMouseLeave={e => e.currentTarget.style.background = ''}>
                          <div style={{ fontWeight: 500, fontSize: 13.5 }}>{b.title}</div>
                          <div className="text-muted text-sm">{b.author} · {b.available_copies > 0 ? `${b.available_copies} available` : 'Not available'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Member selector */}
            <div className="form-group">
              <label className="form-label">Search & Select Member *</label>
              {selectedMember ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 13px', border: '1px solid var(--accent)', borderRadius: 'var(--radius)', background: 'var(--accent-light)' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13.5 }}>{selectedMember.name}</div>
                    <div className="text-muted text-sm">{selectedMember.member_id} · {selectedMember.email}</div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSelectedMember(null); setMemberSearch(''); setMembers([]); }}><X size={12} /></button>
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <input className="form-input" placeholder="Type member name or ID…"
                    value={memberSearch} onChange={e => setMemberSearch(e.target.value)} />
                  {members.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow)', zIndex: 10, maxHeight: 200, overflowY: 'auto' }}>
                      {members.map(m => (
                        <div key={m.id} onClick={() => { setSelectedMember(m); setMemberSearch(''); setMembers([]); }}
                          style={{ padding: '10px 13px', cursor: 'pointer', borderBottom: '1px solid var(--border-light)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                          onMouseLeave={e => e.currentTarget.style.background = ''}>
                          <div style={{ fontWeight: 500, fontSize: 13.5 }}>{m.name}</div>
                          <div className="text-muted text-sm">{m.member_id} · {m.email}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Loan Duration (days)</label>
                <input className="form-input" type="number" min={1} max={90}
                  value={form.loan_days} onChange={e => setForm(f => ({ ...f, loan_days: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input className="form-input" placeholder="Optional note…"
                  value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Issuing…' : 'Issue Book'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Return Book Modal
const ReturnModal = ({ transaction, onClose, onSave }) => {
  const [finePaid, setFinePaid] = useState(false);
  const [loading, setLoading] = useState(false);
  const isOverdue = transaction.status === 'overdue';
  const dueDate = new Date(transaction.due_date);
  const now = new Date();
  const daysLate = isOverdue ? Math.max(0, Math.floor((now - dueDate) / 86400000)) : 0;
  const estimatedFine = daysLate * 2;

  const handleReturn = async () => {
    setLoading(true);
    try {
      const res = await api.put(`/transactions/return/${transaction.id}`, { fine_paid: finePaid });
      toast.success(`Book returned${res.data.fine > 0 ? ` · Fine: ₹${res.data.fine}` : ''}`);
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to return book');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ width: 460 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Return Book</div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="modal-body">
          <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: 18 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{transaction.book_title}</div>
            <div className="text-muted text-sm">Member: {transaction.member_name} ({transaction.member_code})</div>
            <div className="text-muted text-sm">Issued: {format(new Date(transaction.issue_date), 'dd MMM yyyy')}</div>
            <div className="text-muted text-sm">Due: {format(new Date(transaction.due_date), 'dd MMM yyyy')}</div>
          </div>
          {isOverdue && (
            <div style={{ background: 'var(--danger-light)', border: '1px solid #fad4d0', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: 16 }}>
              <div style={{ fontWeight: 600, color: 'var(--danger)', fontSize: 13.5 }}>⚠ Overdue by {daysLate} day{daysLate !== 1 ? 's' : ''}</div>
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>Estimated fine: ₹{estimatedFine} (₹2/day)</div>
            </div>
          )}
          {isOverdue && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
              <input type="checkbox" checked={finePaid} onChange={e => setFinePaid(e.target.checked)} style={{ width: 16, height: 16 }} />
              Mark fine as paid
            </label>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleReturn} disabled={loading}>{loading ? 'Processing…' : 'Confirm Return'}</button>
        </div>
      </div>
    </div>
  );
};

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [showIssue, setShowIssue] = useState(false);
  const [returnTxn, setReturnTxn] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const fetchTxns = useCallback(() => {
    setLoading(true);
    api.get('/transactions/', { params: { search, status, page, per_page: 10, date_from: dateFrom, date_to: dateTo } })
      .then(res => { setTransactions(res.data.transactions); setTotal(res.data.total); setPages(res.data.pages); })
      .finally(() => setLoading(false));
  }, [search, status, page, dateFrom, dateTo]);

  useEffect(() => { fetchTxns(); }, [fetchTxns]);

  const clearFilters = () => { setStatus(''); setDateFrom(''); setDateTo(''); setSearch(''); setPage(1); };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Transactions</div>
          <div className="page-subtitle">{total} total records</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => setShowFilters(f => !f)}><Filter size={15} />Filters</button>
          <button className="btn btn-primary" onClick={() => setShowIssue(true)}><Plus size={15} />Issue Book</button>
        </div>
      </div>

      <div className="search-bar">
        <div className="search-input-wrap" style={{ flex: 1 }}>
          <Search size={15} />
          <input className="form-input" placeholder="Search by book title, member name or ID…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="form-input form-select" style={{ width: 150 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="issued">Issued</option>
          <option value="returned">Returned</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {showFilters && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ margin: 0, flex: 1, minWidth: 160 }}>
              <label className="form-label">From Date</label>
              <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="form-group" style={{ margin: 0, flex: 1, minWidth: 160 }}>
              <label className="form-label">To Date</label>
              <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <button className="btn btn-secondary" onClick={clearFilters}>Clear All</button>
          </div>
        </div>
      )}

      <div className="table-wrapper">
        {loading ? (
          <div className="empty-state"><p>Loading transactions…</p></div>
        ) : transactions.length === 0 ? (
          <div className="empty-state"><ArrowLeftRight size={36} /><h3>No transactions found</h3><p>Issue a book to get started</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Book</th>
                <th>Member</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Return Date</th>
                <th>Fine</th>
                <th>Status</th>
                <th>Action</th>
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
                  <td>
                    <div style={{ fontWeight: 500 }}>{t.member_name}</div>
                    <div className="text-muted text-sm">{t.member_code}</div>
                  </td>
                  <td className="text-muted">{format(new Date(t.issue_date), 'dd MMM yyyy')}</td>
                  <td className="text-muted">{format(new Date(t.due_date), 'dd MMM yyyy')}</td>
                  <td className="text-muted">{t.return_date ? format(new Date(t.return_date), 'dd MMM yyyy') : '—'}</td>
                  <td>
                    {t.fine_amount > 0
                      ? <span style={{ color: t.fine_paid ? 'var(--accent)' : 'var(--danger)', fontWeight: 500 }}>
                        ₹{t.fine_amount} {t.fine_paid ? '✓' : ''}
                      </span>
                      : '—'}
                  </td>
                  <td><StatusBadge status={t.status} /></td>
                  <td>
                    {(t.status === 'issued' || t.status === 'overdue') && (
                      <button className="btn btn-secondary btn-sm" onClick={() => setReturnTxn(t)}>
                        <RotateCcw size={13} /> Return
                      </button>
                    )}
                  </td>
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

      {showIssue && <IssueModal onClose={() => setShowIssue(false)} onSave={() => { setShowIssue(false); fetchTxns(); }} />}
      {returnTxn && <ReturnModal transaction={returnTxn} onClose={() => setReturnTxn(null)} onSave={() => { setReturnTxn(null); fetchTxns(); }} />}
    </div>
  );
};

export default Transactions;
