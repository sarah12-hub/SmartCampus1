-- Run once on databases created before Lecture Pulse was added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS lecture_pulse_sessions (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id   INT UNSIGNED NOT NULL,
  lecturer_id INT UNSIGNED NOT NULL,
  join_code   CHAR(6) NOT NULL,
  status      ENUM('active','closed') NOT NULL DEFAULT 'active',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at   TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pulse_join_code (join_code),
  KEY ix_pulse_course_status (course_id, status),
  CONSTRAINT fk_pulse_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT fk_pulse_lecturer FOREIGN KEY (lecturer_id) REFERENCES lecturers (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lecture_pulse_attendance (
  session_id    INT UNSIGNED NOT NULL,
  student_id    INT UNSIGNED NOT NULL,
  checked_in_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id, student_id),
  CONSTRAINT fk_pulse_attendance_session FOREIGN KEY (session_id) REFERENCES lecture_pulse_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_pulse_attendance_student FOREIGN KEY (student_id) REFERENCES students (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lecture_pulse_responses (
  session_id   INT UNSIGNED NOT NULL,
  student_id   INT UNSIGNED NOT NULL,
  confidence   ENUM('unsure','getting_it','confident') NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id, student_id),
  CONSTRAINT fk_pulse_response_session FOREIGN KEY (session_id) REFERENCES lecture_pulse_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_pulse_response_student FOREIGN KEY (student_id) REFERENCES students (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
