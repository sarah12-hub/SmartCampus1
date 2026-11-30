-- Run once on databases created before academic warning monitoring was added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS academic_warning_settings (
  id                      TINYINT UNSIGNED NOT NULL,
  max_absences            TINYINT UNSIGNED NOT NULL DEFAULT 3,
  max_missing_assignments TINYINT UNSIGNED NOT NULL DEFAULT 2,
  min_average_grade       DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

INSERT INTO academic_warning_settings (id) VALUES (1)
ON DUPLICATE KEY UPDATE id = VALUES(id);

CREATE TABLE IF NOT EXISTS academic_warnings (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id   INT UNSIGNED NOT NULL,
  course_id    INT UNSIGNED NOT NULL,
  category     VARCHAR(40) NOT NULL,
  message      VARCHAR(500) NOT NULL,
  evidence     TEXT NOT NULL,
  status       ENUM('open','reviewed','resolved') NOT NULL DEFAULT 'open',
  flagged_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_academic_warnings_student (student_id, status, flagged_at),
  KEY ix_academic_warnings_course (course_id, status, category),
  CONSTRAINT fk_academic_warning_student FOREIGN KEY (student_id) REFERENCES students (user_id),
  CONSTRAINT fk_academic_warning_course FOREIGN KEY (course_id) REFERENCES courses (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS academic_warning_actions (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  warning_id  INT UNSIGNED NOT NULL,
  actor_id    INT UNSIGNED NOT NULL,
  status      ENUM('reviewed','resolved') NOT NULL,
  note        TEXT NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_warning_actions_history (warning_id, created_at),
  CONSTRAINT fk_warning_action_warning FOREIGN KEY (warning_id) REFERENCES academic_warnings (id),
  CONSTRAINT fk_warning_action_actor FOREIGN KEY (actor_id) REFERENCES users (id)
) ENGINE=InnoDB;
