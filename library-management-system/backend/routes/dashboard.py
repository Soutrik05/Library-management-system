from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import get_db

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_stats():
    user_id = get_jwt_identity()
    db = get_db()
    user = db.execute('SELECT role FROM users WHERE id = ?', (user_id,)).fetchone()
    is_admin = user and user['role'] == 'admin'

    if is_admin:
        total_books = db.execute('SELECT COUNT(*) FROM books').fetchone()[0]
        total_members = db.execute("SELECT COUNT(*) FROM users WHERE role = 'member' AND is_active = 1").fetchone()[0]
        issued_books = db.execute("SELECT COUNT(*) FROM transactions WHERE status = 'issued'").fetchone()[0]
        overdue_books = db.execute("SELECT COUNT(*) FROM transactions WHERE status = 'overdue'").fetchone()[0]
        returned_today = db.execute(
            "SELECT COUNT(*) FROM transactions WHERE status = 'returned' AND DATE(return_date) = DATE('now')"
        ).fetchone()[0]
        total_fine = db.execute(
            "SELECT COALESCE(SUM(fine_amount), 0) FROM transactions WHERE fine_amount > 0"
        ).fetchone()[0]
        pending_fine = db.execute(
            "SELECT COALESCE(SUM(fine_amount), 0) FROM transactions WHERE fine_amount > 0 AND fine_paid = 0"
        ).fetchone()[0]

        recent_transactions = db.execute('''
            SELECT t.id, t.status, t.issue_date, t.due_date,
                   b.title as book_title, u.name as member_name
            FROM transactions t
            JOIN books b ON t.book_id = b.id
            JOIN users u ON t.member_id = u.id
            ORDER BY t.issue_date DESC LIMIT 5
        ''').fetchall()

        popular_books = db.execute('''
            SELECT b.title, b.author, COUNT(t.id) as borrow_count
            FROM transactions t JOIN books b ON t.book_id = b.id
            GROUP BY b.id ORDER BY borrow_count DESC LIMIT 5
        ''').fetchall()

        db.close()
        return jsonify({
            'role': 'admin',
            'total_books': total_books,
            'total_members': total_members,
            'issued_books': issued_books,
            'overdue_books': overdue_books,
            'returned_today': returned_today,
            'total_fine': round(total_fine, 2),
            'pending_fine': round(pending_fine, 2),
            'recent_transactions': [dict(r) for r in recent_transactions],
            'popular_books': [dict(p) for p in popular_books]
        }), 200

    else:
        # Member dashboard
        my_active = db.execute(
            "SELECT COUNT(*) FROM transactions WHERE member_id = ? AND status = 'issued'", (user_id,)
        ).fetchone()[0]
        my_overdue = db.execute(
            "SELECT COUNT(*) FROM transactions WHERE member_id = ? AND status = 'overdue'", (user_id,)
        ).fetchone()[0]
        my_total = db.execute(
            "SELECT COUNT(*) FROM transactions WHERE member_id = ?", (user_id,)
        ).fetchone()[0]
        my_fine = db.execute(
            "SELECT COALESCE(SUM(fine_amount), 0) FROM transactions WHERE member_id = ? AND fine_paid = 0", (user_id,)
        ).fetchone()[0]

        active_books = db.execute('''
            SELECT t.id, t.due_date, t.status, b.title, b.author
            FROM transactions t JOIN books b ON t.book_id = b.id
            WHERE t.member_id = ? AND t.status IN ('issued', 'overdue')
        ''', (user_id,)).fetchall()

        db.close()
        return jsonify({
            'role': 'member',
            'active_books': my_active,
            'overdue_books': my_overdue,
            'total_borrowed': my_total,
            'pending_fine': round(my_fine, 2),
            'current_books': [dict(b) for b in active_books]
        }), 200
