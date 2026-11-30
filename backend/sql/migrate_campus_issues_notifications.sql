-- Run once on databases created before issue tracking and notifications were added.
USE smart_campus_bukuru;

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
