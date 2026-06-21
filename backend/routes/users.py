"""
用户管理 CRUD
"""
from flask import Blueprint, request, jsonify
from database import get_conn, rows_to_list

users_bp = Blueprint('users', __name__)


@users_bp.route('/api/users')
def list_users():
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT id, username, real_name, role, phone, email, create_time
            FROM users ORDER BY id
        """)
        users = rows_to_list(cur.fetchall(), cur)
        cur.close()
        return jsonify({'code': 200, 'msg': '成功', 'data': users})
    finally:
        conn.close()


@users_bp.route('/api/users', methods=['POST'])
def create_user():
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO users (username, password, real_name, role, phone, email)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (data['username'], data['password'], data['real_name'],
              data.get('role', 'teacher'), data.get('phone'), data.get('email')))
        conn.commit()
        cur.execute("SELECT LAST_INSERT_ID()")
        new_id = cur.fetchone()[0]
        cur.close()
        return jsonify({'code': 201, 'msg': '创建成功', 'data': {'id': new_id}}), 201
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()
