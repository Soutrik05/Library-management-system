from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import get_db

members_bp = Blueprint('members', __name__)


def is_admin(user_id, db):
    user = db.execute('SELECT role FROM users WHERE id = ?', (user_id,)).fetchone()
    return user and user['role'] == 'admin'


@members_bp.route('/', methods=['GET'])
@jwt_required()
def get_members():
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    search = request.args.get('search', '').strip()
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))
    offset = (page - 1) * per_page

    query = "SELECT id, name, email, phone, address, member_id, is_active, created_at FROM users WHERE role = 'member'"
    params = []

    if search:
        query += ' AND (name LIKE ? OR email LIKE ? OR member_id LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%', f'%{search}%'])

    total = db.execute(f'SELECT COUNT(*) FROM ({query})', params).fetchone()[0]
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
    params.extend([per_page, offset])

    members = [dict(row) for row in db.execute(query, params).fetchall()]

    # Get active book count for each member
    for m in members:
        count = db.execute(
            "SELECT COUNT(*) FROM transactions WHERE member_id = ? AND status = 'issued'", (m['id'],)
        ).fetchone()[0]
        m['active_books'] = count

    db.close()
    return jsonify({
        'members': members,
        'total': total,
        'page': page,
        'per_page': per_page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@members_bp.route('/<int:member_id>', methods=['GET'])
@jwt_required()
def get_member(member_id):
    user_id = get_jwt_identity()
    db = get_db()
    admin = is_admin(user_id, db)
    if not admin and str(user_id) != str(member_id):
        db.close()
        return jsonify({'error': 'Access denied'}), 403

    member = db.execute(
        'SELECT id, name, email, phone, address, member_id, is_active, created_at FROM users WHERE id = ? AND role = "member"',
        (member_id,)
    ).fetchone()
    db.close()
    if not member:
        return jsonify({'error': 'Member not found'}), 404
    return jsonify(dict(member)), 200


@members_bp.route('/<int:member_id>', methods=['PUT'])
@jwt_required()
def update_member(member_id):
    user_id = get_jwt_identity()
    db = get_db()
    admin = is_admin(user_id, db)
    if not admin and str(user_id) != str(member_id):
        db.close()
        return jsonify({'error': 'Access denied'}), 403

    member = db.execute('SELECT * FROM users WHERE id = ? AND role = "member"', (member_id,)).fetchone()
    if not member:
        db.close()
        return jsonify({'error': 'Member not found'}), 404

    data = request.get_json()
    name = data.get('name', member['name'])
    phone = data.get('phone', member['phone'])
    address = data.get('address', member['address'])
    is_active = data.get('is_active', member['is_active']) if admin else member['is_active']

    db.execute('UPDATE users SET name=?, phone=?, address=?, is_active=? WHERE id=?',
               (name, phone, address, is_active, member_id))
    db.commit()
    updated = db.execute('SELECT id, name, email, phone, address, member_id, is_active, created_at FROM users WHERE id = ?', (member_id,)).fetchone()
    db.close()
    return jsonify({'message': 'Member updated successfully', 'member': dict(updated)}), 200


@members_bp.route('/<int:member_id>', methods=['DELETE'])
@jwt_required()
def delete_member(member_id):
    user_id = get_jwt_identity()
    db = get_db()
    if not is_admin(user_id, db):
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    active = db.execute("SELECT id FROM transactions WHERE member_id = ? AND status = 'issued'", (member_id,)).fetchone()
    if active:
        db.close()
        return jsonify({'error': 'Cannot delete member with active book issues'}), 400

    db.execute('DELETE FROM users WHERE id = ? AND role = "member"', (member_id,))
    db.commit()
    db.close()
    return jsonify({'message': 'Member deleted successfully'}), 200
