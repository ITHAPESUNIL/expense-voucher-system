-- Expense Voucher Management System
-- MySQL schema

CREATE DATABASE IF NOT EXISTS expense_voucher_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE expense_voucher_db;

-- ---------------------------------------------------------------
-- Users: employees, director (admin), accounts team
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('employee', 'director', 'accounts') NOT NULL,
  employee_code VARCHAR(50) NULL,
  department    VARCHAR(100) NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- Vouchers
-- Workflow: draft -> pending -> approved | rejected
-- ("submitted" and "pending approval" from the workflow diagram
--  are treated as a single transition performed in one action;
--  see README "Assumptions".)
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vouchers (
  id                     INT AUTO_INCREMENT PRIMARY KEY,
  voucher_number         VARCHAR(30) NOT NULL UNIQUE,

  -- Basic information
  voucher_date           DATE NOT NULL,
  expense_date           DATE NOT NULL,
  department             VARCHAR(100) NOT NULL,
  expense_title          VARCHAR(150) NOT NULL,
  expense_category       VARCHAR(100) NOT NULL,
  expense_description    TEXT NULL,
  amount                 DECIMAL(12,2) NOT NULL,

  -- Employee information
  employee_id            INT NOT NULL,
  employee_signature_path VARCHAR(255) NULL,

  -- Approval information
  status                 ENUM('draft','pending','approved','rejected') NOT NULL DEFAULT 'draft',
  director_id            INT NULL,
  director_signature_path VARCHAR(255) NULL,
  approval_date          DATETIME NULL,
  rejection_reason       VARCHAR(500) NULL,

  -- Audit information
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                          ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_voucher_employee FOREIGN KEY (employee_id) REFERENCES users(id),
  CONSTRAINT fk_voucher_director FOREIGN KEY (director_id) REFERENCES users(id),
  INDEX idx_status (status),
  INDEX idx_employee (employee_id),
  INDEX idx_department (department),
  INDEX idx_category (expense_category),
  INDEX idx_expense_date (expense_date)
) ENGINE=InnoDB;
INSERT INTO users (name, email, password_hash, role, employee_code, department) VALUES
('Asha Patil',   'employee@company.com', '$2a$10$WYffrAsZIps3Jf8xm5PP0e3Xsck5UNGhba4/pHkYYycawHzd0RS5m', 'employee', 'EMP-001', 'Engineering'),
('Vikram Rao',   'director@company.com', '$2a$10$WYffrAsZIps3Jf8xm5PP0e3Xsck5UNGhba4/pHkYYycawHzd0RS5m', 'director', NULL, NULL),
('Neha Kulkarni','accounts@company.com', '$2a$10$WYffrAsZIps3Jf8xm5PP0e3Xsck5UNGhba4/pHkYYycawHzd0RS5m', 'accounts', NULL, NULL);
