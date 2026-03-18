from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from database import get_db
import random, string

auth_bp = Blueprint('auth', __name__)


def generate_member_id():
    return 'MEM-' + ''.join(random.choices(string.digits, k=6))


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email', '').strip()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    db = get_db()
    user = db.execute('SELECT * FROM users WHERE email = ? AND is_active = 1', (email,)).fetchone()
    db.close()

    if not user or not check_password_hash(user['password'], password):
        return jsonify({'error': 'Invalid email or password'}), 401

    access_token = create_access_token(identity=str(user['id']))
    return jsonify({
        'token': access_token,
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role'],
            'member_id': user['member_id']
        }
    }), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_me():
    user_id = get_jwt_identity()
    db = get_db()
    user = db.execute('SELECT id, name, email, role, phone, address, member_id, created_at FROM users WHERE id = ?', (user_id,)).fetchone()
    db.close()
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify(dict(user)), 200


@auth_bp.route('/register-member', methods=['POST'])
@jwt_required()
def register_member():
    """Admin creates a new member account"""
    current_user_id = get_jwt_identity()
    db = get_db()
    admin = db.execute('SELECT role FROM users WHERE id = ?', (current_user_id,)).fetchone()
    if not admin or admin['role'] != 'admin':
        db.close()
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    phone = data.get('phone', '').strip()
    address = data.get('address', '').strip()
    password = data.get('password', 'member123')

    if not name or not email:
        db.close()
        return jsonify({'error': 'Name and email are required'}), 400

    member_id = generate_member_id()
    try:
        db.execute('''
            INSERT INTO users (name, email, password, role, phone, address, member_id)
            VALUES (?, ?, ?, 'member', ?, ?, ?)
        ''', (name, email, generate_password_hash(password), phone, address, member_id))
        db.commit()
        db.close()
        return jsonify({'message': 'Member registered successfully', 'member_id': member_id, 'default_password': password}), 201
    except Exception as e:
        db.close()
        if 'UNIQUE' in str(e):
            return jsonify({'error': 'Email already exists'}), 409
        return jsonify({'error': str(e)}), 500


@auth_bp.route('/change-password', methods=['PUT'])
@jwt_required()
def change_password():
    user_id = get_jwt_identity()
    data = request.get_json()
    old_password = data.get('old_password', '')
    new_password = data.get('new_password', '')

    if not old_password or not new_password:
        return jsonify({'error': 'Both fields are required'}), 400

    db = get_db()
    user = db.execute('SELECT * FROM users WHERE id = ?', (user_id,)).fetchone()
    if not check_password_hash(user['password'], old_password):
        db.close()
        return jsonify({'error': 'Current password is incorrect'}), 400

    db.execute('UPDATE users SET password = ? WHERE id = ?', (generate_password_hash(new_password), user_id))
    db.commit()
    db.close()
    return jsonify({'message': 'Password updated successfully'}), 200
