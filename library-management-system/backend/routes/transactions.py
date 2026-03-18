from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import get_db
from datetime import datetime, timedelta

transactions_bp = Blueprint('transactions', __name__)

FINE_PER_DAY = 2.0  # ₹2 per day fine
DEFAULT_LOAN_DAYS = 14


def is_admin(user_id, db):
    user = db.execute('SELECT role FROM users WHERE id = ?', (user_id,)).fetchone()
    return user and user['role'] == 'admin'


def compute_fine(due_date_str, return_date_str=None):
    due = datetime.strptime(due_date_str[:19], '%Y-%m-%d %H:%M:%S')
    check = datetime.strptime(return_date_str[:19], '%Y-%m-%d %H:%M:%S') if return_date_str else datetime.utcnow()
    if check > due:
        days_late = (check - due).days
        return round(days_late * FINE_PER_DAY, 2)
    return 0.0


@transactions_bp.route('/issue', methods=['POST'])
@jwt_required()
def issue_book():
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()
    book_id = data.get('book_id')
    member_id = data.get('member_id')
    loan_days = int(data.get('loan_days', DEFAULT_LOAN_DAYS))
    notes = data.get('notes', '')

    if not book_id or not member_id:
        db.close()
        return jsonify({'error': 'Book ID and Member ID are required'}), 400

    book = db.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    if not book:
        db.close()
        return jsonify({'error': 'Book not found'}), 404
    if book['available_copies'] < 1:
        db.close()
        return jsonify({'error': 'No copies available for this book'}), 400

    member = db.execute("SELECT * FROM users WHERE id = ? AND role = 'member' AND is_active = 1", (member_id,)).fetchone()
    if not member:
        db.close()
        return jsonify({'error': 'Member not found or inactive'}), 404

    # Check member doesn't already have this book
    existing = db.execute(
        "SELECT id FROM transactions WHERE book_id = ? AND member_id = ? AND status = 'issued'",
        (book_id, member_id)
    ).fetchone()
    if existing:
        db.close()
        return jsonify({'error': 'Member already has this book issued'}), 400

    due_date = datetime.utcnow() + timedelta(days=loan_days)

    cursor = db.execute('''
        INSERT INTO transactions (book_id, member_id, issued_by, due_date, notes)
        VALUES (?, ?, ?, ?, ?)
    ''', (book_id, member_id, user_id, due_date.strftime('%Y-%m-%d %H:%M:%S'), notes))
    db.execute('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?', (book_id,))
    db.commit()

    txn = db.execute('''
        SELECT t.*, b.title as book_title, u.name as member_name, u.member_id as member_code
        FROM transactions t
        JOIN books b ON t.book_id = b.id
        JOIN users u ON t.member_id = u.id
        WHERE t.id = ?
    ''', (cursor.lastrowid,)).fetchone()
    db.close()
    return jsonify({'message': 'Book issued successfully', 'transaction': dict(txn)}), 201


@transactions_bp.route('/return/<int:txn_id>', methods=['PUT'])
@jwt_required()
def return_book(txn_id):
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    txn = db.execute('SELECT * FROM transactions WHERE id = ?', (txn_id,)).fetchone()
    if not txn:
        db.close()
        return jsonify({'error': 'Transaction not found'}), 404
    if txn['status'] == 'returned':
        db.close()
        return jsonify({'error': 'Book already returned'}), 400

    return_date = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
    fine = compute_fine(txn['due_date'], return_date)
    data = request.get_json() or {}
    fine_paid = data.get('fine_paid', False)

    db.execute('''
        UPDATE transactions SET status='returned', return_date=?, fine_amount=?, fine_paid=? WHERE id=?
    ''', (return_date, fine, 1 if fine_paid else 0, txn_id))
    db.execute('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?', (txn['book_id'],))
    db.commit()

    updated = db.execute('''
        SELECT t.*, b.title as book_title, u.name as member_name, u.member_id as member_code
        FROM transactions t
        JOIN books b ON t.book_id = b.id
        JOIN users u ON t.member_id = u.id
        WHERE t.id = ?
    ''', (txn_id,)).fetchone()
    db.close()
    return jsonify({'message': 'Book returned successfully', 'fine': fine, 'transaction': dict(updated)}), 200


@transactions_bp.route('/', methods=['GET'])
@jwt_required()
def get_transactions():
    user_id = get_jwt_identity()
    db = get_db()
    admin = is_admin(user_id, db)

    status = request.args.get('status', '').strip()
    search = request.args.get('search', '').strip()
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))
    offset = (page - 1) * per_page
    date_from = request.args.get('date_from', '').strip()
    date_to = request.args.get('date_to', '').strip()

    query = '''
        SELECT t.*, b.title as book_title, b.author as book_author,
               u.name as member_name, u.member_id as member_code, u.email as member_email
        FROM transactions t
        JOIN books b ON t.book_id = b.id
        JOIN users u ON t.member_id = u.id
        WHERE 1=1
    '''
    params = []

    if not admin:
        query += ' AND t.member_id = ?'
        params.append(user_id)

    if status:
        query += ' AND t.status = ?'
        params.append(status)
    if search:
        query += ' AND (b.title LIKE ? OR u.name LIKE ? OR u.member_id LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%', f'%{search}%'])
    if date_from:
        query += ' AND DATE(t.issue_date) >= ?'
        params.append(date_from)
    if date_to:
        query += ' AND DATE(t.issue_date) <= ?'
        params.append(date_to)

    # Auto-mark overdue transactions
    db.execute('''
        UPDATE transactions SET status = 'overdue'
        WHERE status = 'issued' AND due_date < datetime('now')
    ''')
    db.commit()

    count_query = f'SELECT COUNT(*) FROM ({query})'
    total = db.execute(count_query, params).fetchone()[0]
    query += ' ORDER BY t.issue_date DESC LIMIT ? OFFSET ?'
    params.extend([per_page, offset])

    transactions = [dict(row) for row in db.execute(query, params).fetchall()]
    db.close()

    return jsonify({
        'transactions': transactions,
        'total': total,
        'page': page,
        'per_page': per_page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@transactions_bp.route('/<int:txn_id>', methods=['GET'])
@jwt_required()
def get_transaction(txn_id):
    user_id = get_jwt_identity()
    db = get_db()
    txn = db.execute('''
        SELECT t.*, b.title as book_title, b.author as book_author,
               u.name as member_name, u.member_id as member_code
        FROM transactions t
        JOIN books b ON t.book_id = b.id
        JOIN users u ON t.member_id = u.id
        WHERE t.id = ?
    ''', (txn_id,)).fetchone()
    db.close()

    if not txn:
        return jsonify({'error': 'Transaction not found'}), 404

    admin = db.execute('SELECT role FROM users WHERE id = ?', (user_id,))
    if not is_admin(user_id, db) and str(txn['member_id']) != str(user_id):
        return jsonify({'error': 'Access denied'}), 403

    return jsonify(dict(txn)), 200
