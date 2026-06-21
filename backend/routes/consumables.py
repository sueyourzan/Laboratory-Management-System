"""
耗材管理 CRUD
"""
from flask import Blueprint, request, jsonify
from database import get_conn, rows_to_list

consumables_bp = Blueprint('consumables', __name__)


@consumables_bp.route('/api/consumables')
def list_consumables():
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT c.*, u.real_name AS creator_name
            FROM consumables c LEFT JOIN users u ON c.created_by = u.id
            ORDER BY c.id
        """)
        consumables = rows_to_list(cur.fetchall(), cur)
        cur.close()
        return jsonify({'code': 200, 'msg': '成功', 'data': consumables})
    finally:
        conn.close()


@consumables_bp.route('/api/consumables', methods=['POST'])
def create_consumable():
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO consumables (name, category, unit, stock_quantity,
                                     safety_stock, location, description, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (data['name'], data.get('category'), data.get('unit', '个'),
              data.get('stock_quantity', 0), data.get('safety_stock', 5),
              data.get('location'), data.get('description'), data.get('created_by')))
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


@consumables_bp.route('/api/consumables/<int:cid>', methods=['PUT'])
def update_consumable(cid):
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            UPDATE consumables
            SET name=?, category=?, unit=?, stock_quantity=?,
                safety_stock=?, location=?, description=?
            WHERE id=?
        """, (data['name'], data.get('category'), data.get('unit', '个'),
              data.get('stock_quantity', 0), data.get('safety_stock', 5),
              data.get('location'), data.get('description'), cid))
        conn.commit()
        cur.close()
        return jsonify({'code': 200, 'msg': '更新成功', 'data': None})
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()
