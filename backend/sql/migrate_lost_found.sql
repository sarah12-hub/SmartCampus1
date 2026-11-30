-- Run once on databases created before lost-and-found reporting was added.
USE smart_campus_bukuru;

CREATE TABLE IF NOT EXISTS lost_found_reports (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_code   VARCHAR(24) NOT NULL,
  report_type   ENUM('lost','found') NOT NULL,
  created_by    INT UNSIGNED NOT NULL,
  item_name     VARCHAR(120) NOT NULL,
  category      VARCHAR(80) NOT NULL,
  description   TEXT NOT NULL,
  location      VARCHAR(160) NOT NULL,
  event_date    DATE NOT NULL,
  photo_name    VARCHAR(255) NULL,
  photo_stored  VARCHAR(80) NULL,
  photo_mime    VARCHAR(120) NULL,
  photo_size    INT UNSIGNED NULL,
  status        ENUM('open','matched','returned','closed') NOT NULL DEFAULT 'open',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
