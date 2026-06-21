"""
数据库连接配置 — 优先读取 .env，不存在则用默认值
"""
import os

# 尝试加载 .env（pip install python-dotenv）
try:
    from dotenv import load_dotenv
    load_dotenv()  # 自动加载 backend/ 下的 .env
except ImportError:
    pass


class Config:
    DB_DRIVER   = os.getenv('DB_DRIVER',   'MySQL ODBC 8.0 Unicode Driver')
    DB_HOST     = os.getenv('DB_HOST',     'localhost')
    DB_PORT     = os.getenv('DB_PORT',     '3306')
    DB_USER     = os.getenv('DB_USER',     'root')
    DB_PASSWORD = os.getenv('DB_PASSWORD', 'root')
    DB_NAME     = os.getenv('DB_NAME',     'lab_management')

    @classmethod
    def conn_string(cls):
        return (
            f"DRIVER={{{cls.DB_DRIVER}}};"
            f"SERVER={cls.DB_HOST};"
            f"PORT={cls.DB_PORT};"
            f"DATABASE={cls.DB_NAME};"
            f"UID={cls.DB_USER};"
            f"PWD={cls.DB_PASSWORD};"
            f"charset=utf8mb4;"
        )
