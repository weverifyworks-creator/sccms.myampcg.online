-- ============================================================================
-- AMPCG Administrative & Compliance Portal — External MySQL Schema
-- Matches server/db.ts (`mysql2/promise` backend)
--
-- HOW TO IMPORT:
--   1. In cPanel -> phpMyAdmin (or MySQL Workbench / CLI), select your database.
--   2. Go to the "Import" tab, choose this `mysql-schema.sql` file, and click Go.
--
-- NOTE ON FIELDS:
--   The portal uses a document-collection architecture stored in `documents`
--   (columns: `collection`, `id`, `data`). All Form 0059 TIC fields, household
--   members, income/assets, Acceptance of Program Rules, custom Admin checklist
--   items, PDF attachments, emails, and compliance review notes are stored inside
--   the `data` JSON document without requiring separate ALTER TABLE migrations
--   when new checklist fields are added by a Compliance Admin.
--
--   Recommended MySQL server setting for large compiled PDF packets:
--     SET GLOBAL max_allowed_packet = 67108864; -- 64 MB (ask host if shared)
-- ============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `documents` (
  `collection` VARCHAR(64) NOT NULL,
  `id` VARCHAR(127) NOT NULL,
  `data` JSON NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`collection`, `id`),
  KEY `idx_documents_collection` (`collection`),
  KEY `idx_documents_updated` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- LEGACY COMPATIBILITY FALLBACK (MySQL 5.6 / older MariaDB without JSON type):
-- If the statement above fails on an older host, run this instead:
--
-- CREATE TABLE IF NOT EXISTS `documents` (
--   `collection` VARCHAR(64) NOT NULL,
--   `id` VARCHAR(127) NOT NULL,
--   `data` LONGTEXT NOT NULL,
--   `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
--   `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--   PRIMARY KEY (`collection`, `id`),
--   KEY `idx_documents_collection` (`collection`),
--   KEY `idx_documents_updated` (`updated_at`)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- ============================================================================

-- ============================================================================
-- COLLECTIONS WRITTEN BY THE SERVER (server/db.ts):
--   * `system`                  (id: `app_state` — customComplianceChecklistItems, inbox/sent cache)
--   * `public_tic_applications` (Form 0059 applications, checklist items, signatures, PDFs)
--   * `emails`                  (outbound/inbound email records & trial tokens)
--   * `verifications`           (WeVerify verification records & tokens)
--   * `quick_logs`              (agent quick log entries)
--   * `text_logs`               (SMS / text log entries)
--   * `helpdesk_configurations` (global helpdesk settings)
--   * `chat_sessions`           (live helpdesk chat threads)
--   * `helpdesk_tickets`        (support tickets)
-- ============================================================================

-- ============================================================================
-- OPTIONAL MYSQL 8.0+ FIELD VIEWS (for reporting / phpMyAdmin inspection)
-- Uncomment and run on MySQL 8.0+ if you want tabular field views over the
-- JSON documents:
--
-- CREATE OR REPLACE VIEW `v_public_tic_applications` AS
-- SELECT
--   `id`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.clientFileNumber')) AS `client_file_number`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.clientName'))       AS `client_name`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.email'))            AS `email`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.phone'))            AS `phone`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.programName'))      AS `program_name`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.status'))           AS `status`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.ticData.propertyName')) AS `property_name`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.ticData.unitNumber'))   AS `unit_number`,
--   CAST(JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.ticData.annualIncome')) AS DECIMAL(12,2)) AS `annual_income`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.tosAgreement.accepted'))       AS `tos_accepted`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.documents.acceptanceOfProgramRules')) AS `program_rules_accepted`,
--   JSON_UNQUOTE(JSON_EXTRACT(`data`, '$.submittedAt'))      AS `submitted_at`,
--   `created_at`,
--   `updated_at`
-- FROM `documents`
-- WHERE `collection` = 'public_tic_applications';
--
-- CREATE OR REPLACE VIEW `v_custom_checklist_items` AS
-- SELECT
--   `jt`.`id`,
--   `jt`.`doc_key`,
--   `jt`.`title`,
--   `jt`.`category`,
--   `jt`.`is_required`,
--   `jt`.`description`,
--   `jt`.`created_by`,
--   `jt`.`created_at`
-- FROM `documents`,
-- JSON_TABLE(
--   `data`,
--   '$.customComplianceChecklistItems[*]' COLUMNS (
--     `id`          VARCHAR(100) PATH '$.id',
--     `doc_key`     VARCHAR(80)  PATH '$.key',
--     `title`       VARCHAR(200) PATH '$.title',
--     `category`    VARCHAR(100) PATH '$.category',
--     `is_required` TINYINT(1)   PATH '$.required',
--     `description` VARCHAR(400) PATH '$.description',
--     `created_by`  VARCHAR(120) PATH '$.createdBy',
--     `created_at`  VARCHAR(60)  PATH '$.createdAt'
--   )
-- ) AS `jt`
-- WHERE `documents`.`collection` = 'system' AND `documents`.`id` = 'app_state';
-- ============================================================================
