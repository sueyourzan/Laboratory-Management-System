"""
耗材领用管理（事务演示）
"""
from flask import Blueprint, request, jsonify
from database import get_conn, rows_to_list, row_to_dict

requisitions_bp = Blueprint('requisitions', __name__)


@requisitions_bp.route('/api/requisitions')
def list_requisitions():
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT cr.*,
                   c.name AS consumable_name,
                   c.unit,
                   u.real_name AS user_name
            FROM consumable_requisitions cr
            JOIN consumables c ON cr.consumable_id = c.id
            JOIN users u ON cr.user_id = u.id
            ORDER BY cr.requisition_time DESC
        """)
        requisitions = rows_to_list(cur.fetchall(), cur)
        cur.close()
        return jsonify({'code': 200, 'msg': '成功', 'data': requisitions})
    finally:
        conn.close()


@requisitions_bp.route('/api/requisitions', methods=['POST'])
def create_requisition():
    """
    领用耗材 — 事务演示
    INSERT → 触发器 trg_requisition_reduce_stock 自动扣库存
    库存不足时触发器 SIGNAL 抛错 → pyodbc 抛异常 → rollback
    """
    data = request.json
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO consumable_requisitions (consumable_id, user_id, quantity, purpose)
            VALUES (?, ?, ?, ?)
        """, (data['consumable_id'], data['user_id'], data['quantity'],
              data.get('purpose')))
        conn.commit()
        cur.execute("SELECT LAST_INSERT_ID()")
        new_id = cur.fetchone()[0]
        cur.close()
        return jsonify({'code': 201, 'msg': '领用成功，库存已自动扣减', 'data': {'id': new_id}}), 201
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()


@requisitions_bp.route('/api/requisitions/<int:rid>/return', methods=['PUT'])
def return_requisition(rid):
    """归还耗材 — 恢复库存"""
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT consumable_id, quantity, status
            FROM consumable_requisitions WHERE id=?
        """, (rid,))
        row = cur.fetchone()

        if not row:
            cur.close()
            return jsonify({'code': 404, 'msg': '记录不存在', 'data': None}), 404
        # pyodbc Row 按索引访问：0=consumable_id, 1=quantity, 2=status
        if row[2] == '已归还':
            cur.close()
            return jsonify({'code': 400, 'msg': '该耗材已归还', 'data': None}), 400

        cur.execute("UPDATE consumable_requisitions SET status='已归还' WHERE id=?", (rid,))
        cur.execute("UPDATE consumables SET stock_quantity = stock_quantity + ? WHERE id=?",
                    (row[1], row[0]))
        conn.commit()
        cur.close()
        return jsonify({'code': 200, 'msg': '归还成功，库存已恢复', 'data': None})
    except Exception as e:
        conn.rollback()
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()
