"""
设备管理 CRUD
"""
from flask import Blueprint, request, jsonify
from database import get_conn, rows_to_list

equipment_bp = Blueprint('equipment', __name__)


@equipment_bp.route('/api/equipment')
def list_equipment():
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT e.*, u.real_name AS creator_name
            FROM equipment e LEFT JOIN users u ON e.created_by = u.id
            ORDER BY e.id
        """)
        equipment = rows_to_list(cur.fetchall(), cur)
        cur.close()
        return jsonify({'code': 200, 'msg': '成功', 'data': equipment})
    finally:
        conn.close()


@equipment_bp.route('/api/equipment', methods=['POST'])
def create_equipment():
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO equipment (name, model, serial_number, location, status,
                                   purchase_date, description, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (data['name'], data.get('model'), data.get('serial_number'),
              data.get('location'), data.get('status', '正常'),
              data.get('purchase_date'), data.get('description'), data.get('created_by')))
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


@equipment_bp.route('/api/equipment/<int:eid>', methods=['PUT'])
def update_equipment(eid):
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            UPDATE equipment
            SET name=?, model=?, serial_number=?, location=?, status=?,
                purchase_date=?, description=?
            WHERE id=?
        """, (data['name'], data.get('model'), data.get('serial_number'),
              data.get('location'), data.get('status', '正常'),
              data.get('purchase_date'), data.get('description'), eid))
        conn.commit()
        cur.close()
        return jsonify({'code': 200, 'msg': '更新成功', 'data': None})
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()


@equipment_bp.route('/api/equipment/<int:eid>', methods=['DELETE'])
def delete_equipment(eid):
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("DELETE FROM equipment WHERE id=?", (eid,))
        conn.commit()
        cur.close()
        return jsonify({'code': 200, 'msg': '删除成功', 'data': None})
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()
