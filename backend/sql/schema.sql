-- Smart Campus - MySQL schema
-- Import with phpMyAdmin (Import tab) or:  mysql -u root -p < schema.sql
-- Then import seed.sql.

CREATE DATABASE IF NOT EXISTS smart_campus_bukuru
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_campus_bukuru;

-- A department belongs to a faculty (e.g. "Business Administration" is in the
-- "Faculty of Business & Economics").
CREATE TABLE IF NOT EXISTS departments (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(8)   NOT NULL,
  name        VARCHAR(120) NOT NULL,
  faculty     VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code),
  UNIQUE KEY uq_departments_name (name)
) ENGINE=InnoDB;

-- Degree programs offered by a department. A student picks a program from
-- the department they register in.
CREATE TABLE IF NOT EXISTS programs (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  department_id  INT UNSIGNED NOT NULL,
  name           VARCHAR(120) NOT NULL,
  duration_years TINYINT UNSIGNED NOT NULL DEFAULT 4,
  PRIMARY KEY (id),
  UNIQUE KEY uq_programs_dept_name (department_id, name),
  CONSTRAINT fk_programs_department FOREIGN KEY (department_id)
    REFERENCES departments (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Courses are owned by exactly one department, so a business department only
-- ever lists business courses, an IT department IT courses, and so on.
CREATE TABLE IF NOT EXISTS courses (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code          VARCHAR(12)  NOT NULL,
  title         VARCHAR(160) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  credits       TINYINT UNSIGNED NOT NULL DEFAULT 3,
  year_level    TINYINT UNSIGNED NOT NULL DEFAULT 1,
  semester      TINYINT UNSIGNED NOT NULL DEFAULT 1,
  description   VARCHAR(600) NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_courses_code (code),
  KEY ix_courses_department (department_id),
  CONSTRAINT fk_courses_department FOREIGN KEY (department_id)
    REFERENCES departments (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- One table for every account. role decides what the person may do:
--   registrar : created by seed.sql (the default administrator)
--   lecturer  : created ONLY by the registrar
--   student   : self-registers through the registration form
CREATE TABLE IF NOT EXISTS users (
  id                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id            VARCHAR(32)  NOT NULL,
  role                 ENUM('student','lecturer','registrar') NOT NULL,
  full_name            VARCHAR(120) NOT NULL,
  email                VARCHAR(160) NOT NULL,
  personal_email       VARCHAR(160) NOT NULL,
  phone                VARCHAR(30)  NULL,
  password_hash        VARCHAR(255) NOT NULL,
  must_change_password TINYINT(1)   NOT NULL DEFAULT 0,
  status               ENUM('active','suspended') NOT NULL DEFAULT 'active',
  failed_attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until         INT UNSIGNED NOT NULL DEFAULT 0,
  created_by           INT UNSIGNED NULL,
  created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_public_id (public_id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_personal_email (personal_email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
  user_id       INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  program_id    INT UNSIGNED NOT NULL,
  year_level    TINYINT UNSIGNED NOT NULL DEFAULT 1,
  intake_year   SMALLINT UNSIGNED NOT NULL,
  status        ENUM('active','warning','suspended','graduated') NOT NULL DEFAULT 'active',
  PRIMARY KEY (user_id),
  KEY ix_students_department (department_id),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_students_department FOREIGN KEY (department_id) REFERENCES departments (id),
  CONSTRAINT fk_students_program FOREIGN KEY (program_id) REFERENCES programs (id)
) ENGINE=InnoDB;

-- The lecturer record. Created by the registrar together with the user row.
CREATE TABLE IF NOT EXISTS lecturers (
  user_id       INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  title         VARCHAR(80)  NOT NULL,
  office        VARCHAR(120) NULL,
  PRIMARY KEY (user_id),
  KEY ix_lecturers_department (department_id),
  CONSTRAINT fk_lecturers_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_lecturers_department FOREIGN KEY (department_id) REFERENCES departments (id)
) ENGINE=InnoDB;

-- Which lecturer teaches which course.
CREATE TABLE IF NOT EXISTS lecturer_courses (
  lecturer_id INT UNSIGNED NOT NULL,
  course_id   INT UNSIGNED NOT NULL,
  PRIMARY KEY (lecturer_id, course_id),
  CONSTRAINT fk_lc_lecturer FOREIGN KEY (lecturer_id) REFERENCES lecturers (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_lc_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Which student takes which course in which academic year.
CREATE TABLE IF NOT EXISTS enrollments (
  student_id    INT UNSIGNED NOT NULL,
  course_id     INT UNSIGNED NOT NULL,
  academic_year VARCHAR(9)   NOT NULL,
  semester      TINYINT UNSIGNED NOT NULL,
  enrolled_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, course_id, academic_year),
  KEY ix_enrollments_course (course_id),
  CONSTRAINT fk_enr_student FOREIGN KEY (student_id) REFERENCES students (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_enr_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS lecturer_evaluations (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id   INT UNSIGNED NOT NULL,
  created_by  INT UNSIGNED NOT NULL,
  title       VARCHAR(160) NOT NULL,
  opens_at    DATETIME NOT NULL,
  closes_at   DATETIME NOT NULL,
  status      ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_evaluations_course_window (course_id, status, opens_at, closes_at),
  CONSTRAINT fk_evaluation_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_evaluation_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;

-- This table records only whether a student has submitted. It is intentionally
-- separate from evaluation responses, which contain no student identifier.
CREATE TABLE IF NOT EXISTS lecturer_evaluation_submissions (
  evaluation_id INT UNSIGNED NOT NULL,
  student_id    INT UNSIGNED NOT NULL,
  submitted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (evaluation_id, student_id),
  CONSTRAINT fk_evaluation_submission_form FOREIGN KEY (evaluation_id) REFERENCES lecturer_evaluations (id),
  CONSTRAINT fk_evaluation_submission_student FOREIGN KEY (student_id) REFERENCES students (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lecturer_evaluation_responses (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  evaluation_id INT UNSIGNED NOT NULL,
  lesson_clarity TINYINT UNSIGNED NOT NULL,
  communication TINYINT UNSIGNED NOT NULL,
  learning_materials TINYINT UNSIGNED NOT NULL,
  engagement TINYINT UNSIGNED NOT NULL,
  comment     VARCHAR(1500) NULL,
  PRIMARY KEY (id),
  KEY ix_evaluation_responses_form (evaluation_id),
  CONSTRAINT fk_evaluation_response_form FOREIGN KEY (evaluation_id) REFERENCES lecturer_evaluations (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS timetables (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  department_id INT UNSIGNED NULL,
  title         VARCHAR(160) NOT NULL,
  academic_year VARCHAR(9) NOT NULL,
  semester      TINYINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(80) NOT NULL,
  mime_type     VARCHAR(120) NOT NULL,
  file_size     INT UNSIGNED NOT NULL,
  uploaded_by   INT UNSIGNED NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_timetables_department (department_id),
  CONSTRAINT fk_timetables_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE CASCADE,
  CONSTRAINT fk_timetables_uploader FOREIGN KEY (uploaded_by) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS announcements (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id              INT UNSIGNED NULL,
  audience_type          ENUM('campus','faculty','department','course') NOT NULL DEFAULT 'campus',
  audience_department_id INT UNSIGNED NULL,
  audience_faculty       VARCHAR(120) NULL,
  title                  VARCHAR(160) NOT NULL,
  content                TEXT NOT NULL,
  author_id              INT UNSIGNED NOT NULL,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_announcements_course (course_id),
  KEY ix_announcements_department (audience_department_id),
  CONSTRAINT fk_announcements_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT fk_announcements_department FOREIGN KEY (audience_department_id) REFERENCES departments (id) ON DELETE CASCADE,
  CONSTRAINT fk_announcements_author FOREIGN KEY (author_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS learning_materials (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id     INT UNSIGNED NOT NULL,
  title         VARCHAR(160) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(80) NOT NULL,
  mime_type     VARCHAR(120) NOT NULL,
  file_size     INT UNSIGNED NOT NULL,
  uploaded_by   INT UNSIGNED NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_materials_course (course_id),
  CONSTRAINT fk_materials_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT fk_materials_uploader FOREIGN KEY (uploaded_by) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lecture_pulse_sessions (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id   INT UNSIGNED NOT NULL,
  lecturer_id INT UNSIGNED NOT NULL,
  join_code   CHAR(6) NOT NULL,
  qr_token    CHAR(32) NULL,
  qr_expires_at DATETIME NULL,
  status      ENUM('active','closed') NOT NULL DEFAULT 'active',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at   TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pulse_join_code (join_code),
  UNIQUE KEY uq_pulse_qr_token (qr_token),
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

CREATE TABLE IF NOT EXISTS class_schedules (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id     INT UNSIGNED NOT NULL,
  lecturer_id   INT UNSIGNED NOT NULL,
  weekday       ENUM('Mon','Tue','Wed','Thu','Fri','Sat','Sun') NOT NULL,
  starts_at     TIME NOT NULL,
  ends_at       TIME NOT NULL,
  classroom     VARCHAR(80) NOT NULL,
  academic_year VARCHAR(9) NOT NULL,
  semester      TINYINT UNSIGNED NOT NULL,
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_by    INT UNSIGNED NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_schedule_course_term (course_id, academic_year, semester, weekday),
  KEY ix_schedule_lecturer_slot (lecturer_id, weekday, starts_at, ends_at),
  KEY ix_schedule_room_slot (classroom, weekday, starts_at, ends_at),
  CONSTRAINT fk_schedule_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_schedule_lecturer FOREIGN KEY (lecturer_id) REFERENCES lecturers (user_id),
  CONSTRAINT fk_schedule_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS campus_issues (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ticket_code   VARCHAR(20) NOT NULL,
  created_by    INT UNSIGNED NOT NULL,
  category      VARCHAR(80) NOT NULL,
  title         VARCHAR(160) NOT NULL,
  location      VARCHAR(160) NOT NULL,
  description   TEXT NOT NULL,
  status        ENUM('open','in_progress','resolved','rejected') NOT NULL DEFAULT 'open',
  assigned_to   INT UNSIGNED NULL,
  resolution    TEXT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_issue_ticket_code (ticket_code),
  KEY ix_issues_creator_status (created_by, status, created_at),
  KEY ix_issues_status_created (status, created_at),
  CONSTRAINT fk_issue_creator FOREIGN KEY (created_by) REFERENCES users (id),
  CONSTRAINT fk_issue_assignee FOREIGN KEY (assigned_to) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS campus_issue_updates (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  issue_id    INT UNSIGNED NOT NULL,
  actor_id    INT UNSIGNED NOT NULL,
  status      ENUM('open','in_progress','resolved','rejected') NOT NULL,
  note        TEXT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_issue_updates_issue (issue_id, created_at),
  CONSTRAINT fk_issue_update_issue FOREIGN KEY (issue_id) REFERENCES campus_issues (id),
  CONSTRAINT fk_issue_update_actor FOREIGN KEY (actor_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  kind        VARCHAR(40) NOT NULL,
  title       VARCHAR(160) NOT NULL,
  message     VARCHAR(500) NOT NULL,
  read_at     TIMESTAMP NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_notifications_user_read (user_id, read_at, created_at),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS queue_services (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name             VARCHAR(120) NOT NULL,
  category         VARCHAR(80) NOT NULL,
  description      VARCHAR(500) NULL,
  location         VARCHAR(160) NULL,
  opening_hours    VARCHAR(120) NULL,
  estimated_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  active           TINYINT(1) NOT NULL DEFAULT 1,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_queue_service_name (name),
  KEY ix_queue_services_active (active, category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS queue_tickets (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id   INT UNSIGNED NOT NULL,
  user_id      INT UNSIGNED NOT NULL,
  ticket_code  VARCHAR(24) NOT NULL,
  status       ENUM('waiting','called','completed','cancelled','skipped') NOT NULL DEFAULT 'waiting',
  note         VARCHAR(500) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  called_at    TIMESTAMP NULL,
  closed_at    TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_queue_ticket_code (ticket_code),
  KEY ix_queue_service_status_created (service_id, status, created_at, id),
  KEY ix_queue_user_status (user_id, status),
  CONSTRAINT fk_queue_ticket_service FOREIGN KEY (service_id) REFERENCES queue_services (id),
  CONSTRAINT fk_queue_ticket_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS academic_warning_settings (
  id                       TINYINT UNSIGNED NOT NULL,
  max_absences             TINYINT UNSIGNED NOT NULL DEFAULT 3,
  max_missing_assignments  TINYINT UNSIGNED NOT NULL DEFAULT 2,
  min_average_grade        DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  updated_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;
INSERT IGNORE INTO academic_warning_settings (id) VALUES (1);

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

CREATE TABLE IF NOT EXISTS lost_found_reports (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_code   VARCHAR(24) NOT NULL,
  report_type   ENUM('lost','found') NOT NULL,
  created_by    INT UNSIGNED NOT NULL,
  item_name    VARCHAR(120) NOT NULL,
  category     VARCHAR(80) NOT NULL,
  description  TEXT NOT NULL,
  location     VARCHAR(160) NOT NULL,
  event_date   DATE NOT NULL,
  photo_name   VARCHAR(255) NULL,
  photo_stored VARCHAR(80) NULL,
  photo_mime   VARCHAR(120) NULL,
  photo_size   INT UNSIGNED NULL,
  status       ENUM('open','matched','returned','closed') NOT NULL DEFAULT 'open',
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lost_found_report_code (report_code),
  KEY ix_lost_found_type_category_status (report_type, category, status, event_date),
  KEY ix_lost_found_creator_status (created_by, status, created_at),
  CONSTRAINT fk_lost_found_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lost_found_matches (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lost_report_id  INT UNSIGNED NOT NULL,
  found_report_id INT UNSIGNED NOT NULL,
  match_score     TINYINT UNSIGNED NOT NULL,
  status          ENUM('suggested','claimed','verified','rejected','returned') NOT NULL DEFAULT 'suggested',
  claimed_by      INT UNSIGNED NULL,
  claim_note      TEXT NULL,
  reviewed_by     INT UNSIGNED NULL,
  review_note     TEXT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lost_found_pair (lost_report_id, found_report_id),
  KEY ix_lost_found_match_status (status, created_at),
  CONSTRAINT fk_lf_match_lost FOREIGN KEY (lost_report_id) REFERENCES lost_found_reports (id),
  CONSTRAINT fk_lf_match_found FOREIGN KEY (found_report_id) REFERENCES lost_found_reports (id),
  CONSTRAINT fk_lf_match_claimant FOREIGN KEY (claimed_by) REFERENCES users (id),
  CONSTRAINT fk_lf_match_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id)
) ENGINE=InnoDB;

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
