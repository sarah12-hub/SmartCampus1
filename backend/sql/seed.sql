-- Smart Campus - reference data + the default registrar account.
-- Import AFTER schema.sql.  This file contains NO student or lecturer records.
--
-- DEFAULT REGISTRAR LOGIN
--   email    : registrar@smartcampus.ac   (or ID: SCU-REG-001)
--   password : Registrar@2026
-- The app forces a password change on first sign-in.

USE smart_campus_bukuru;

-- ----------------------------------------------------------- service queues
INSERT INTO queue_services (name, category, description, location, opening_hours, estimated_minutes) VALUES
 ('Registrar', 'Academic records', 'Registration, transcripts and student-record support.', 'Administration Block', 'Monday-Friday, 08:00-17:00', 10),
 ('Academic Office', 'Academic services', 'Course, timetable and academic-progression assistance.', 'Administration Block', 'Monday-Friday, 08:00-17:00', 12),
 ('Finance Office', 'Finance', 'Tuition, fees and payment support.', 'Administration Block', 'Monday-Friday, 08:00-16:00', 10),
 ('Library', 'Library', 'Library account, borrowing and research-support desk.', 'Central Library', 'Monday-Friday, 08:00-20:00', 8),
 ('ICT Support', 'Technology', 'Campus account, Wi-Fi and device-support desk.', 'ICT Centre', 'Monday-Friday, 08:00-17:00', 15);

-- ---------------------------------------------------------------- departments
INSERT INTO departments (code, name, faculty, description) VALUES
 ('IT',  'Information Technology',            'Faculty of Computing & Informatics', 'Software, databases, networks and information systems.'),
 ('CS',  'Computer Science',                  'Faculty of Computing & Informatics', 'Algorithms, programming and the theory of computation.'),
 ('BA',  'Business Administration',           'Faculty of Business & Economics',    'Management, marketing, entrepreneurship and business law.'),
 ('AF',  'Accounting & Finance',              'Faculty of Business & Economics',    'Accounting, auditing, taxation and corporate finance.'),
 ('ET',  'Electronics & Telecommunications',  'Faculty of Engineering',             'Circuits, communication systems and embedded devices.');

-- ------------------------------------------------------------------- programs
INSERT INTO programs (department_id, name, duration_years) VALUES
 ((SELECT id FROM departments WHERE code='IT'), 'B.Sc. Information Technology', 4),
 ((SELECT id FROM departments WHERE code='CS'), 'B.Sc. Computer Science', 4),
 ((SELECT id FROM departments WHERE code='BA'), 'Bachelor of Business Administration', 4),
 ((SELECT id FROM departments WHERE code='BA'), 'Bachelor of Business Administration (Marketing)', 4),
 ((SELECT id FROM departments WHERE code='AF'), 'B.Sc. Accounting & Finance', 4),
 ((SELECT id FROM departments WHERE code='ET'), 'B.Eng. Electronics & Telecommunications', 4);

-- -------------------------------------------------------------------- courses
-- Every course belongs to the department it is taught in.

-- Information Technology
INSERT INTO courses (code, title, department_id, credits, year_level, semester, description) VALUES
 ('IT-101', 'Introduction to Information Technology', (SELECT id FROM departments WHERE code='IT'), 3, 1, 1, 'Computing concepts, hardware, software, networks and the role of IT in organisations.'),
 ('IT-102', 'Programming Fundamentals',               (SELECT id FROM departments WHERE code='IT'), 4, 1, 1, 'Problem solving, variables, control flow, functions and basic data structures.'),
 ('IT-103', 'Computer Hardware & Operating Systems',  (SELECT id FROM departments WHERE code='IT'), 3, 1, 1, 'Computer architecture, operating system concepts, installation and administration.'),
 ('IT-104', 'Mathematics for Computing',              (SELECT id FROM departments WHERE code='IT'), 3, 1, 1, 'Discrete mathematics, logic, sets and number systems for computing.'),
 ('IT-111', 'Web Fundamentals',                       (SELECT id FROM departments WHERE code='IT'), 3, 1, 2, 'HTML, CSS and JavaScript for building responsive web pages.'),
 ('IT-112', 'Database Fundamentals',                  (SELECT id FROM departments WHERE code='IT'), 3, 1, 2, 'Relational model, SQL, normalisation and basic database design.'),
 ('IT-201', 'Database Management Systems',            (SELECT id FROM departments WHERE code='IT'), 4, 2, 1, 'Query optimisation, indexing, transactions and concurrency control.'),
 ('IT-202', 'Computer Networks',                      (SELECT id FROM departments WHERE code='IT'), 3, 2, 1, 'Network models, TCP/IP, routing, switching and network services.');

-- Computer Science
INSERT INTO courses (code, title, department_id, credits, year_level, semester, description) VALUES
 ('CS-101', 'Introduction to Computer Science',       (SELECT id FROM departments WHERE code='CS'), 3, 1, 1, 'Overview of computer science, computational thinking and programming in Python.'),
 ('CS-102', 'Programming I',                          (SELECT id FROM departments WHERE code='CS'), 4, 1, 1, 'Structured and object-oriented programming with an emphasis on clean code.'),
 ('CS-103', 'Discrete Mathematics',                   (SELECT id FROM departments WHERE code='CS'), 3, 1, 1, 'Proofs, relations, graphs, counting and recurrence.'),
 ('CS-104', 'Calculus & Linear Algebra',              (SELECT id FROM departments WHERE code='CS'), 3, 1, 1, 'Differentiation, integration, vectors and matrices.'),
 ('CS-111', 'Programming II',                         (SELECT id FROM departments WHERE code='CS'), 4, 1, 2, 'Data structures, recursion, files and exception handling.'),
 ('CS-201', 'Data Structures & Algorithms',           (SELECT id FROM departments WHERE code='CS'), 4, 2, 1, 'Lists, trees, graphs, sorting, searching and complexity analysis.'),
 ('CS-202', 'Computer Organization',                  (SELECT id FROM departments WHERE code='CS'), 3, 2, 1, 'Digital logic, processor design, memory hierarchy and assembly language.');

-- Business Administration (business courses)
INSERT INTO courses (code, title, department_id, credits, year_level, semester, description) VALUES
 ('BA-101', 'Principles of Management',               (SELECT id FROM departments WHERE code='BA'), 3, 1, 1, 'Planning, organising, leading and controlling in modern organisations.'),
 ('BA-102', 'Financial Accounting I',                 (SELECT id FROM departments WHERE code='BA'), 3, 1, 1, 'The accounting cycle, financial statements and basic bookkeeping.'),
 ('BA-103', 'Microeconomics',                         (SELECT id FROM departments WHERE code='BA'), 3, 1, 1, 'Demand and supply, consumer behaviour, firms and market structures.'),
 ('BA-104', 'Business Communication',                 (SELECT id FROM departments WHERE code='BA'), 2, 1, 1, 'Professional writing, presentations, meetings and negotiation.'),
 ('BA-111', 'Principles of Marketing',                (SELECT id FROM departments WHERE code='BA'), 3, 1, 2, 'Market analysis, segmentation, the marketing mix and consumer insight.'),
 ('BA-112', 'Business Law',                           (SELECT id FROM departments WHERE code='BA'), 3, 1, 2, 'Contracts, company law, employment law and commercial regulation.'),
 ('BA-201', 'Organizational Behaviour',               (SELECT id FROM departments WHERE code='BA'), 3, 2, 1, 'Motivation, teams, leadership and culture in the workplace.'),
 ('BA-202', 'Entrepreneurship & Small Business',      (SELECT id FROM departments WHERE code='BA'), 3, 2, 1, 'Business ideas, business plans, start-up finance and growth.');

-- Accounting & Finance (business courses)
INSERT INTO courses (code, title, department_id, credits, year_level, semester, description) VALUES
 ('AF-101', 'Financial Accounting I',                 (SELECT id FROM departments WHERE code='AF'), 3, 1, 1, 'Recording transactions and preparing financial statements.'),
 ('AF-102', 'Business Mathematics & Statistics',      (SELECT id FROM departments WHERE code='AF'), 3, 1, 1, 'Interest, annuities, descriptive statistics and probability for business.'),
 ('AF-103', 'Introduction to Economics',              (SELECT id FROM departments WHERE code='AF'), 3, 1, 1, 'Core micro and macro economic concepts.'),
 ('AF-104', 'Principles of Management',               (SELECT id FROM departments WHERE code='AF'), 3, 1, 1, 'Management functions and organisational structures.'),
 ('AF-111', 'Cost & Management Accounting',           (SELECT id FROM departments WHERE code='AF'), 3, 1, 2, 'Costing methods, budgeting and decision making.'),
 ('AF-201', 'Corporate Finance',                      (SELECT id FROM departments WHERE code='AF'), 4, 2, 1, 'Capital budgeting, cost of capital and financial markets.'),
 ('AF-202', 'Taxation',                               (SELECT id FROM departments WHERE code='AF'), 3, 2, 1, 'Income tax, VAT and tax compliance for individuals and companies.');

-- Electronics & Telecommunications
INSERT INTO courses (code, title, department_id, credits, year_level, semester, description) VALUES
 ('ET-101', 'Circuit Analysis I',                     (SELECT id FROM departments WHERE code='ET'), 4, 1, 1, 'Ohm and Kirchhoff laws, network theorems and DC/AC circuit analysis.'),
 ('ET-102', 'Engineering Mathematics I',              (SELECT id FROM departments WHERE code='ET'), 4, 1, 1, 'Calculus, complex numbers and differential equations for engineers.'),
 ('ET-103', 'Digital Electronics',                    (SELECT id FROM departments WHERE code='ET'), 3, 1, 1, 'Boolean algebra, logic gates, flip-flops and counters.'),
 ('ET-104', 'Engineering Drawing & Workshop Practice', (SELECT id FROM departments WHERE code='ET'), 2, 1, 1, 'Technical drawing, soldering and basic workshop skills.'),
 ('ET-111', 'Analog Electronics',                     (SELECT id FROM departments WHERE code='ET'), 3, 1, 2, 'Diodes, transistors and amplifier design.'),
 ('ET-201', 'Communication Systems',                  (SELECT id FROM departments WHERE code='ET'), 4, 2, 1, 'Modulation, noise, transmission media and multiplexing.'),
 ('ET-202', 'Microcontrollers & Embedded Systems',    (SELECT id FROM departments WHERE code='ET'), 3, 2, 1, 'Microcontroller architecture, interfacing and embedded programming.');

-- ----------------------------------------------------- default registrar account
INSERT INTO users (public_id, role, full_name, email, personal_email, phone, password_hash, must_change_password)
VALUES ('SCU-REG-001', 'registrar', 'Academic Registrar', 'registrar@smartcampus.ac', 'registrar@smartcampus.ac', NULL,
        '$2y$10$jJPcSI0nRnhFy9M1FPCBTuOni5gy5C7nrlM0D8gJ50WjV7phsN0hu', 1);
