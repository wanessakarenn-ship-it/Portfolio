-- CDL · Newsletter v1 · Apenas no banco institucional. Não seleciona banco nem remove estruturas.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS subscribers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  email VARCHAR(254) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  normalized_email VARCHAR(254) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL DEFAULT '',
  whatsapp VARCHAR(15) NOT NULL DEFAULT '',
  company VARCHAR(120) NOT NULL DEFAULT '',
  job VARCHAR(120) NOT NULL DEFAULT '',
  area VARCHAR(120) NOT NULL DEFAULT '',
  segment VARCHAR(120) NOT NULL DEFAULT '',
  status ENUM('pending','active','cancelled') NOT NULL DEFAULT 'pending',
  confirmed_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  member_id BIGINT UNSIGNED NULL UNIQUE,
  generation INT UNSIGNED NOT NULL DEFAULT 1,
  KEY ix_cdl_status (status, created_at),
  KEY ix_cdl_created (created_at),
  KEY ix_cdl_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS interests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  label VARCHAR(120) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO interests (id,label) VALUES
  (1,'Marketing digital e performance'),
  (2,'Inteligência artificial e automação'),
  (3,'Tecnologia e desenvolvimento'),
  (4,'Dados e Business Intelligence'),
  (5,'Gestão de pessoas e desempenho'),
  (6,'Vendas e gestão de leads'),
  (7,'SEO e produção de conteúdo'),
  (8,'Novas ferramentas e projetos')
ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS subscriber_interests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_subscriber_interests FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  interest_id BIGINT UNSIGNED NOT NULL,
  CONSTRAINT fk_cdl_interest FOREIGN KEY (interest_id) REFERENCES interests(id),
  UNIQUE (subscriber_id,interest_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriber_consents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_subscriber_consents FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  channel ENUM('email','whatsapp') NOT NULL,
  purpose VARCHAR(64) NOT NULL DEFAULT 'newsletter',
  version VARCHAR(40) NOT NULL,
  source VARCHAR(40) NOT NULL,
  granted TINYINT(1) NOT NULL,
  KEY ix_cdl_consent (subscriber_id,channel,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriber_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_subscriber_events FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  event VARCHAR(60) NOT NULL,
  detail VARCHAR(160) NOT NULL DEFAULT '',
  KEY ix_cdl_events (subscriber_id,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriber_sources (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_subscriber_sources FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  source VARCHAR(40) NOT NULL,
  utm_source VARCHAR(80) NOT NULL DEFAULT '',
  utm_medium VARCHAR(80) NOT NULL DEFAULT '',
  utm_campaign VARCHAR(80) NOT NULL DEFAULT '',
  utm_content VARCHAR(80) NOT NULL DEFAULT '',
  utm_term VARCHAR(80) NOT NULL DEFAULT '',
  KEY ix_cdl_source (subscriber_id,id),
  KEY ix_cdl_campaign (utm_campaign)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_preferences (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_email_preferences FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  email_consent TINYINT(1) NOT NULL DEFAULT 0,
  whatsapp_consent TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE (subscriber_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_unsubscribes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_email_unsubscribes FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  source VARCHAR(40) NOT NULL,
  KEY ix_cdl_cancel (subscriber_id,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_verifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_email_verifications FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  purpose ENUM('confirm','preferences','unsubscribe') NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  used_at DATETIME NULL,
  expires_at DATETIME NOT NULL,
  pending_data TEXT NULL,
  KEY ix_cdl_tokens (subscriber_id,purpose,id),
  KEY ix_cdl_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_queue (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_email_queue FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  kind ENUM('confirm','preferences','welcome') NOT NULL,
  verification_id BIGINT UNSIGNED NOT NULL,
  payload TEXT NULL,
  status ENUM('waiting','sent','failed','cancelled') NOT NULL DEFAULT 'waiting',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  available_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME NULL,
  UNIQUE (kind,verification_id),
  KEY ix_cdl_queue (status,available_at),
  CONSTRAINT fk_cdl_queue_verify FOREIGN KEY (verification_id) REFERENCES email_verifications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_interest (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_product_interest FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  product ENUM('mos','lead','cda') NOT NULL,
  origin ENUM('interests','click') NOT NULL,
  UNIQUE (subscriber_id,product,origin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_conversions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  subscriber_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdl_product_conversions FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  product ENUM('mos','lead','cda') NOT NULL,
  proof_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  UNIQUE (product,proof_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  actor_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  target VARCHAR(180) NOT NULL,
  reason VARCHAR(500) NOT NULL,
  KEY ix_cdl_actor (actor_id,created_at),
  KEY ix_cdl_audit (action,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
