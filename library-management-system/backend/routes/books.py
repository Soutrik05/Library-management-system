from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import get_db

books_bp = Blueprint('books', __name__)


def is_admin(user_id, db):
    user = db.execute('SELECT role FROM users WHERE id = ?', (user_id,)).fetchone()
    return user and user['role'] == 'admin'


@books_bp.route('/', methods=['GET'])
@jwt_required()
def get_books():
    search = request.args.get('search', '').strip()
    genre = request.args.get('genre', '').strip()
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))
    offset = (page - 1) * per_page

    db = get_db()
    query = 'SELECT * FROM books WHERE 1=1'
    params = []

    if search:
        query += ' AND (title LIKE ? OR author LIKE ? OR isbn LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%', f'%{search}%'])
    if genre:
        query += ' AND genre = ?'
        params.append(genre)

    total = db.execute(f'SELECT COUNT(*) FROM ({query})', params).fetchone()[0]
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
    params.extend([per_page, offset])

    books = [dict(row) for row in db.execute(query, params).fetchall()]
    db.close()

    return jsonify({
        'books': books,
        'total': total,
        'page': page,
        'per_page': per_page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@books_bp.route('/<int:book_id>', methods=['GET'])
@jwt_required()
def get_book(book_id):
    db = get_db()
    book = db.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    db.close()
    if not book:
        return jsonify({'error': 'Book not found'}), 404
    return jsonify(dict(book)), 200


@books_bp.route('/', methods=['POST'])
@jwt_required()
def add_book():
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()
    title = data.get('title', '').strip()
    author = data.get('author', '').strip()
    isbn = data.get('isbn', '').strip()
    genre = data.get('genre', '').strip()
    publisher = data.get('publisher', '').strip()
    year = data.get('year')
    total_copies = int(data.get('total_copies', 1))
    description = data.get('description', '').strip()

    if not title or not author or not isbn:
        db.close()
        return jsonify({'error': 'Title, author, and ISBN are required'}), 400

    try:
        cursor = db.execute('''
            INSERT INTO books (title, author, isbn, genre, publisher, year, total_copies, available_copies, description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (title, author, isbn, genre, publisher, year, total_copies, total_copies, description))
        db.commit()
        book = db.execute('SELECT * FROM books WHERE id = ?', (cursor.lastrowid,)).fetchone()
        db.close()
        return jsonify({'message': 'Book added successfully', 'book': dict(book)}), 201
    except Exception as e:
        db.close()
        if 'UNIQUE' in str(e):
            return jsonify({'error': 'ISBN already exists'}), 409
        return jsonify({'error': str(e)}), 500


@books_bp.route('/<int:book_id>', methods=['PUT'])
@jwt_required()
def update_book(book_id):
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    book = db.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    if not book:
        db.close()
        return jsonify({'error': 'Book not found'}), 404

    data = request.get_json()
    title = data.get('title', book['title'])
    author = data.get('author', book['author'])
    isbn = data.get('isbn', book['isbn'])
    genre = data.get('genre', book['genre'])
    publisher = data.get('publisher', book['publisher'])
    year = data.get('year', book['year'])
    total_copies = int(data.get('total_copies', book['total_copies']))
    description = data.get('description', book['description'])

    # Adjust available copies based on change in total
    diff = total_copies - book['total_copies']
    available_copies = max(0, book['available_copies'] + diff)

    db.execute('''
        UPDATE books SET title=?, author=?, isbn=?, genre=?, publisher=?, year=?,
        total_copies=?, available_copies=?, description=? WHERE id=?
    ''', (title, author, isbn, genre, publisher, year, total_copies, available_copies, description, book_id))
    db.commit()
    updated = db.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    db.close()
    return jsonify({'message': 'Book updated successfully', 'book': dict(updated)}), 200


@books_bp.route('/<int:book_id>', methods=['DELETE'])
@jwt_required()
def delete_book(book_id):
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    book = db.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    if not book:
        db.close()
        return jsonify({'error': 'Book not found'}), 404

    active = db.execute("SELECT id FROM transactions WHERE book_id = ? AND status = 'issued'", (book_id,)).fetchone()
    if active:
        db.close()
        return jsonify({'error': 'Cannot delete book with active transactions'}), 400

    db.execute('DELETE FROM books WHERE id = ?', (book_id,))
    db.commit()
    db.close()
    return jsonify({'message': 'Book deleted successfully'}), 200


@books_bp.route('/genres', methods=['GET'])
@jwt_required()
def get_genres():
    db = get_db()
    genres = [row[0] for row in db.execute('SELECT DISTINCT genre FROM books WHERE genre IS NOT NULL AND genre != ""').fetchall()]
    db.close()
    return jsonify(genres), 200
