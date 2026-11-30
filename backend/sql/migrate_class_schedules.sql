-- Run once on databases created before structured class schedules were added.
USE smart_campus_bukuru;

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
