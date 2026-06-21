"""
数据库连接 + 工具函数
"""
import pyodbc
from config import Config


def get_conn():
    """获取数据库连接（autocommit=False，手动控制事务）"""
    return pyodbc.connect(Config.conn_string(), autocommit=False)


def row_to_dict(row, cursor):
    """pyodbc Row → dict"""
    if row is None:
        return None
    columns = [col[0] for col in cursor.description]
    return dict(zip(columns, row))


def rows_to_list(rows, cursor):
    """多行 → list[dict]"""
    return [row_to_dict(r, cursor) for r in rows]
