-- Run once on databases created before anonymous lecturer evaluations were added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS lecturer_evaluations (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id  INT UNSIGNED NOT NULL,
  created_by INT UNSIGNED NOT NULL,
  title      VARCHAR(160) NOT NULL,
  opens_at   DATETIME NOT NULL,
  closes_at  DATETIME NOT NULL,
  status     ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_evaluations_course_window (course_id, status, opens_at, closes_at),
  CONSTRAINT fk_evaluation_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_evaluation_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lecturer_evaluation_submissions (
  evaluation_id INT UNSIGNED NOT NULL,
  student_id    INT UNSIGNED NOT NULL,
  submitted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (evaluation_id, student_id),
  CONSTRAINT fk_evaluation_submission_form FOREIGN KEY (evaluation_id) REFERENCES lecturer_evaluations (id),
  CONSTRAINT fk_evaluation_submission_student FOREIGN KEY (student_id) REFERENCES students (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lecturer_evaluation_responses (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  evaluation_id      INT UNSIGNED NOT NULL,
  lesson_clarity     TINYINT UNSIGNED NOT NULL,
  communication      TINYINT UNSIGNED NOT NULL,
  learning_materials TINYINT UNSIGNED NOT NULL,
  engagement         TINYINT UNSIGNED NOT NULL,
  comment            VARCHAR(1500) NULL,
  PRIMARY KEY (id),
  KEY ix_evaluation_responses_form (evaluation_id),
  CONSTRAINT fk_evaluation_response_form FOREIGN KEY (evaluation_id) REFERENCES lecturer_evaluations (id)
) ENGINE=InnoDB;
