"""
仪表盘
"""
from flask import Blueprint, jsonify
from database import get_conn, rows_to_list

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.route('/')
def index():
    from flask import render_template
    return render_template('index.html')


@dashboard_bp.route('/api/dashboard')
def dashboard():
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT status, COUNT(*) AS cnt FROM equipment GROUP BY status")
        equipment_stats = rows_to_list(cur.fetchall(), cur)

        cur.execute("CALL sp_low_stock_alert()")
        low_stock = rows_to_list(cur.fetchall(), cur)
        cur.close()
        return jsonify({'code': 200, 'msg': '成功', 'data': {
            'equipment_stats': equipment_stats, 'low_stock': low_stock
        }})
    except Exception as e:
        return jsonify({'code': 500, 'msg': str(e), 'data': None}), 500
    finally:
        conn.close()
