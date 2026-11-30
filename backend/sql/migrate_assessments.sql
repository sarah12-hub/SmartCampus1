-- Run once on databases created before assignments and grading were added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS assignments (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id     INT UNSIGNED NOT NULL,
  lecturer_id   INT UNSIGNED NOT NULL,
  title         VARCHAR(160) NOT NULL,
  instructions  TEXT NOT NULL,
  due_at        DATETIME NOT NULL,
  max_score     DECIMAL(7,2) NOT NULL,
  status        ENUM('published','closed') NOT NULL DEFAULT 'published',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_assignments_course_due (course_id, due_at, status),
  CONSTRAINT fk_assignments_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_assignments_lecturer FOREIGN KEY (lecturer_id) REFERENCES lecturers (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  assignment_id INT UNSIGNED NOT NULL,
  student_id    INT UNSIGNED NOT NULL,
  revision      SMALLINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(80) NOT NULL,
  mime_type     VARCHAR(120) NOT NULL,
  file_size     INT UNSIGNED NOT NULL,
  submitted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  grade         DECIMAL(7,2) NULL,
  feedback      TEXT NULL,
  graded_by     INT UNSIGNED NULL,
  graded_at     DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_assignment_student_revision (assignment_id, student_id, revision),
  KEY ix_submissions_assignment (assignment_id, submitted_at),
  CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (id),
  CONSTRAINT fk_submission_student FOREIGN KEY (student_id) REFERENCES students (user_id),
  CONSTRAINT fk_submission_grader FOREIGN KEY (graded_by) REFERENCES lecturers (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignment_grade_history (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  submission_id INT UNSIGNED NOT NULL,
  grade         DECIMAL(7,2) NOT NULL,
  feedback      TEXT NOT NULL,
  graded_by     INT UNSIGNED NOT NULL,
  graded_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_grade_history_submission (submission_id, graded_at),
  CONSTRAINT fk_grade_history_submission FOREIGN KEY (submission_id) REFERENCES assignment_submissions (id),
  CONSTRAINT fk_grade_history_grader FOREIGN KEY (graded_by) REFERENCES lecturers (user_id)
) ENGINE=InnoDB;
