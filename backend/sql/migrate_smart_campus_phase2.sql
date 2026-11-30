-- Run once on a database created before QR check-in, the AI assistant and
-- study recommendations were added.  XAMPP ships MariaDB, which supports
-- IF NOT EXISTS on ADD COLUMN / ADD INDEX, so this file is safe to re-run there.
-- On plain MySQL 8 remove the "IF NOT EXISTS" words from the two ALTER statements
-- (and run them only once).
USE smart_campus_bukuru;

ALTER TABLE lecture_pulse_sessions
  ADD COLUMN IF NOT EXISTS qr_token CHAR(32) NULL AFTER join_code,
  ADD COLUMN IF NOT EXISTS qr_expires_at DATETIME NULL AFTER qr_token;

ALTER TABLE lecture_pulse_sessions
  ADD UNIQUE INDEX IF NOT EXISTS uq_pulse_qr_token (qr_token);

-- AI Academic Assistant conversations. Each row belongs to one student and is
-- only returned to that student; students can clear their own history.
CREATE TABLE IF NOT EXISTS ai_messages (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  course_id   INT UNSIGNED NULL,
  role        ENUM('user','assistant') NOT NULL,
  content     TEXT NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_ai_messages_user (user_id, course_id, id),
  CONSTRAINT fk_ai_message_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ai_message_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Which learning materials each student has opened (resource usage statistics
-- and "not yet viewed" study recommendations).
CREATE TABLE IF NOT EXISTS material_views (
  material_id     INT UNSIGNED NOT NULL,
  student_id      INT UNSIGNED NOT NULL,
  view_count      INT UNSIGNED NOT NULL DEFAULT 1,
  first_viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_viewed_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (material_id, student_id),
  KEY ix_material_views_student (student_id),
  CONSTRAINT fk_material_view_material FOREIGN KEY (material_id) REFERENCES learning_materials (id) ON DELETE CASCADE,
  CONSTRAINT fk_material_view_student FOREIGN KEY (student_id) REFERENCES students (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
