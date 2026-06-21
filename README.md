# 实验室设备报修与耗材管理系统

数据库课程设计项目 — 演示 ER 图、存储过程、触发器、事务。

## 技术栈

| 层 | 技术 |
|---|---|
| 数据库 | MySQL 8.0 |
| 后端 | Python 3 + Flask + pyodbc |
| 前端 | HTML + Bootstrap 5 + jQuery |

## 快速开始

### 1. 环境要求

- Python 3.8+
- MySQL 8.0+
- **MySQL ODBC 驱动**（[下载地址](https://dev.mysql.com/downloads/connector/odbc/)）
- pip

### 2. 创建数据库

```bash
mysql -u root -p < schema.sql
mysql -u root -p < seed.sql
```

或在 MySQL 客户端中依次执行 `schema.sql` 和 `seed.sql`。

### 3. 安装 Python 依赖

```bash
cd backend
pip install -r requirements.txt
```

### 4. 配置数据库连接（插件自动连接）

```bash
cd backend
copy .env.example .env       # Windows
cp .env.example .env         # Linux/Mac

# 编辑 .env，改为你的 MySQL 用户名和密码
```

启动时 `python-dotenv` 自动加载 `.env` 配置，无需修改代码。

> 如果不创建 `.env` 文件，程序使用默认值（localhost / root / root）。

### 5. 启动应用

```bash
cd backend
python run.py
```

打开浏览器访问 `http://localhost:5000`

## 数据库设计亮点

### ER 图

```mermaid
erDiagram
    users ||--o{ equipment : "创建"
    users ||--o{ consumables : "创建"
    users ||--o{ repair_orders : "报修"
    users ||--o{ repair_orders : "维修"
    users ||--o{ consumable_requisitions : "领用"
    equipment ||--o{ repair_orders : "关联"
    consumables ||--o{ consumable_requisitions : "关联"
```

### 存储过程（2 个）

| 存储过程 | 功能 |
|---|---|
| `sp_update_repair_status` | 报修单状态流转校验 + 联动设备状态更新 |
| `sp_low_stock_alert` | 低库存告警查询 |

状态流转有限状态机：
```
待受理 ──→ 维修中 ──→ 已修复 ──→ 已关闭
  │                              ↑
  └──────── 取消 ────────────────┘
```

### 触发器（2 个）

| 触发器 | 触发时机 | 功能 |
|---|---|---|
| `trg_requisition_reduce_stock` | AFTER INSERT ON consumable_requisitions | 自动扣减库存 |
| `trg_repair_update_equipment` | AFTER INSERT ON repair_orders | 设备自动标记为故障 |

### 事务

领用耗材流程：`START TRANSACTION → INSERT 领用记录 → 触发器扣库存 → COMMIT`

库存不足时触发器抛错 → 整体回滚。

## 目录结构

```
├── schema.sql              # 建表 + 触发器 + 存储过程
├── seed.sql                # 测试数据
├── er-diagram.mmd          # Mermaid ER 图源码
├── README.md
├── backend/                # 后端
│   ├── run.py              # 启动入口
│   ├── app.py              # Flask 工厂
│   ├── config.py           # 数据库配置（自动读取 .env）
│   ├── database.py         # 连接 + 工具函数
│   ├── requirements.txt
│   ├── .env.example
│   └── routes/             # 路由模块（Flask 蓝图）
│       ├── __init__.py     # 蓝图注册
│       ├── dashboard.py    # 仪表盘
│       ├── users.py        # 用户管理
│       ├── equipment.py    # 设备管理
│       ├── consumables.py  # 耗材管理
│       ├── repairs.py      # 报修管理 + 存储过程
│       └── requisitions.py # 耗材领用 + 事务
└── frontend/               # 前端
    ├── templates/
    │   └── index.html      # 单页应用
    └── static/
        └── style.css
```

## API 列表

| Method | Path | 说明 |
|---|---|---|
| GET | `/api/dashboard` | 仪表盘统计 |
| GET/POST | `/api/users` | 用户列表/新增 |
| GET/POST | `/api/equipment` | 设备列表/新增 |
| PUT/DELETE | `/api/equipment/<id>` | 编辑/删除设备 |
| GET/POST | `/api/consumables` | 耗材列表/新增 |
| PUT | `/api/consumables/<id>` | 编辑耗材 |
| GET/POST | `/api/repair-orders` | 报修单列表/新增 |
| PUT | `/api/repair-orders/<id>/status` | 状态流转（调用存储过程） |
| GET/POST | `/api/requisitions` | 领用列表/领用（事务） |
| PUT | `/api/requisitions/<id>/return` | 归还耗材 |

## 演示流程建议

1. **仪表盘** → 展示设备状态统计 + 低库存告警（PCR管、琼脂糖、口罩库存不足）
2. **用户管理** → 新增一个用户
3. **设备管理** → 新增一台设备，演示 CRUD
4. **报修管理** → 对某设备发起报修 → 观察设备状态自动变为"故障"（**触发器演示**）
5. **状态流转** → 点击"受理" → 观察设备变为"维修中" → 点击"修复" → 设备恢复"正常"（**存储过程演示**）
6. **耗材领用** → 领用某耗材 → 观察库存自动减少（**触发器 + 事务演示**）
7. **超量领用** → 尝试领用超过库存的数量 → 提示"库存不足"（**事务回滚演示**）
8. **归还耗材** → 点击"归还" → 库存恢复
