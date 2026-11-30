# Smart Campus (Android + MySQL)

Android WebView app (HTML/JS) with a PHP + **MySQL** backend. There are **no demo records**: departments, programs and courses come from the database, students register themselves, and the registrar creates lecturers.

## 1. Set up the database and API (XAMPP)
1. Keep this project in `C:\xampp\htdocs\SmartCampusAppBukuru` (or update the API URL in `app/src/main/assets/www/js/config.js` if you use a different folder).
2. Start **Apache** and **MySQL** in XAMPP.
3. In phpMyAdmin, import `backend/sql/schema.sql`, then `backend/sql/seed.sql`. These create and populate `smart_campus_bukuru`; the default MySQL connection is root with an empty password.
4. Check `http://localhost/SmartCampusAppBukuru/backend/api/index.php/health`; it should show `{"ok":true}`. Check `http://localhost/SmartCampusAppBukuru/backend/api/index.php/meta` to verify the database is initialized.
5. The backend files are already served from this project's `backend` folder; do not copy them to another folder.

If you already have this app's database from an earlier version, run `backend/sql/migrate_announcements_audience.sql` once in phpMyAdmin before using the updated announcement feature. Do not import the full schema again over an existing database.
Run `backend/sql/migrate_lecture_pulse.sql`, `backend/sql/migrate_class_schedules.sql`, `backend/sql/migrate_assessments.sql`, `backend/sql/migrate_campus_issues_notifications.sql`, `backend/sql/migrate_digital_queues.sql`, `backend/sql/migrate_academic_warnings.sql`, `backend/sql/migrate_examinations.sql`, `backend/sql/migrate_lost_found.sql`, and `backend/sql/migrate_lecturer_evaluations.sql` once in phpMyAdmin to add newer features to an existing database. The migrations create the warning criteria and initial service-directory records.

## 2. Run the app
Android Studio -> Open this folder -> Run on an emulator.
- The emulator reaches your PC at `http://10.0.2.2/SmartCampusAppBukuru/backend/api` (default). The app adds `/index.php` and the API route automatically.
- On Android 17, allow the **local network** permission when prompted so the app can reach XAMPP on your computer.
- For a real phone on the same Wi-Fi, open **Server settings** and enter `http://<your-PC-IP>/SmartCampusAppBukuru/backend/api`. Allow Apache through Windows Firewall if prompted.

## 3. Accounts
- **Registrar (default account):** ID `SCU-REG-001` or `registrar@smartcampus.ac`, password `Registrar@2026` (you must change it at first sign-in).
- **Students:** use *Register* on the sign-in screen (department -> program). The ID and campus email are generated; the student is enrolled in their department's first-year courses.
- **Lecturers:** only the registrar creates them (Directory -> Create lecturer record), choosing a department and its courses. A temporary password is shown once; the lecturer must change it at first sign-in.
- Forgotten passwords: the registrar issues a temporary password from the Student/Lecturer directory.

## Courses and departments
Every course belongs to exactly one department, so a business department (e.g. Business Administration, Accounting & Finance) only has business courses. The registrar can add departments, programs and courses (Operations screen).

## Timetables, announcements and learning materials
- The registrar can upload a department or campus-wide timetable (PDF or CSV, up to 10 MB) from **Registrar Tasks -> Upload and publish a timetable**.
- The registrar can publish announcements to the whole campus, a faculty, a department, or a course. Lecturers can publish announcements only to courses assigned to them. Students and lecturers see matching campus, faculty, department, and course announcements.
- Lecturers can upload PDF, PowerPoint, Word, Excel or text materials (up to 10 MB) to their assigned courses. Students see files and announcements for courses they are enrolled in.
- **Lecture Pulse:** lecturers can open a course check-in with a short join code, see enrolled students check in, review anonymous confidence totals, and revisit recent session attendance and response summaries; students can check in and submit one confidence response per session.
- Structured weekly lecture slots are shared with students and lecturers; registrar scheduling rejects lecturer, classroom, and enrolled-student overlaps.
- Examination schedules can be created, rescheduled, completed, or cancelled by the registrar. Students and lecturers see only exams for their courses; room, course, and shared-student time conflicts are blocked, and enrolled students receive schedule notifications.
- The registrar can publish course evaluations with a response window. Enrolled students can submit once; response rows contain no student identifier, and aggregate ratings/comments remain hidden from lecturers and staff until five responses are received.
- Lecturers can publish course assignments; enrolled students submit files, and only the assigned lecturer can grade them. Submission revisions and grade changes are retained.
- Campus issue tickets and user notifications are stored per account; staff can update ticket status and resolution notes.
- **Digital service queues:** students/lecturers open **Campus Services**, choose an open counter, and tap **Get a queue ticket** to see their position and estimated wait; they can cancel while waiting. The registrar opens **Manage digital service queues**, selects a counter, calls the next ticket, then marks it complete or skips it with a reason. The person with the called ticket receives an in-app notification. Each account may hold one active ticket at a time.
- Early academic warnings scan actual completed Lecture Pulse sessions, overdue assignment submissions, and graded work against registrar-configurable thresholds. Results are visible only to the registrar and lecturers assigned to the course; staff record review or resolution actions, and the system does not make academic decisions automatically.
- **Lost and Found:** students and lecturers can open **Lost and Found** from their dashboard (or Campus Services), choose **I lost an item** or **I found an item**, and submit the item details and an optional photo. The registrar uses **Lost-and-Found ownership reviews** to review reports and verify claims. Matching uses category/item details/location/date; claim evidence is private, reporter identities are not exposed to other students, and item photos are available to verified match parties only after staff verification.
- Uploaded files are kept under the backend's private storage and are served through authenticated, role-checked API downloads. On Android 10+, downloads are saved in `Downloads/Smart Campus`; on older Android versions, they are saved in the app's downloads folder.

## QR attendance, attendance reports, AI assistant, study plan, campus analytics (phase 2)
Run `backend/sql/migrate_smart_campus_phase2.sql` once on an existing database (fresh installs get it from `schema.sql`). It adds the QR columns to Lecture Pulse sessions and the `ai_messages` and `material_views` tables. XAMPP's MariaDB accepts the file as is; on plain MySQL 8 follow the comment at the top of the file.

- **QR check-in:** starting a Lecture Pulse session shows a QR code (plus the 6-character class code as the no-camera alternative). The QR is session-specific, expires after `SC_QR_TTL` seconds (default 600), refreshes automatically while the screen is open, and a student can only be counted once per session. Enrolled students get an in-app notification when a session starts. Students scan it from **Join Lecture Pulse**; the Android app asks for camera permission only at that moment. If the device's WebView has no `BarcodeDetector`, the app says so and the class code is used instead.
- **Attendance reports** (replaces the old roll call that did not save anything): lecturers see per-student attendance for their own courses; the registrar can open any course (Registrar -> Attendance reports). Numbers come from completed Lecture Pulse sessions. Students see their own attendance in **My Study Plan**.
- **AI Academic Assistant** (students): needs an Anthropic API key on the server, set as an environment variable and never put in the app: `ANTHROPIC_API_KEY` (optional: `SC_AI_MODEL`, `SC_AI_URL`, `SC_AI_HOURLY_LIMIT`). With XAMPP on Windows, set it in Apache's environment (for example `SetEnv ANTHROPIC_API_KEY ...` in httpd.conf, or a system environment variable, then restart Apache); PHP needs the cURL extension enabled. Without a key the screen says the assistant is unavailable and no answer is invented. For a chosen course the assistant sees the course description and the text of `.txt` materials the lecturer uploaded (PDF/Word text is not read yet). It is told not to reveal other students' data, other people's marks, or exam answers, and it never receives other students' records. Conversations are stored per student, are visible only to that student, and can be deleted by them.
- **My Study Plan** (students): recommendations from the student's own attendance, graded assignments, overdue work and their own Lecture Pulse answers, with the lecturer's materials for that course (unopened ones first) and ready-made prompts for the assistant. Opening a material is recorded for the resource-usage statistics.
- **Campus Intelligence** (registrar): live counts, attendance trend, department and course performance, warnings, Lecture Pulse group totals, anonymous feedback summaries (hidden until a course has 5 responses), queue statistics, resource usage, lecturer activity, department/semester filters and CSV export. All figures are database queries.
- New learning material uploads now notify enrolled students.

## What is still not implemented
- Location check and facial verification for attendance (both optional in the spec; they need consent screens and secure biometric storage, so they were not added rather than added badly).
- Lecturer-written extra Pulse questions and "topics students struggle with": Pulse still has the single confidence question.
- Pulse confidence answers are stored with the student ID (the lecturer and staff only ever see group totals). Making them anonymous at database level would need a separate "has answered" table like the course evaluations use.
- AI reading of PDF/Word/PowerPoint materials, push notifications, direct messaging, appointments for queues, per-course student groups for timetable overlap beyond enrolled students, PDF export (CSV only), an administrator role separate from the registrar, and an audit log table.
- Timetable conflicts are detected and blocked, but alternative time slots are not suggested yet.

## Tests
`python backend/tests/run_tests.py` and `python backend/tests/run_tests_phase2.py` (need PHP; uses a temporary SQLite copy of the schema and tests uploads, access permissions, class/exam conflicts, assessments, anonymous lecturer evaluations, issue tickets, notification privacy, digital queues, academic warnings, and lost-and-found claim/photo permissions; the phase 2 script covers QR check-in, attendance reports, recommendations, the AI assistant against a local mock AI server, and campus analytics permissions).
