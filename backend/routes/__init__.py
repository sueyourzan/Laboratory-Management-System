"""
蓝图注册
"""
from routes.dashboard import dashboard_bp
from routes.users import users_bp
from routes.equipment import equipment_bp
from routes.consumables import consumables_bp
from routes.repairs import repairs_bp
from routes.requisitions import requisitions_bp


def register_blueprints(app):
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(equipment_bp)
    app.register_blueprint(consumables_bp)
    app.register_blueprint(repairs_bp)
    app.register_blueprint(requisitions_bp)
