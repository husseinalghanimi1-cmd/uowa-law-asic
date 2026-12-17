-- منصة وارث للاعتماد المؤسسي — مخطط قاعدة البيانات (MySQL 8 / MariaDB 10.6+)
-- Warith Institutional Accreditation Platform — database schema
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS units (
  code        VARCHAR(8)   NOT NULL PRIMARY KEY,          -- رمز الجهة: ME, ENCI, QA ...
  name        VARCHAR(160) NOT NULL,
  kind        VARCHAR(8)   NOT NULL,                      -- col | dep | adm
  parent_code VARCHAR(8)   NULL,
  sort_order  INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name              VARCHAR(120) NOT NULL,
  email             VARCHAR(190) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  role              VARCHAR(16)  NOT NULL DEFAULT 'unit',   -- admin | qa | presidency | unit | auditor
  requested_role    VARCHAR(16)  NULL,                     -- الدور الذي طلبه عند التسجيل الذاتي
  unit_code         VARCHAR(8)   NULL,
  title             VARCHAR(120) NULL,                     -- الصفة: مسؤول شعبة الجودة ...
  status            VARCHAR(16)  NOT NULL DEFAULT 'pending',-- pending | active | suspended
  email_verified_at DATETIME     NULL,
  must_change_pw    TINYINT(1)   NOT NULL DEFAULT 0,
  failed_logins     INT          NOT NULL DEFAULT 0,
  locked_until      DATETIME     NULL,
  last_login_at     DATETIME     NULL,
  created_at        DATETIME     NOT NULL,
  updated_at        DATETIME     NOT NULL,
  CONSTRAINT fk_users_unit FOREIGN KEY (unit_code) REFERENCES units(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS indicators (
  code          VARCHAR(12)  NOT NULL PRIMARY KEY,          -- 1-1-3
  standard_no   INT          NOT NULL,
  standard_name VARCHAR(160) NOT NULL,
  element_no    INT          NOT NULL,
  text          TEXT         NOT NULL,                      -- نص المؤشر
  visit_verdict VARCHAR(16)  NOT NULL,                      -- حكم الزيارة: partial | none
  gap           TEXT         NULL                           -- الفجوة كما شخّصها قسم الجودة
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- المطلوب من كل جهة لكل مؤشر
CREATE TABLE IF NOT EXISTS requirements (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  indicator_code VARCHAR(12)  NOT NULL,
  unit_code      VARCHAR(8)   NOT NULL,
  required_text  TEXT         NOT NULL,                     -- المطلوب منكم
  note           TEXT         NULL,                         -- الملاحظة الخاصة بالجهة
  criterion      TEXT         NULL,                         -- يُعدّ مطابقاً كلياً عند
  folder_url     VARCHAR(500) NULL,                         -- مجلد الأدلة
  due_date       DATE         NULL,
  UNIQUE KEY uq_req (indicator_code, unit_code),
  CONSTRAINT fk_req_ind  FOREIGN KEY (indicator_code) REFERENCES indicators(code),
  CONSTRAINT fk_req_unit FOREIGN KEY (unit_code) REFERENCES units(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evidence (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  requirement_id INT UNSIGNED NOT NULL,
  title          VARCHAR(200) NOT NULL,
  url            VARCHAR(500) NOT NULL,
  evidence_type  VARCHAR(16)  NOT NULL DEFAULT 'document', -- document | link | supporting
  note           TEXT         NULL,
  status         VARCHAR(16)  NOT NULL DEFAULT 'pending',  -- pending | approved | returned
  review_note    TEXT         NULL,
  submitted_by   INT UNSIGNED NOT NULL,
  reviewed_by    INT UNSIGNED NULL,
  submitted_at   DATETIME     NOT NULL,
  reviewed_at    DATETIME     NULL,
  CONSTRAINT fk_ev_req  FOREIGN KEY (requirement_id) REFERENCES requirements(id),
  CONSTRAINT fk_ev_sub  FOREIGN KEY (submitted_by) REFERENCES users(id),
  CONSTRAINT fk_ev_rev  FOREIGN KEY (reviewed_by)  REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- رموز التحقق: تُخزَّن مُجزّأة (hash) فقط
CREATE TABLE IF NOT EXISTS otp_codes (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(190) NOT NULL,
  purpose    VARCHAR(16)  NOT NULL,                         -- verify | reset
  code_hash  VARCHAR(255) NOT NULL,
  attempts   INT          NOT NULL DEFAULT 0,
  expires_at DATETIME     NOT NULL,
  used_at    DATETIME     NULL,
  created_at DATETIME     NOT NULL,
  KEY ix_otp_email (email, purpose)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket     VARCHAR(190) NOT NULL,                         -- login:ip, otp:email ...
  hit_at     DATETIME     NOT NULL,
  KEY ix_rl (bucket, hit_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_log (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NULL,
  action     VARCHAR(60)  NOT NULL,                         -- login, evidence.submit, user.approve ...
  entity     VARCHAR(40)  NULL,
  entity_id  VARCHAR(40)  NULL,
  details    TEXT         NULL,                             -- JSON
  ip         VARCHAR(64)  NULL,
  created_at DATETIME     NOT NULL,
  KEY ix_audit_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
