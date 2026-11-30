-- Run once on databases created before exam management was added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS examinations (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id     INT UNSIGNED NOT NULL,
  created_by    INT UNSIGNED NOT NULL,
  title         VARCHAR(160) NOT NULL,
  starts_at     DATETIME NOT NULL,
  ends_at       DATETIME NOT NULL,
  venue         VARCHAR(160) NOT NULL,
  academic_year VARCHAR(9) NOT NULL,
  semester      TINYINT UNSIGNED NOT NULL,
  status        ENUM('scheduled','cancelled','completed') NOT NULL DEFAULT 'scheduled',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_exams_term_time (academic_year, semester, status, starts_at, ends_at),
  KEY ix_exams_course_term (course_id, academic_year, semester, starts_at),
  KEY ix_exams_venue_time (venue, starts_at, ends_at, status),
  CONSTRAINT fk_exams_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_exams_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;
