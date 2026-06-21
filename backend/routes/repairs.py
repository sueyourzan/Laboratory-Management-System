"""
报修单管理 + 状态流转（存储过程）
"""
from flask import Blueprint, request, jsonify
from database import get_conn, rows_to_list

repairs_bp = Blueprint('repairs', __name__)


@repairs_bp.route('/api/repair-orders')
def list_repair_orders():
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT r.*,
                   e.name AS equipment_name,
                   u1.real_name AS reporter_name,
                   u2.real_name AS handler_name
            FROM repair_orders r
            JOIN equipment e ON r.equipment_id = e.id
            JOIN users u1 ON r.reporter_id = u1.id
            LEFT JOIN users u2 ON r.handler_id = u2.id
            ORDER BY r.report_time DESC
        """)
        orders = rows_to_list(cur.fetchall(), cur)
        cur.close()
        return jsonify({'code': 200, 'msg': '成功', 'data': orders})
    finally:
        conn.close()


@repairs_bp.route('/api/repair-orders', methods=['POST'])
def create_repair_order():
    """创建报修单 → 触发器自动将设备状态改为'故障'"""
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO repair_orders (equipment_id, reporter_id, fault_description)
            VALUES (?, ?, ?)
        """, (data['equipment_id'], data['reporter_id'], data['fault_description']))
        conn.commit()
        cur.execute("SELECT LAST_INSERT_ID()")
        new_id = cur.fetchone()[0]
        cur.close()
        return jsonify({'code': 201, 'msg': '报修成功，设备已标记为故障', 'data': {'id': new_id}}), 201
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()


@repairs_bp.route('/api/repair-orders/<int:rid>/status', methods=['PUT'])
def update_repair_status(rid):
    """更新报修单状态 → 调用存储过程 sp_update_repair_status"""
    data = request.json
    new_status = data.get('status')
    handler_id = data.get('handler_id')

    conn = get_conn()
    try:
        cur = conn.cursor()
        if handler_id:
            cur.execute("UPDATE repair_orders SET handler_id=? WHERE id=?", (handler_id, rid))
        cur.execute("CALL sp_update_repair_status(?, ?)", (rid, new_status))
        conn.commit()
        cur.close()
        return jsonify({'code': 200, 'msg': f'状态已更新为: {new_status}', 'data': None})
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()
