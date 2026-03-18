import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, BookOpen, X } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const emptyForm = { title: '', author: '', isbn: '', genre: '', publisher: '', year: '', total_copies: 1, description: '' };

const BookModal = ({ book, onClose, onSave }) => {
  const [form, setForm] = useState(book ? { ...book } : emptyForm);
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (book) {
        await api.put(`/books/${book.id}`, form);
        toast.success('Book updated');
      } else {
        await api.post('/books/', form);
        toast.success('Book added');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save book');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{book ? 'Edit Book' : 'Add New Book'}</div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Title *</label>
                <input className="form-input" name="title" value={form.title} onChange={handleChange} required placeholder="Book title" />
              </div>
              <div className="form-group">
                <label className="form-label">Author *</label>
                <input className="form-input" name="author" value={form.author} onChange={handleChange} required placeholder="Author name" />
              </div>
              <div className="form-group">
                <label className="form-label">ISBN *</label>
                <input className="form-input" name="isbn" value={form.isbn} onChange={handleChange} required placeholder="ISBN number" />
              </div>
              <div className="form-group">
                <label className="form-label">Genre</label>
                <input className="form-input" name="genre" value={form.genre} onChange={handleChange} placeholder="e.g. Fiction" />
              </div>
              <div className="form-group">
                <label className="form-label">Publisher</label>
                <input className="form-input" name="publisher" value={form.publisher} onChange={handleChange} placeholder="Publisher" />
              </div>
              <div className="form-group">
                <label className="form-label">Year</label>
                <input className="form-input" type="number" name="year" value={form.year} onChange={handleChange} placeholder="2024" />
              </div>
              <div className="form-group">
                <label className="form-label">Total Copies</label>
                <input className="form-input" type="number" name="total_copies" value={form.total_copies} onChange={handleChange} min={1} />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Description</label>
                <textarea className="form-input" name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Short description..." />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : book ? 'Save Changes' : 'Add Book'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Books = () => {
  const { isAdmin } = useAuth();
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | book object
  const [deleteId, setDeleteId] = useState(null);

  const fetchBooks = useCallback(() => {
    setLoading(true);
    api.get('/books/', { params: { search, page, per_page: 10 } })
      .then(res => { setBooks(res.data.books); setTotal(res.data.total); setPages(res.data.pages); })
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  const handleDelete = async () => {
    try {
      await api.delete(`/books/${deleteId}`);
      toast.success('Book deleted');
      setDeleteId(null);
      fetchBooks();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Books</div>
          <div className="page-subtitle">{total} books in library</div>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={() => setModal('add')}><Plus size={15} />Add Book</button>}
      </div>

      <div className="search-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input className="form-input" placeholder="Search by title, author, or ISBN…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div className="empty-state"><p>Loading books…</p></div>
        ) : books.length === 0 ? (
          <div className="empty-state"><BookOpen size={36} /><h3>No books found</h3><p>{isAdmin ? 'Add your first book to get started' : 'No books match your search'}</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Title & Author</th>
                <th>ISBN</th>
                <th>Genre</th>
                <th>Copies</th>
                <th>Available</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {books.map(book => (
                <tr key={book.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{book.title}</div>
                    <div className="text-muted text-sm">{book.author} {book.year ? `· ${book.year}` : ''}</div>
                  </td>
                  <td className="text-muted">{book.isbn}</td>
                  <td>{book.genre ? <span className="badge badge-gray">{book.genre}</span> : '—'}</td>
                  <td>{book.total_copies}</td>
                  <td>
                    <span className={`badge ${book.available_copies > 0 ? 'badge-green' : 'badge-red'}`}>
                      {book.available_copies}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal(book)}><Edit2 size={13} /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(book.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Page {page} of {pages} · {total} total</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}

      {(modal === 'add' || (modal && modal.id)) && (
        <BookModal book={modal === 'add' ? null : modal} onClose={() => setModal(null)} onSave={() => { setModal(null); fetchBooks(); }} />
      )}

      {deleteId && (
        <div className="modal-backdrop" onClick={() => setDeleteId(null)}>
          <div className="modal" style={{ width: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><div className="modal-title">Delete Book</div></div>
            <div className="modal-body"><p>Are you sure you want to delete this book? This cannot be undone.</p></div>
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

export default Books;
