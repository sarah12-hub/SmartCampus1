-- Run once on databases created before digital service queues were added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS queue_services (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name              VARCHAR(120) NOT NULL,
  category          VARCHAR(80) NOT NULL,
  description       VARCHAR(500) NULL,
  location          VARCHAR(160) NULL,
  opening_hours     VARCHAR(120) NULL,
  estimated_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  active            TINYINT(1) NOT NULL DEFAULT 1,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_queue_service_name (name),
  KEY ix_queue_services_active (active, category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS queue_tickets (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id  INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  ticket_code VARCHAR(24) NOT NULL,
  status      ENUM('waiting','called','completed','cancelled','skipped') NOT NULL DEFAULT 'waiting',
  note        VARCHAR(500) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  called_at   TIMESTAMP NULL,
  closed_at   TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_queue_ticket_code (ticket_code),
  KEY ix_queue_service_status_created (service_id, status, created_at, id),
  KEY ix_queue_user_status (user_id, status),
  CONSTRAINT fk_queue_ticket_service FOREIGN KEY (service_id) REFERENCES queue_services (id),
  CONSTRAINT fk_queue_ticket_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;

INSERT INTO queue_services (name, category, description, location, opening_hours, estimated_minutes) VALUES
 ('Registrar', 'Academic records', 'Registration, transcripts and student-record support.', 'Administration Block', 'Monday-Friday, 08:00-17:00', 10),
 ('Academic Office', 'Academic services', 'Course, timetable and academic-progression assistance.', 'Administration Block', 'Monday-Friday, 08:00-17:00', 12),
 ('Finance Office', 'Finance', 'Tuition, fees and payment support.', 'Administration Block', 'Monday-Friday, 08:00-16:00', 10),
 ('Library', 'Library', 'Library account, borrowing and research-support desk.', 'Central Library', 'Monday-Friday, 08:00-20:00', 8),
 ('ICT Support', 'Technology', 'Campus account, Wi-Fi and device-support desk.', 'ICT Centre', 'Monday-Friday, 08:00-17:00', 15)
ON DUPLICATE KEY UPDATE category = VALUES(category);
