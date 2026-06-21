-- ============================================================
-- 实验室设备报修与耗材管理系统 — 数据库建表脚本
-- 包含：5 张表 + 2 个触发器 + 2 个存储过程
-- ============================================================

CREATE DATABASE IF NOT EXISTS lab_management
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE lab_management;

-- ============================================================
-- 1. 用户表
-- ============================================================
DROP TABLE IF EXISTS consumable_requisitions;
DROP TABLE IF EXISTS repair_orders;
DROP TABLE IF EXISTS consumables;
DROP TABLE IF EXISTS equipment;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    real_name   VARCHAR(50)  NOT NULL,
    role        ENUM('admin','teacher','lab_manager') NOT NULL DEFAULT 'teacher',
    phone       VARCHAR(20),
    email       VARCHAR(100),
    create_time DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- 2. 设备表
-- ============================================================
CREATE TABLE equipment (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    model         VARCHAR(100),
    serial_number VARCHAR(100) UNIQUE,
    location      VARCHAR(200),
    status        ENUM('正常','故障','维修中','已报废') NOT NULL DEFAULT '正常',
    purchase_date DATE,
    description   TEXT,
    created_by    INT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- 3. 耗材表
-- ============================================================
CREATE TABLE consumables (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(100) NOT NULL,
    category       VARCHAR(50),
    unit           VARCHAR(20)  DEFAULT '个',
    stock_quantity INT          NOT NULL DEFAULT 0,
    safety_stock   INT          NOT NULL DEFAULT 5,
    location       VARCHAR(200),
    description    TEXT,
    created_by     INT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- 4. 报修单表（核心业务表 — 状态流转：待受理→维修中→已修复→已关闭）
-- ============================================================
CREATE TABLE repair_orders (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    equipment_id      INT      NOT NULL,
    reporter_id       INT      NOT NULL,
    handler_id        INT,
    fault_description TEXT     NOT NULL,
    status            ENUM('待受理','维修中','已修复','已关闭') NOT NULL DEFAULT '待受理',
    report_time       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    complete_time     DATETIME,
    repair_notes      TEXT,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
    FOREIGN KEY (reporter_id)  REFERENCES users(id)     ON DELETE CASCADE,
    FOREIGN KEY (handler_id)   REFERENCES users(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- 5. 耗材领用表
-- ============================================================
CREATE TABLE consumable_requisitions (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    consumable_id    INT      NOT NULL,
    user_id          INT      NOT NULL,
    quantity         INT      NOT NULL,
    requisition_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    purpose          VARCHAR(200),
    status           ENUM('已领用','已归还') NOT NULL DEFAULT '已领用',
    FOREIGN KEY (consumable_id) REFERENCES consumables(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)       REFERENCES users(id)       ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- 触发器 1：领用耗材时自动扣减库存
-- ============================================================
DELIMITER //

CREATE TRIGGER trg_requisition_reduce_stock
AFTER INSERT ON consumable_requisitions
FOR EACH ROW
BEGIN
    DECLARE current_stock INT;

    -- 查询当前库存
    SELECT stock_quantity INTO current_stock
    FROM consumables
    WHERE id = NEW.consumable_id;

    -- 库存不足时阻止插入（回滚事务）
    IF current_stock < NEW.quantity THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = '库存不足，领用失败';
    END IF;

    -- 扣减库存
    UPDATE consumables
    SET stock_quantity = stock_quantity - NEW.quantity
    WHERE id = NEW.consumable_id;
END //

-- ============================================================
-- 触发器 2：新增报修单时自动更新设备状态为"故障"
-- ============================================================
CREATE TRIGGER trg_repair_update_equipment
AFTER INSERT ON repair_orders
FOR EACH ROW
BEGIN
    UPDATE equipment
    SET status = '故障'
    WHERE id = NEW.equipment_id;
END //

-- ============================================================
-- 存储过程 1：报修单状态流转（含校验 + 联动设备状态）
-- 合法跳转：
--   待受理 → 维修中
--   维修中 → 已修复
--   已修复 → 已关闭
--   待受理 → 已关闭（取消报修）
-- ============================================================
CREATE PROCEDURE sp_update_repair_status(
    IN p_order_id   INT,
    IN p_new_status VARCHAR(20)
)
BEGIN
    DECLARE v_current_status VARCHAR(20);
    DECLARE v_equipment_id   INT;

    -- 查询当前状态和设备ID
    SELECT status, equipment_id INTO v_current_status, v_equipment_id
    FROM repair_orders
    WHERE id = p_order_id;

    -- 报修单不存在
    IF v_current_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = '报修单不存在';
    END IF;

    -- ========== 校验状态流转合法性 ==========
    IF v_current_status = '待受理' AND p_new_status NOT IN ('维修中', '已关闭') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = '待受理只能转为维修中或已关闭';
    END IF;

    IF v_current_status = '维修中' AND p_new_status != '已修复' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = '维修中只能转为已修复';
    END IF;

    IF v_current_status = '已修复' AND p_new_status != '已关闭' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = '已修复只能转为已关闭';
    END IF;

    IF v_current_status = '已关闭' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = '已关闭的报修单不可再变更状态';
    END IF;

    -- ========== 执行状态更新 + 联动设备表 ==========
    -- 维修中 → 设备状态同步
    IF p_new_status = '维修中' THEN
        UPDATE equipment SET status = '维修中' WHERE id = v_equipment_id;
    END IF;

    -- 已修复 → 设备恢复正常，记录完成时间
    IF p_new_status = '已修复' THEN
        UPDATE equipment SET status = '正常' WHERE id = v_equipment_id;
    END IF;

    -- 更新报修单状态
    UPDATE repair_orders
    SET status        = p_new_status,
        complete_time = IF(p_new_status = '已修复', NOW(), complete_time)
    WHERE id = p_order_id;

END //

-- ============================================================
-- 存储过程 2：低库存告警 — 查询所有低于安全库存阈值的耗材
-- ============================================================
CREATE PROCEDURE sp_low_stock_alert()
BEGIN
    SELECT
        id,
        name,
        category,
        unit,
        stock_quantity,
        safety_stock,
        location,
        (safety_stock - stock_quantity) AS shortage
    FROM consumables
    WHERE stock_quantity <= safety_stock
    ORDER BY shortage DESC;
END //

DELIMITER ;
