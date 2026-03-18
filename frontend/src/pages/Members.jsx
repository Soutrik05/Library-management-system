import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, Users, X } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const emptyForm = { name: '', email: '', phone: '', address: '', password: 'member123' };

const MemberModal = ({ member, onClose, onSave }) => {
  const [form, setForm] = useState(member ? { name: member.name, email: member.email, phone: member.phone || '', address: member.address || '' } : { ...emptyForm });
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (member) {
        await api.put(`/members/${member.id}`, form);
        toast.success('Member updated');
      } else {
        const res = await api.post('/auth/register-member', form);
        toast.success(`Member added · Default password: ${res.data.default_password}`);
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save member');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{member ? 'Edit Member' : 'Add New Member'}</div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Full Name *</label>
                <input className="form-input" name="name" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-input" type="email" name="email" value={form.email} onChange={handleChange} required disabled={!!member} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" name="phone" value={form.phone} onChange={handleChange} />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Address</label>
                <textarea className="form-input" name="address" value={form.address} onChange={handleChange} rows={2} />
              </div>
              {!member && (
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Initial Password</label>
                  <input className="form-input" name="password" value={form.password} onChange={handleChange} />
                  <div className="text-muted text-sm mt-1">Share this with the member so they can log in.</div>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : member ? 'Save Changes' : 'Add Member'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Members = () => {
  const [members, setMembers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const fetchMembers = useCallback(() => {
    setLoading(true);
    api.get('/members/', { params: { search, page, per_page: 10 } })
      .then(res => { setMembers(res.data.members); setTotal(res.data.total); setPages(res.data.pages); })
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const handleDelete = async () => {
    try {
      await api.delete(`/members/${deleteId}`);
      toast.success('Member deleted');
      setDeleteId(null);
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const toggleActive = async (m) => {
    try {
      await api.put(`/members/${m.id}`, { is_active: m.is_active ? 0 : 1 });
      toast.success(`Member ${m.is_active ? 'deactivated' : 'activated'}`);
      fetchMembers();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Members</div>
          <div className="page-subtitle">{total} registered members</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('add')}><Plus size={15} />Add Member</button>
      </div>

      <div className="search-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input className="form-input" placeholder="Search by name, email, or member ID…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div className="empty-state"><p>Loading members…</p></div>
        ) : members.length === 0 ? (
          <div className="empty-state"><Users size={36} /><h3>No members found</h3><p>Add your first member to get started</p></div>
        ) : (
          <table>
            <thead>
              <tr><th>Name</th><th>Member ID</th><th>Email</th><th>Active Books</th><th>Joined</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{m.name}</div>
                    <div className="text-muted text-sm">{m.phone || '—'}</div>
                  </td>
                  <td><span className="badge badge-gray">{m.member_id}</span></td>
                  <td className="text-muted">{m.email}</td>
                  <td>{m.active_books > 0 ? <span className="badge badge-blue">{m.active_books}</span> : '0'}</td>
                  <td className="text-muted">{format(new Date(m.created_at), 'dd MMM yyyy')}</td>
                  <td>
                    <span className={`badge ${m.is_active ? 'badge-green' : 'badge-red'}`}>
                      {m.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setModal(m)}><Edit2 size={13} /></button>
                      <button className="btn btn-secondary btn-sm" onClick={() => toggleActive(m)} title={m.is_active ? 'Deactivate' : 'Activate'}>
                        {m.is_active ? '🔒' : '✅'}
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(m.id)}><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Page {page} of {pages}</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}

      {(modal === 'add' || (modal && modal.id)) && (
        <MemberModal member={modal === 'add' ? null : modal} onClose={() => setModal(null)} onSave={() => { setModal(null); fetchMembers(); }} />
      )}

      {deleteId && (
        <div className="modal-backdrop" onClick={() => setDeleteId(null)}>
          <div className="modal" style={{ width: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><div className="modal-title">Delete Member</div></div>
            <div className="modal-body"><p>This will permanently delete the member. This cannot be undone.</p></div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Members;
