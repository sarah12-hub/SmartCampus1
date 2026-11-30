-- Run once on existing Smart Campus installations to enable faculty and
-- department announcements. Existing course announcements keep their scope.
USE smart_campus_bukuru;

ALTER TABLE announcements
  ADD COLUMN audience_type ENUM('campus','faculty','department','course') NOT NULL DEFAULT 'campus',
  ADD COLUMN audience_department_id INT UNSIGNED NULL,
  ADD COLUMN audience_faculty VARCHAR(120) NULL,
  ADD KEY ix_announcements_department (audience_department_id),
  ADD CONSTRAINT fk_announcements_department FOREIGN KEY (audience_department_id)
    REFERENCES departments (id) ON DELETE CASCADE;

UPDATE announcements SET audience_type = 'course' WHERE course_id IS NOT NULL;
