"""
Flask 应用工厂
"""
from flask import Flask
import os


def create_app():
    # 模板和静态文件指向 frontend 目录
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    app = Flask(__name__,
                template_folder=os.path.join(base, 'frontend', 'templates'),
                static_folder=os.path.join(base, 'frontend', 'static'))

    # 注册所有蓝图
    from routes import register_blueprints
    register_blueprints(app)

    return app
