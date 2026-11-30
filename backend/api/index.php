<?php
declare(strict_types=1);

// Smart Campus REST API.
// Call it as   http://<server>/smartcampus-api/index.php/<route>
require __DIR__ . '/../lib.php';

// CORS: the Android app loads from file://, so every origin must be allowed.
// Requests are authorised by a bearer token, not by cookies.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Max-Age: 600');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

set_exception_handler(function (Throwable $e) {
    if ($e instanceof ApiError) {
        respond(['error' => $e->getMessage()], $e->status);
    }
    error_log('[smartcampus] ' . $e);
    respond(['error' => 'The server could not complete the request. Check that MySQL is running and the database is imported.'], 500);
});

function request_path(): string {
    if (!empty($_SERVER['PATH_INFO'])) return $_SERVER['PATH_INFO'];
    $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $pos = strpos($uri, 'index.php');
    return $pos === false ? '/' : (substr($uri, $pos + strlen('index.php')) ?: '/');
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = '/' . trim(request_path(), '/');

/** Creates a users row plus role rows in one transaction, retrying on ID clashes. */
function create_account(string $role, string $idPrefix, int $pad, string $fullName, string $personalEmail,
                        ?string $phone, string $password, bool $mustChange, ?int $createdBy, callable $extra): array {
    if (q('SELECT 1 FROM users WHERE lower(personal_email) = ? OR lower(email) = ?', [$personalEmail, $personalEmail])->fetch()) {
        fail(409, 'This email is already registered.');
    }
    $hash = password_hash($password, PASSWORD_BCRYPT);
    $pdo = db();
    for ($attempt = 0; $attempt < 10; $attempt++) {
        $publicId = next_public_id($idPrefix, $pad, $attempt);
        preg_match('/(\d+)$/', $publicId, $m);
        $email = slugify($fullName, $role) . '.' . $m[1] . '@' . cfg('email_domain');
        $pdo->beginTransaction();
        try {
            q('INSERT INTO users (public_id, role, full_name, email, personal_email, phone, password_hash, must_change_password, created_by)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [$publicId, $role, $fullName, $email, $personalEmail, $phone, $hash, $mustChange ? 1 : 0, $createdBy]);
            $userId = (int)$pdo->lastInsertId();
            $extra($userId);
            $pdo->commit();
            return [$userId, $publicId, $email];
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            if (!is_duplicate($e)) throw $e;
            if (q('SELECT 1 FROM users WHERE lower(personal_email) = ?', [$personalEmail])->fetch()) fail(409, 'This email is already registered.');
        }
    }
    fail(409, 'Could not allocate a unique ID. Please try again.');
}

function department_or_fail(int $id): array {
    $d = q('SELECT * FROM departments WHERE id = ?', [$id])->fetch();
    if (!$d) fail(422, 'Choose a valid department.');
    return $d;
}

function course_json(array $c): array {
    return ['id' => (int)$c['id'], 'code' => $c['code'], 'title' => $c['title'], 'departmentId' => (int)$c['department_id'],
            'credits' => (int)$c['credits'], 'yearLevel' => (int)$c['year_level'], 'semester' => (int)$c['semester'],
            'description' => (string)$c['description'], 'lecturers' => []];
}

function schedule_conflicts(int $courseId, int $lecturerId, string $weekday, string $startsAt, string $endsAt,
                            string $classroom, string $year, int $semester): array {
    $rows = q("SELECT s.id, s.course_id, s.lecturer_id, s.classroom, s.starts_at, s.ends_at,
                      c.code AS course_code, u.full_name AS lecturer_name
               FROM class_schedules s
               JOIN courses c ON c.id = s.course_id
               JOIN users u ON u.id = s.lecturer_id
               WHERE s.active = 1 AND s.weekday = ? AND s.academic_year = ? AND s.semester = ?
                 AND s.starts_at < ? AND s.ends_at > ?",
              [$weekday, $year, $semester, $endsAt, $startsAt])->fetchAll();
    $conflicts = [];
    foreach ($rows as $row) {
        $existingCourse = (int)$row['course_id'];
        if ((int)$row['lecturer_id'] === $lecturerId) {
            $conflicts[] = ['type' => 'lecturer', 'message' => $row['lecturer_name'] . ' is already teaching ' . $row['course_code'] . ' at this time.'];
        }
        if (mb_strtolower(trim((string)$row['classroom'])) === mb_strtolower(trim($classroom))) {
            $conflicts[] = ['type' => 'classroom', 'message' => 'Classroom ' . $classroom . ' is already booked for ' . $row['course_code'] . '.'];
        }
        if (q(
            'SELECT 1 FROM enrollments a JOIN enrollments b ON b.student_id = a.student_id
             WHERE a.course_id = ? AND b.course_id = ? AND a.academic_year = ? AND b.academic_year = ?
               AND a.semester = ? AND b.semester = ? LIMIT 1',
            [$courseId, $existingCourse, $year, $year, $semester, $semester]
        )->fetch()) {
            $conflicts[] = ['type' => 'students', 'message' => 'Students enrolled in ' . $row['course_code'] . ' would have overlapping classes.'];
        }
    }
    return $conflicts;
}

function schedule_json(array $row): array {
    return [
        'id' => (int)$row['id'], 'courseId' => (int)$row['course_id'],
        'course' => $row['course_code'], 'title' => $row['course_title'],
        'lecturerId' => (int)$row['lecturer_id'], 'lecturer' => $row['lecturer_name'],
        'weekday' => $row['weekday'], 'time' => substr($row['starts_at'], 0, 5) . ' - ' . substr($row['ends_at'], 0, 5),
        'startTime' => substr($row['starts_at'], 0, 5), 'endTime' => substr($row['ends_at'], 0, 5),
        'room' => $row['classroom'], 'academicYear' => $row['academic_year'], 'semester' => (int)$row['semester'],
    ];
}

function schedules_for(array $user): array {
    $where = '';
    $params = [academic_year(), current_semester()];
    if ($user['role'] === 'student') {
        $where = ' AND s.course_id IN (SELECT course_id FROM enrollments WHERE student_id = ? AND academic_year = ? AND semester = ?)';
        $params[] = $user['id'];
        $params[] = academic_year();
        $params[] = current_semester();
    } elseif ($user['role'] === 'lecturer') {
        $where = ' AND s.lecturer_id = ?';
        $params[] = $user['id'];
    }
    $rows = q("SELECT s.*, c.code AS course_code, c.title AS course_title, u.full_name AS lecturer_name
               FROM class_schedules s JOIN courses c ON c.id = s.course_id
               JOIN users u ON u.id = s.lecturer_id
               WHERE s.active = 1 AND s.academic_year = ? AND s.semester = ?" . $where . "
               ORDER BY CASE s.weekday WHEN 'Mon' THEN 1 WHEN 'Tue' THEN 2 WHEN 'Wed' THEN 3
                        WHEN 'Thu' THEN 4 WHEN 'Fri' THEN 5 WHEN 'Sat' THEN 6 ELSE 7 END, s.starts_at, c.code",
              $params)->fetchAll();
    return array_map('schedule_json', $rows);
}

function assignments_for(array $user): array {
    if ($user['role'] === 'student') {
        $rows = q("SELECT a.*, c.code AS course_code, c.title AS course_title
                   FROM assignments a JOIN courses c ON c.id = a.course_id
                   WHERE a.status = 'published'
                     AND a.course_id IN (SELECT course_id FROM enrollments WHERE student_id = ? AND academic_year = ? AND semester = ?)
                   ORDER BY a.due_at, a.id", [$user['id'], academic_year(), current_semester()])->fetchAll();
    } elseif ($user['role'] === 'lecturer') {
        $rows = q('SELECT a.*, c.code AS course_code, c.title AS course_title
                   FROM assignments a JOIN courses c ON c.id = a.course_id
                   WHERE a.lecturer_id = ? ORDER BY a.due_at DESC, a.id DESC', [$user['id']])->fetchAll();
    } else {
        return [];
    }

    $result = [];
    foreach ($rows as $row) {
        $item = [
            'id' => (int)$row['id'], 'courseId' => (int)$row['course_id'],
            'courseCode' => $row['course_code'], 'courseTitle' => $row['course_title'],
            'title' => $row['title'], 'instructions' => $row['instructions'],
            'dueAt' => $row['due_at'], 'maxScore' => (float)$row['max_score'],
            'status' => $row['status'], 'submissions' => [],
        ];
        if ($user['role'] === 'student') {
            $submission = q('SELECT id, revision, original_name, submitted_at, grade, feedback
                             FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?
                             ORDER BY revision DESC LIMIT 1', [$row['id'], $user['id']])->fetch();
            if ($submission) {
                $item['mySubmission'] = [
                    'id' => (int)$submission['id'], 'revision' => (int)$submission['revision'],
                    'filename' => $submission['original_name'], 'submittedAt' => $submission['submitted_at'],
                    'grade' => $submission['grade'] === null ? null : (float)$submission['grade'],
                    'feedback' => $submission['feedback'],
                ];
            } else {
                $item['mySubmission'] = null;
            }
        } else {
            foreach (q('SELECT s.id, s.revision, s.original_name, s.submitted_at, s.grade, s.feedback,
                               u.public_id, u.full_name
                        FROM assignment_submissions s JOIN users u ON u.id = s.student_id
                        WHERE s.assignment_id = ? ORDER BY u.full_name, s.revision DESC', [$row['id']])->fetchAll() as $submission) {
                $item['submissions'][] = [
                    'id' => (int)$submission['id'], 'revision' => (int)$submission['revision'],
                    'studentId' => $submission['public_id'], 'studentName' => $submission['full_name'],
                    'filename' => $submission['original_name'], 'submittedAt' => $submission['submitted_at'],
                    'grade' => $submission['grade'] === null ? null : (float)$submission['grade'],
                    'feedback' => $submission['feedback'],
                ];
            }
        }
        $result[] = $item;
    }
    return $result;
}

function exams_for(array $user): array {
    $params = [];
    $where = '';
    if ($user['role'] === 'student') {
        $where = ' WHERE EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = x.course_id AND e.student_id = ? AND e.academic_year = x.academic_year AND e.semester = x.semester)';
        $params[] = $user['id'];
    } elseif ($user['role'] === 'lecturer') {
        $where = ' WHERE EXISTS (SELECT 1 FROM lecturer_courses lc WHERE lc.course_id = x.course_id AND lc.lecturer_id = ?)';
        $params[] = $user['id'];
    }
    $rows = q('SELECT x.*, c.code AS course_code, c.title AS course_title
               FROM examinations x JOIN courses c ON c.id = x.course_id' . $where . '
               ORDER BY x.starts_at, c.code', $params)->fetchAll();
    return array_map(fn($r) => [
        'id' => (int)$r['id'], 'courseId' => (int)$r['course_id'], 'courseCode' => $r['course_code'],
        'courseTitle' => $r['course_title'], 'title' => $r['title'],
        'date' => date('D, M j, Y', strtotime($r['starts_at'])),
        'time' => date('H:i', strtotime($r['starts_at'])) . ' - ' . date('H:i', strtotime($r['ends_at'])),
        'dayName' => date('l', strtotime($r['starts_at'])), 'startsAt' => $r['starts_at'],
        'endsAt' => $r['ends_at'], 'durationMinutes' => (int)((strtotime($r['ends_at']) - strtotime($r['starts_at'])) / 60),
        'duration' => (int)((strtotime($r['ends_at']) - strtotime($r['starts_at'])) / 60) . ' minutes',
        'venue' => $r['venue'], 'academicYear' => $r['academic_year'], 'semester' => (int)$r['semester'],
        'status' => $r['status'],
    ], $rows);
}

function evaluations_for(array $user): array {
    $params = [];
    $where = '';
    if ($user['role'] === 'student') {
        $where = ' WHERE e.course_id IN (SELECT course_id FROM enrollments WHERE student_id = ?)';
        $params[] = $user['id'];
    } elseif ($user['role'] === 'lecturer') {
        $where = ' WHERE e.course_id IN (SELECT course_id FROM lecturer_courses WHERE lecturer_id = ?)';
        $params[] = $user['id'];
    }
    $rows = q('SELECT e.id, e.course_id, e.title, e.opens_at, e.closes_at, e.status,
                      c.code AS course_code, c.title AS course_title
               FROM lecturer_evaluations e JOIN courses c ON c.id = e.course_id' . $where . '
               ORDER BY e.closes_at DESC, e.id DESC', $params)->fetchAll();
    return array_map(static function ($r) use ($user) {
        $item = [
            'id' => (int)$r['id'], 'courseId' => (int)$r['course_id'],
            'courseCode' => $r['course_code'], 'courseTitle' => $r['course_title'],
            'title' => $r['title'], 'opensAt' => $r['opens_at'], 'closesAt' => $r['closes_at'],
            'status' => $r['status'],
        ];
        if ($user['role'] === 'student') {
            $item['submitted'] = (bool)q('SELECT 1 FROM lecturer_evaluation_submissions WHERE evaluation_id = ? AND student_id = ?',
                                         [$r['id'], $user['id']])->fetch();
            $now = date('Y-m-d H:i:s');
            $item['acceptingResponses'] = $r['status'] === 'open' && $r['opens_at'] <= $now && $r['closes_at'] >= $now;
        } else {
            $item['responseCount'] = (int)q('SELECT COUNT(*) FROM lecturer_evaluation_responses WHERE evaluation_id = ?', [$r['id']])->fetchColumn();
            $item['resultsSuppressed'] = $item['responseCount'] < 5;
        }
        return $item;
    }, $rows);
}

function evaluation_results_for(int $evaluationId): array {
    $form = q('SELECT e.id, e.title, e.course_id, c.code AS course_code, c.title AS course_title
               FROM lecturer_evaluations e JOIN courses c ON c.id = e.course_id WHERE e.id = ?', [$evaluationId])->fetch();
    if (!$form) fail(404, 'Evaluation form not found.');
    $count = (int)q('SELECT COUNT(*) FROM lecturer_evaluation_responses WHERE evaluation_id = ?', [$evaluationId])->fetchColumn();
    $out = ['evaluationId' => $evaluationId, 'title' => $form['title'],
            'courseCode' => $form['course_code'], 'courseTitle' => $form['course_title'],
            'responseCount' => $count, 'suppressed' => $count < 5];
    if ($count < 5) {
        $out['averages'] = null;
        $out['comments'] = [];
        return $out;
    }
    $avg = q('SELECT AVG(lesson_clarity) AS lesson_clarity, AVG(communication) AS communication,
                     AVG(learning_materials) AS learning_materials, AVG(engagement) AS engagement
              FROM lecturer_evaluation_responses WHERE evaluation_id = ?', [$evaluationId])->fetch();
    $out['averages'] = [
        'lessonClarity' => round((float)$avg['lesson_clarity'], 2),
        'communication' => round((float)$avg['communication'], 2),
        'learningMaterials' => round((float)$avg['learning_materials'], 2),
        'engagement' => round((float)$avg['engagement'], 2),
    ];
    $out['comments'] = array_values(array_filter(array_map(fn($r) => trim((string)$r['comment']),
        q('SELECT comment FROM lecturer_evaluation_responses WHERE evaluation_id = ? AND comment IS NOT NULL ORDER BY id DESC LIMIT 50',
          [$evaluationId])->fetchAll())));
    return $out;
}

function exam_input(array $in): array {
    $courseId = int_field($in, 'courseId', 'Course');
    if (!q('SELECT 1 FROM courses WHERE id = ?', [$courseId])->fetch()) fail(422, 'Choose a valid course.');
    $title = str_field($in, 'title', 'Exam title', 2, 160);
    $venue = str_field($in, 'venue', 'Venue', 2, 160);
    $startText = trim((string)($in['startsAt'] ?? ''));
    $endText = trim((string)($in['endsAt'] ?? ''));
    $start = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $startText);
    $startErrors = DateTimeImmutable::getLastErrors();
    $end = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $endText);
    $endErrors = DateTimeImmutable::getLastErrors();
    if (!$start || !$end || ($startErrors !== false && ($startErrors['warning_count'] || $startErrors['error_count']))
        || ($endErrors !== false && ($endErrors['warning_count'] || $endErrors['error_count']))
        || $start->format('Y-m-d\TH:i') !== $startText || $end->format('Y-m-d\TH:i') !== $endText) {
        fail(422, 'Enter valid exam start and end dates.');
    }
    $minutes = (int)(($end->getTimestamp() - $start->getTimestamp()) / 60);
    if ($minutes < 30 || $minutes > 480) fail(422, 'Exam duration must be between 30 minutes and 8 hours.');
    $year = trim((string)($in['academicYear'] ?? academic_year()));
    if (!preg_match('/^(\d{4})-(\d{4})$/', $year, $match) || (int)$match[2] !== (int)$match[1] + 1) {
        fail(422, 'Academic year must be in YYYY-YYYY format.');
    }
    $semester = int_field($in, 'semester', 'Semester', 1, 2);
    return [$courseId, $title, $start->format('Y-m-d H:i:s'), $end->format('Y-m-d H:i:s'),
            $venue, $year, $semester, $start, $end];
}

function exam_conflicts(int $courseId, string $start, string $end, string $venue, string $year, int $semester, ?int $excludeId = null): array {
    $params = [$year, $semester, $end, $start, $courseId, $courseId, $year, $semester, $venue];
    $exclude = '';
    if ($excludeId !== null) {
        $exclude = ' AND x.id <> ?';
        $params[] = $excludeId;
    }
    $rows = q("SELECT x.id, x.course_id, x.title, x.venue, x.starts_at, x.ends_at,
                      c.code AS course_code, c.title AS course_title
               FROM examinations x JOIN courses c ON c.id = x.course_id
               WHERE x.status = 'scheduled' AND x.academic_year = ? AND x.semester = ?
                 AND x.starts_at < ? AND x.ends_at > ?
                 AND (x.course_id = ?
                      OR EXISTS (SELECT 1 FROM enrollments a JOIN enrollments b
                                 ON b.student_id = a.student_id AND b.academic_year = a.academic_year AND b.semester = a.semester
                                 WHERE a.course_id = ? AND b.course_id = x.course_id
                                   AND a.academic_year = ? AND a.semester = ?)
                      OR LOWER(TRIM(x.venue)) = LOWER(TRIM(?)))" . $exclude,
              $params)->fetchAll();
    $conflicts = [];
    foreach ($rows as $row) {
        if (mb_strtolower(trim((string)$row['venue'])) === mb_strtolower(trim($venue))) {
            $conflicts[] = ['type' => 'venue', 'message' => $row['venue'] . ' is already booked for ' . $row['course_code'] . ' at this time.'];
        }
        if ((int)$row['course_id'] === $courseId) {
            $conflicts[] = ['type' => 'course', 'message' => $row['course_code'] . ' already has an exam at this time.'];
        } elseif (q('SELECT 1 FROM enrollments a JOIN enrollments b ON b.student_id = a.student_id
                    WHERE a.course_id = ? AND b.course_id = ? AND a.academic_year = ? AND b.academic_year = ?
                      AND a.semester = ? AND b.semester = ? LIMIT 1',
                   [$courseId, $row['course_id'], $year, $year, $semester, $semester])->fetch()) {
            $conflicts[] = ['type' => 'students', 'message' => 'Students in ' . $row['course_code'] . ' would have overlapping exams.'];
        }
    }
    return $conflicts;
}

function lecture_pulse_history_for(array $user): array {
    if ($user['role'] !== 'lecturer') return [];
    $rows = q("SELECT s.id, s.status, s.created_at, s.closed_at, c.code AS course_code, c.title AS course_title,
                      (SELECT COUNT(*) FROM lecture_pulse_attendance a WHERE a.session_id = s.id) AS attendance_count,
                      (SELECT COUNT(*) FROM lecture_pulse_responses r WHERE r.session_id = s.id) AS response_count,
                      (SELECT COUNT(*) FROM lecture_pulse_responses r WHERE r.session_id = s.id AND r.confidence = 'unsure') AS unsure_count,
                      (SELECT COUNT(*) FROM lecture_pulse_responses r WHERE r.session_id = s.id AND r.confidence = 'getting_it') AS getting_it_count,
                      (SELECT COUNT(*) FROM lecture_pulse_responses r WHERE r.session_id = s.id AND r.confidence = 'confident') AS confident_count
               FROM lecture_pulse_sessions s JOIN courses c ON c.id = s.course_id
               WHERE s.lecturer_id = ? ORDER BY s.created_at DESC, s.id DESC LIMIT 50", [$user['id']])->fetchAll();
    return array_map(fn($r) => [
        'sessionId' => (int)$r['id'], 'courseCode' => $r['course_code'], 'courseTitle' => $r['course_title'],
        'status' => $r['status'], 'startedAt' => $r['created_at'], 'closedAt' => $r['closed_at'],
        'attendanceCount' => (int)$r['attendance_count'], 'responseCount' => (int)$r['response_count'],
        'confidence' => ['unsure' => (int)$r['unsure_count'], 'getting_it' => (int)$r['getting_it_count'],
                         'confident' => (int)$r['confident_count']],
    ], $rows);
}

function queue_services_for(): array {
    $rows = q('SELECT id, name, category, description, location, opening_hours, estimated_minutes, active
               FROM queue_services ORDER BY category, name')->fetchAll();
    return array_map(fn($r) => [
        'id' => (int)$r['id'], 'name' => $r['name'], 'category' => $r['category'],
        'description' => $r['description'], 'location' => $r['location'],
        'hours' => $r['opening_hours'], 'estimatedMinutes' => (int)$r['estimated_minutes'],
        'active' => (bool)$r['active'],
    ], $rows);
}

function queue_ticket_json(array $r, ?int $position = null, ?int $waitMinutes = null): array {
    return [
        'id' => (int)$r['id'], 'ticketCode' => $r['ticket_code'], 'serviceId' => (int)$r['service_id'],
        'serviceName' => $r['service_name'], 'status' => $r['status'],
        'position' => $position, 'estimatedWaitMinutes' => $waitMinutes,
        'createdAt' => $r['created_at'], 'calledAt' => $r['called_at'],
        'note' => $r['note'],
    ];
}

function queue_ticket_for_user(int $userId): ?array {
    $ticket = q("SELECT t.*, s.name AS service_name, s.estimated_minutes
                 FROM queue_tickets t JOIN queue_services s ON s.id = t.service_id
                 WHERE t.user_id = ? AND t.status IN ('waiting','called')
                 ORDER BY t.created_at DESC, t.id DESC LIMIT 1", [$userId])->fetch();
    if (!$ticket) return null;
    $position = null;
    $wait = 0;
    if ($ticket['status'] === 'waiting') {
        $position = (int)q("SELECT COUNT(*) FROM queue_tickets
                            WHERE service_id = ? AND status = 'waiting'
                              AND (created_at < ? OR (created_at = ? AND id <= ?))",
                           [$ticket['service_id'], $ticket['created_at'], $ticket['created_at'], $ticket['id']])->fetchColumn();
        $wait = $position * (int)$ticket['estimated_minutes'];
    }
    return queue_ticket_json($ticket, $position, $wait);
}

function queue_board_for(int $serviceId): array {
    $service = q('SELECT id, name, active, estimated_minutes FROM queue_services WHERE id = ?', [$serviceId])->fetch();
    if (!$service) fail(404, 'Queue service not found.');
    $rows = q("SELECT t.id, t.service_id, t.ticket_code, t.status, t.note, t.created_at, t.called_at,
                      s.name AS service_name, u.full_name, u.public_id
               FROM queue_tickets t JOIN queue_services s ON s.id = t.service_id
               JOIN users u ON u.id = t.user_id
               WHERE t.service_id = ? AND t.status IN ('waiting','called')
               ORDER BY CASE t.status WHEN 'called' THEN 0 ELSE 1 END, t.created_at, t.id",
              [$serviceId])->fetchAll();
    $waiting = 0;
    $called = 0;
    foreach ($rows as $r) {
        if ($r['status'] === 'waiting') $waiting++;
        if ($r['status'] === 'called') $called++;
    }
    $driver = db()->getAttribute(PDO::ATTR_DRIVER_NAME);
    $completedToday = (int)q($driver === 'mysql'
        ? "SELECT COUNT(*) FROM queue_tickets WHERE service_id = ? AND status = 'completed' AND DATE(closed_at) = CURDATE()"
        : "SELECT COUNT(*) FROM queue_tickets WHERE service_id = ? AND status = 'completed' AND date(closed_at) = date('now','localtime')",
        [$serviceId])->fetchColumn();
    $waitSamples = [];
    foreach (q("SELECT created_at, called_at, closed_at FROM queue_tickets
                WHERE service_id = ? AND status = 'completed' AND called_at IS NOT NULL
                ORDER BY closed_at DESC LIMIT 500", [$serviceId])->fetchAll() as $r) {
        $minutes = (int)round((strtotime($r['called_at']) - strtotime($r['created_at'])) / 60);
        if ($minutes >= 0) $waitSamples[] = $minutes;
    }
    $averageWait = $waitSamples ? (int)round(array_sum($waitSamples) / count($waitSamples)) : null;
    $tickets = [];
    foreach ($rows as $r) {
        $ticket = queue_ticket_json($r, null, null);
        $ticket['studentName'] = $r['full_name'];
        $ticket['studentId'] = $r['public_id'];
        if ($r['status'] === 'waiting') {
            $ahead = 0;
            foreach ($rows as $other) {
                if ($other['status'] === 'waiting' &&
                    ($other['created_at'] < $r['created_at'] || ($other['created_at'] === $r['created_at'] && (int)$other['id'] < (int)$r['id']))) $ahead++;
            }
            $ticket['position'] = $ahead + 1;
            $ticket['estimatedWaitMinutes'] = ($ahead + 1) * (int)$service['estimated_minutes'];
        }
        $tickets[] = $ticket;
    }
    return [
        'service' => ['id' => (int)$service['id'], 'name' => $service['name'], 'active' => (bool)$service['active'],
                      'estimatedMinutes' => (int)$service['estimated_minutes']],
        'tickets' => $tickets,
        'stats' => ['waiting' => $waiting, 'called' => $called, 'completedToday' => $completedToday, 'averageWaitMinutes' => $averageWait],
    ];
}

function academic_warning_settings_for(): array {
    $r = q('SELECT max_absences, max_missing_assignments, min_average_grade
            FROM academic_warning_settings WHERE id = 1')->fetch();
    if (!$r) throw new RuntimeException('Academic warning settings are missing from the database.');
    return ['maxAbsences' => (int)$r['max_absences'],
            'maxMissingAssignments' => (int)$r['max_missing_assignments'],
            'minAverageGrade' => (float)$r['min_average_grade']];
}

function academic_warnings_for(array $user): array {
    if (!in_array($user['role'], ['registrar', 'lecturer'], true)) return [];
    $scope = '';
    $params = [];
    if ($user['role'] === 'lecturer') {
        $scope = ' AND w.course_id IN (SELECT course_id FROM lecturer_courses WHERE lecturer_id = ?)';
        $params[] = $user['id'];
    }
    $rows = q("SELECT w.id, w.category, w.message, w.evidence, w.status, w.flagged_at, w.last_seen_at,
                      c.id AS course_id, c.code AS course_code, c.title AS course_title,
                      u.public_id AS student_id, u.full_name AS student_name,
                      (SELECT a.status FROM academic_warning_actions a WHERE a.warning_id = w.id ORDER BY a.created_at DESC, a.id DESC LIMIT 1) AS action_status,
                      (SELECT a.note FROM academic_warning_actions a WHERE a.warning_id = w.id ORDER BY a.created_at DESC, a.id DESC LIMIT 1) AS action_note
               FROM academic_warnings w JOIN courses c ON c.id = w.course_id
               JOIN users u ON u.id = w.student_id
               WHERE w.status <> 'resolved'" . $scope . "
               ORDER BY CASE w.status WHEN 'open' THEN 0 ELSE 1 END, w.flagged_at DESC, w.id DESC LIMIT 300",
              $params)->fetchAll();
    return array_map(fn($r) => [
        'id' => (int)$r['id'], 'category' => $r['category'], 'message' => $r['message'],
        'evidence' => $r['evidence'], 'status' => $r['status'], 'flaggedAt' => $r['flagged_at'],
        'lastSeenAt' => $r['last_seen_at'], 'courseId' => (int)$r['course_id'],
        'courseCode' => $r['course_code'], 'courseTitle' => $r['course_title'],
        'studentId' => $r['student_id'], 'studentName' => $r['student_name'],
        'followUpStatus' => $r['action_status'], 'followUpNote' => $r['action_note'],
    ], $rows);
}

function lost_found_match_score(array $report, array $candidate): int {
    if (mb_strtolower(trim($report['category'])) !== mb_strtolower(trim($candidate['category']))) return 0;
    $stop = ['with', 'from', 'that', 'this', 'item', 'found', 'lost', 'near', 'the', 'and', 'for'];
    $tokens = static function (string $text) use ($stop): array {
        $parts = preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return array_values(array_unique(array_filter($parts, fn($part) => mb_strlen($part) > 2 && !in_array($part, $stop, true))));
    };
    $a = $tokens($report['item_name'] . ' ' . $report['description']);
    $b = $tokens($candidate['item_name'] . ' ' . $candidate['description']);
    $common = count(array_intersect($a, $b));
    $similarity = ($a || $b) ? $common / max(count($a), count($b)) : 0;
    $score = 40 + (int)round(35 * $similarity);
    if (mb_strtolower(trim($report['location'])) === mb_strtolower(trim($candidate['location']))) {
        $score += 15;
    }
    $days = abs((int)((strtotime($report['event_date']) - strtotime($candidate['event_date'])) / 86400));
    if ($days <= 7) $score += 10;
    return min(100, $score);
}

function lost_found_for_user(array $user): array {
    $id = (int)$user['id'];
    $all = $user['role'] === 'registrar';
    $where = $all ? '' : " WHERE r.status IN ('open','matched') OR r.created_by = ?";
    $params = $all ? [] : [$id];
    $rows = q('SELECT r.id, r.report_code, r.report_type, r.created_by, r.item_name, r.category, r.description,
                      r.location, r.event_date, r.status, r.photo_stored, r.created_at, u.full_name AS reporter_name
               FROM lost_found_reports r JOIN users u ON u.id = r.created_by' . $where . '
               ORDER BY r.created_at DESC, r.id DESC LIMIT 300',
              $params)->fetchAll();
    $reports = array_map(static function ($r) use ($id, $all) {
        $out = [
            'id' => (int)$r['id'], 'reportCode' => $r['report_code'], 'type' => $r['report_type'],
            'itemName' => $r['item_name'], 'category' => $r['category'], 'description' => $r['description'],
            'location' => $r['location'], 'eventDate' => $r['event_date'], 'status' => $r['status'],
            'hasPhoto' => $r['photo_stored'] !== null, 'createdAt' => $r['created_at'],
            'isMine' => (int)$r['created_by'] === $id,
        ];
        if ($all) $out['reportedBy'] = $r['reporter_name'];
        return $out;
    }, $rows);
    $scope = $all ? '' : ' WHERE l.created_by = ? OR f.created_by = ?';
    $matchParams = $all ? [] : [$id, $id];
    $matches = q('SELECT m.id, m.lost_report_id, m.found_report_id, m.match_score, m.status, m.claimed_by,
                         m.claim_note, m.review_note, m.created_at,
                         l.item_name AS lost_name, l.category AS lost_category, l.location AS lost_location,
                         l.event_date AS lost_date, l.created_by AS lost_owner, l.report_code AS lost_code,
                         f.item_name AS found_name, f.category AS found_category, f.location AS found_location,
                         f.event_date AS found_date, f.created_by AS found_owner, f.report_code AS found_code
                  FROM lost_found_matches m
                  JOIN lost_found_reports l ON l.id = m.lost_report_id
                  JOIN lost_found_reports f ON f.id = m.found_report_id' . $scope . '
                  ORDER BY CASE m.status WHEN "suggested" THEN 0 WHEN "claimed" THEN 1 ELSE 2 END, m.created_at DESC
                  LIMIT 300', $matchParams)->fetchAll();
    $matchResults = array_map(static function ($r) use ($id, $all) {
        $out = [
            'id' => (int)$r['id'], 'lostReportId' => (int)$r['lost_report_id'],
            'foundReportId' => (int)$r['found_report_id'], 'score' => (int)$r['match_score'],
            'status' => $r['status'], 'createdAt' => $r['created_at'],
            'lost' => ['reportCode' => $r['lost_code'], 'itemName' => $r['lost_name'], 'category' => $r['lost_category'],
                       'location' => $r['lost_location'], 'eventDate' => $r['lost_date']],
            'found' => ['reportCode' => $r['found_code'], 'itemName' => $r['found_name'], 'category' => $r['found_category'],
                        'location' => $r['found_location'], 'eventDate' => $r['found_date']],
            'canClaim' => $r['status'] === 'suggested' && (int)$r['lost_owner'] === $id,
        ];
        if ($all || ($r['claimed_by'] !== null && (int)$r['claimed_by'] === $id)) $out['claimNote'] = $r['claim_note'];
        if ($all || (int)$r['lost_owner'] === $id || (int)$r['found_owner'] === $id) $out['reviewNote'] = $r['review_note'];
        return $out;
    }, $matches);
    return ['reports' => $reports, 'matches' => $matchResults];
}

function scan_academic_warnings(): array {
    $settings = academic_warning_settings_for();
    $pdo = db();
    $pdo->beginTransaction();
    $created = 0;
    $refreshed = 0;
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        q('SELECT id FROM academic_warning_settings WHERE id = 1' . $lock)->fetch();
        $enrollments = q('SELECT student_id, course_id, MIN(enrolled_at) AS enrolled_at
                          FROM enrollments GROUP BY student_id, course_id')->fetchAll();
        foreach ($enrollments as $enrollment) {
            $studentId = (int)$enrollment['student_id'];
            $courseId = (int)$enrollment['course_id'];
            $enrolledAt = $enrollment['enrolled_at'];
            $absenceCount = (int)q("SELECT COUNT(*) FROM lecture_pulse_sessions s
                                    LEFT JOIN lecture_pulse_attendance a ON a.session_id = s.id AND a.student_id = ?
                                    WHERE s.course_id = ? AND s.status = 'closed' AND s.created_at >= ? AND a.session_id IS NULL",
                                   [$studentId, $courseId, $enrolledAt])->fetchColumn();
            $sessionCount = (int)q("SELECT COUNT(*) FROM lecture_pulse_sessions
                                    WHERE course_id = ? AND status = 'closed' AND created_at >= ?",
                                   [$courseId, $enrolledAt])->fetchColumn();
            $missingCount = (int)q("SELECT COUNT(*) FROM assignments a
                                    LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
                                    WHERE a.course_id = ? AND a.status = 'published'
                                      AND a.due_at < CURRENT_TIMESTAMP AND a.created_at >= ? AND s.id IS NULL",
                                   [$studentId, $courseId, $enrolledAt])->fetchColumn();
            $grades = q("SELECT COUNT(*) AS total, AVG(s.grade) AS average_grade
                         FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
                         WHERE s.student_id = ? AND a.course_id = ? AND s.grade IS NOT NULL AND a.created_at >= ?",
                        [$studentId, $courseId, $enrolledAt])->fetch();
            $candidates = [];
            if ($sessionCount > 0 && $absenceCount >= $settings['maxAbsences']) {
                $candidates[] = ['repeated_absences',
                    $absenceCount . ' missed classes out of ' . $sessionCount . ' completed Lecture Pulse sessions.',
                    'Attendance is below the configured threshold.'];
            }
            if ($missingCount >= $settings['maxMissingAssignments']) {
                $candidates[] = ['missing_assignments',
                    $missingCount . ' overdue assignment(s) have no submission.',
                    'Several assignment deadlines passed without a submission.'];
            }
            if ((int)$grades['total'] > 0 && (float)$grades['average_grade'] < $settings['minAverageGrade']) {
                $average = round((float)$grades['average_grade'], 1);
                $candidates[] = ['low_assessment_average',
                    'Average graded assignment score is ' . $average . '%.',
                    'Recent graded assignments are below the configured average.'];
            }
            foreach ($candidates as [$category, $evidence, $message]) {
                $existing = q("SELECT id FROM academic_warnings
                               WHERE student_id = ? AND course_id = ? AND category = ? AND status <> 'resolved'
                               ORDER BY id DESC LIMIT 1", [$studentId, $courseId, $category])->fetch();
                if ($existing) {
                    q('UPDATE academic_warnings SET message = ?, evidence = ?, last_seen_at = CURRENT_TIMESTAMP WHERE id = ?',
                      [$message, $evidence, $existing['id']]);
                    $refreshed++;
                    continue;
                }
                q('INSERT INTO academic_warnings (student_id, course_id, category, message, evidence)
                   VALUES (?, ?, ?, ?, ?)', [$studentId, $courseId, $category, $message, $evidence]);
                $warningId = (int)$pdo->lastInsertId();
                $recipients = q("SELECT id FROM users WHERE role = 'registrar'
                                 UNION SELECT lecturer_id AS id FROM lecturer_courses WHERE course_id = ?",
                                [$courseId])->fetchAll();
                foreach ($recipients as $recipient) {
                    q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
                      [$recipient['id'], 'academic_warning', 'Student needs academic review',
                       $message . ' Follow up in Reports & Analytics.']);
                }
                $created++;
            }
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    return ['created' => $created, 'refreshed' => $refreshed, 'settings' => $settings];
}

function issues_for(array $user): array {
    $params = [];
    $where = '';
    if ($user['role'] !== 'registrar') {
        $where = ' WHERE i.created_by = ?';
        $params[] = $user['id'];
    }
    $rows = q('SELECT i.*, u.public_id, u.full_name FROM campus_issues i
               JOIN users u ON u.id = i.created_by' . $where . '
               ORDER BY i.created_at DESC, i.id DESC', $params)->fetchAll();
    return array_map(fn($r) => [
        'id' => $r['ticket_code'], 'recordId' => (int)$r['id'], 'category' => $r['category'],
        'title' => $r['title'], 'location' => $r['location'], 'description' => $r['description'],
        'status' => $r['status'], 'resolution' => $r['resolution'],
        'submittedBy' => $r['full_name'], 'submittedById' => $r['public_id'],
        'date' => date('M j, Y', strtotime($r['created_at'])),
        'updatedAt' => $r['updated_at'],
    ], $rows);
}

function notifications_for(array $user): array {
    $rows = q('SELECT id, kind, title, message, read_at, created_at FROM notifications
               WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100', [$user['id']])->fetchAll();
    return array_map(fn($r) => [
        'id' => (int)$r['id'], 'kind' => $r['kind'], 'title' => $r['title'],
        'message' => $r['message'], 'read' => $r['read_at'] !== null,
        'time' => date('M j, Y H:i', strtotime($r['created_at'])),
    ], $rows);
}

// ------------------------------------------- QR attendance, reports, AI, analytics

function new_qr_token(): string { return bin2hex(random_bytes(16)); }

/** Issues a fresh QR token (valid for qr_ttl seconds) for a session. */
function rotate_qr_token(int $sessionId): array {
    for ($i = 0; $i < 5; $i++) {
        $token = new_qr_token();
        $expires = date('Y-m-d H:i:s', time() + max(60, (int)cfg('qr_ttl')));
        try {
            q('UPDATE lecture_pulse_sessions SET qr_token = ?, qr_expires_at = ? WHERE id = ?', [$token, $expires, $sessionId]);
            return ['token' => $token, 'expiresAt' => $expires];
        } catch (PDOException $e) {
            if (!is_duplicate($e)) throw $e;
        }
    }
    fail(503, 'Could not create a QR code. Please try again.');
}

function qr_json(?string $token, ?string $expiresAt): array {
    $ts = $expiresAt ? strtotime($expiresAt) : false;
    $valid = $token !== null && $token !== '' && $ts !== false && $ts > time();
    return [
        'qrPayload' => $token ? 'SC1:' . $token : null,
        'qrExpiresAt' => $ts !== false ? date('c', $ts) : null,
        'qrExpired' => !$valid,
        'qrSecondsLeft' => $valid ? $ts - time() : 0,
    ];
}

function record_material_view(int $materialId, int $studentId): void {
    $row = q('SELECT 1 FROM material_views WHERE material_id = ? AND student_id = ?', [$materialId, $studentId])->fetch();
    if ($row) {
        q('UPDATE material_views SET view_count = view_count + 1, last_viewed_at = CURRENT_TIMESTAMP WHERE material_id = ? AND student_id = ?',
          [$materialId, $studentId]);
        return;
    }
    try {
        q('INSERT INTO material_views (material_id, student_id) VALUES (?, ?)', [$materialId, $studentId]);
    } catch (PDOException $e) {
        if (!is_duplicate($e)) throw $e;
    }
}

/** Attendance for one course, built from closed Lecture Pulse sessions. */
function attendance_report_for_course(int $courseId): array {
    $course = q('SELECT id, code, title FROM courses WHERE id = ?', [$courseId])->fetch();
    if (!$course) fail(404, 'Course not found.');
    $sessions = q("SELECT s.id, s.created_at,
                          (SELECT COUNT(*) FROM lecture_pulse_attendance a WHERE a.session_id = s.id) AS present
                   FROM lecture_pulse_sessions s
                   WHERE s.course_id = ? AND s.status = 'closed'
                   ORDER BY s.created_at DESC, s.id DESC", [$courseId])->fetchAll();
    $roster = q('SELECT u.id, u.public_id, u.full_name, MIN(e.enrolled_at) AS enrolled_at
                 FROM enrollments e JOIN users u ON u.id = e.student_id
                 WHERE e.course_id = ? GROUP BY u.id, u.public_id, u.full_name ORDER BY u.full_name', [$courseId])->fetchAll();
    $attended = [];
    foreach (q("SELECT a.student_id, COUNT(*) AS n FROM lecture_pulse_attendance a
                JOIN lecture_pulse_sessions s ON s.id = a.session_id
                WHERE s.course_id = ? AND s.status = 'closed' GROUP BY a.student_id", [$courseId])->fetchAll() as $r) {
        $attended[(int)$r['student_id']] = (int)$r['n'];
    }
    $threshold = (int)academic_warning_settings_for()['maxAbsences'];
    $students = [];
    $percentSum = 0; $percentCount = 0;
    foreach ($roster as $st) {
        $since = strtotime((string)$st['enrolled_at']);
        $eligible = 0;
        foreach ($sessions as $s) {
            if ($since === false || strtotime((string)$s['created_at']) >= $since) $eligible++;
        }
        $present = min($attended[(int)$st['id']] ?? 0, $eligible);
        $missed = $eligible - $present;
        $percent = $eligible > 0 ? (int)round($present * 100 / $eligible) : null;
        if ($percent !== null) { $percentSum += $percent; $percentCount++; }
        $students[] = ['id' => $st['public_id'], 'name' => $st['full_name'], 'attended' => $present, 'missed' => $missed,
                       'sessions' => $eligible, 'percent' => $percent, 'atRisk' => $eligible > 0 && $missed >= $threshold];
    }
    return [
        'courseId' => (int)$course['id'], 'courseCode' => $course['code'], 'courseTitle' => $course['title'],
        'sessionCount' => count($sessions), 'enrolled' => count($roster),
        'averagePercent' => $percentCount ? (int)round($percentSum / $percentCount) : null,
        'absenceThreshold' => $threshold,
        'students' => $students,
        'sessions' => array_map(fn($s) => ['id' => (int)$s['id'], 'date' => date('M j, Y H:i', strtotime((string)$s['created_at'])),
                                           'present' => (int)$s['present'], 'expected' => count($roster)], $sessions),
    ];
}

/** A student's own attendance in each enrolled course. */
function attendance_summary_for_student(int $studentId): array {
    $courses = q('SELECT c.id, c.code, c.title, MIN(e.enrolled_at) AS enrolled_at
                  FROM enrollments e JOIN courses c ON c.id = e.course_id
                  WHERE e.student_id = ? GROUP BY c.id, c.code, c.title ORDER BY c.code', [$studentId])->fetchAll();
    $out = [];
    foreach ($courses as $c) {
        $since = strtotime((string)$c['enrolled_at']);
        $sessions = q("SELECT id, created_at FROM lecture_pulse_sessions WHERE course_id = ? AND status = 'closed'", [$c['id']])->fetchAll();
        $eligible = 0;
        foreach ($sessions as $s) {
            if ($since === false || strtotime((string)$s['created_at']) >= $since) $eligible++;
        }
        $present = (int)q("SELECT COUNT(*) FROM lecture_pulse_attendance a JOIN lecture_pulse_sessions s ON s.id = a.session_id
                           WHERE a.student_id = ? AND s.course_id = ? AND s.status = 'closed'", [$studentId, $c['id']])->fetchColumn();
        $present = min($present, $eligible);
        $out[] = ['courseId' => (int)$c['id'], 'courseCode' => $c['code'], 'courseTitle' => $c['title'],
                  'sessions' => $eligible, 'attended' => $present,
                  'percent' => $eligible > 0 ? (int)round($present * 100 / $eligible) : null];
    }
    return $out;
}

/** Study recommendations built only from the student's own records. */
function recommendations_for_student(int $studentId): array {
    $settings = academic_warning_settings_for();
    $attendance = [];
    foreach (attendance_summary_for_student($studentId) as $a) $attendance[$a['courseId']] = $a;
    $courses = q('SELECT DISTINCT c.id, c.code, c.title FROM enrollments e JOIN courses c ON c.id = e.course_id
                  WHERE e.student_id = ? ORDER BY c.code', [$studentId])->fetchAll();
    $result = [];
    foreach ($courses as $c) {
        $cid = (int)$c['id'];
        $score = 0.0;
        $reasons = [];
        $weakTopics = [];

        $latest = [];
        foreach (q('SELECT a.id AS aid, a.title, a.max_score, s.grade FROM assignment_submissions s
                    JOIN assignments a ON a.id = s.assignment_id
                    WHERE s.student_id = ? AND a.course_id = ? AND s.grade IS NOT NULL ORDER BY s.id DESC', [$studentId, $cid])->fetchAll() as $g) {
            if (!isset($latest[$g['aid']]) && (float)$g['max_score'] > 0) {
                $latest[$g['aid']] = ['title' => $g['title'], 'percent' => (float)$g['grade'] * 100 / (float)$g['max_score']];
            }
        }
        if ($latest) {
            $avg = array_sum(array_column($latest, 'percent')) / count($latest);
            if ($avg < 75) $score += (75 - $avg) * 0.8;
            if ($avg < (float)$settings['minAverageGrade'] + 10) $reasons[] = 'Your average graded score is ' . round($avg) . '%.';
            foreach ($latest as $l) {
                if ($l['percent'] < (float)$settings['minAverageGrade'] + 10 && count($weakTopics) < 3) {
                    $weakTopics[] = 'Revisit "' . $l['title'] . '" (' . round($l['percent']) . '%)';
                }
            }
        }

        $missing = q("SELECT a.title FROM assignments a
                      LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
                      WHERE a.course_id = ? AND a.status = 'published' AND a.due_at < CURRENT_TIMESTAMP AND s.id IS NULL
                      ORDER BY a.due_at DESC", [$studentId, $cid])->fetchAll();
        if ($missing) {
            $score += 15 * count($missing);
            $reasons[] = count($missing) . ' overdue assignment(s) have no submission.';
            foreach ($missing as $m) {
                if (count($weakTopics) < 4) $weakTopics[] = 'Catch up on "' . $m['title'] . '" (not submitted)';
            }
        }

        $att = $attendance[$cid] ?? null;
        if ($att && $att['percent'] !== null && $att['percent'] < 80) {
            $score += (80 - $att['percent']) * 0.5;
            $reasons[] = 'You attended ' . $att['attended'] . ' of ' . $att['sessions'] . ' recorded classes.';
        }

        $conf = ['unsure' => 0, 'getting_it' => 0, 'confident' => 0];
        foreach (q('SELECT r.confidence, COUNT(*) AS n FROM lecture_pulse_responses r JOIN lecture_pulse_sessions s ON s.id = r.session_id
                    WHERE r.student_id = ? AND s.course_id = ? GROUP BY r.confidence', [$studentId, $cid])->fetchAll() as $r) {
            $conf[$r['confidence']] = (int)$r['n'];
        }
        $answered = array_sum($conf);
        if ($answered >= 2 && $conf['unsure'] > 0) {
            $share = $conf['unsure'] / $answered;
            $score += $share * 20;
            if ($share >= 0.34) $reasons[] = 'You marked "need more explanation" in ' . $conf['unsure'] . ' of ' . $answered . ' Lecture Pulse polls.';
        }

        $open = (int)q("SELECT COUNT(*) FROM academic_warnings WHERE student_id = ? AND course_id = ? AND status <> 'resolved'", [$studentId, $cid])->fetchColumn();
        if ($open > 0) $score += 10 * $open;

        $level = $score >= 40 ? 'high' : ($score >= 15 ? 'medium' : 'low');
        $limit = $level === 'high' ? 4 : ($level === 'medium' ? 3 : 2);
        $materials = q('SELECT m.id, m.title, m.original_name, m.created_at,
                               (SELECT COUNT(*) FROM material_views v WHERE v.material_id = m.id AND v.student_id = ?) AS seen
                        FROM learning_materials m WHERE m.course_id = ?
                        ORDER BY seen ASC, m.created_at DESC, m.id DESC LIMIT ' . $limit, [$studentId, $cid])->fetchAll();
        $result[] = [
            'courseId' => $cid, 'code' => $c['code'], 'title' => $c['title'],
            'level' => $level, 'score' => (int)round($score), 'reasons' => $reasons, 'weakTopics' => $weakTopics,
            'attendancePercent' => $att['percent'] ?? null,
            'materials' => array_map(fn($m) => ['id' => (int)$m['id'], 'title' => $m['title'], 'filename' => $m['original_name'],
                                                 'viewed' => (int)$m['seen'] > 0, 'uploaded' => date('M j, Y', strtotime((string)$m['created_at']))], $materials),
            'suggestedPrompts' => array_values(array_filter([
                $weakTopics ? 'Explain the topic behind this and give me 5 practice questions: ' . preg_replace('/^(Revisit|Catch up on) "?|"? \(.*$/', '', $weakTopics[0]) : null,
                'Give me a short revision summary of ' . $c['code'] . ' ' . $c['title'] . '.',
                'Create a 5-question practice quiz for ' . $c['code'] . '.',
            ])),
        ];
    }
    usort($result, fn($a, $b) => $b['score'] <=> $a['score']);
    return ['courses' => $result, 'generatedAt' => date('c')];
}

// ---- AI Academic Assistant

function ai_text_excerpt(string $storedName, int $limit): string {
    $directory = realpath((string)cfg('upload_dir'));
    if ($directory === false) return '';
    $path = realpath($directory . DIRECTORY_SEPARATOR . basename($storedName));
    if ($path === false || dirname($path) !== $directory || !is_file($path)) return '';
    $text = (string)file_get_contents($path, false, null, 0, $limit);
    return trim(preg_replace('/[^\P{C}\n\t]+/u', '', $text) ?? '');
}

/** Context the assistant may use: the student's own courses and approved lecturer material text. */
function ai_context_for(int $studentId, ?int $courseId): string {
    $lines = ["Courses this student is registered for:"];
    foreach (q('SELECT DISTINCT c.id, c.code, c.title, c.description FROM enrollments e JOIN courses c ON c.id = e.course_id
                WHERE e.student_id = ? ORDER BY c.code', [$studentId])->fetchAll() as $c) {
        $lines[] = '- ' . $c['code'] . ': ' . $c['title'] . ($c['description'] ? ' - ' . mb_substr((string)$c['description'], 0, 300) : '');
    }
    if ($courseId !== null) {
        $mats = q('SELECT title, original_name, stored_name FROM learning_materials WHERE course_id = ? ORDER BY created_at DESC, id DESC LIMIT 20', [$courseId])->fetchAll();
        if ($mats) {
            $lines[] = '';
            $lines[] = 'Approved learning materials uploaded by the lecturer for the selected course:';
            $budget = 8000;
            foreach ($mats as $m) {
                $lines[] = '- ' . $m['title'] . ' (' . $m['original_name'] . ')';
                if ($budget > 0 && strtolower(pathinfo((string)$m['original_name'], PATHINFO_EXTENSION)) === 'txt') {
                    $excerpt = ai_text_excerpt((string)$m['stored_name'], min(4000, $budget));
                    if ($excerpt !== '') {
                        $budget -= strlen($excerpt);
                        $lines[] = "  Text of this material:\n  " . str_replace("\n", "\n  ", $excerpt);
                    }
                }
            }
        } else {
            $lines[] = '';
            $lines[] = 'No lecturer materials have been uploaded for the selected course yet.';
        }
    }
    return implode("\n", $lines);
}

function call_anthropic(string $system, array $messages): string {
    $key = (string)cfg('anthropic_api_key');
    if ($key === '') {
        fail(503, 'The AI Academic Assistant is not configured on this server (no ANTHROPIC_API_KEY is set), so no answer was generated.');
    }
    if (!function_exists('curl_init')) {
        fail(503, 'The PHP cURL extension is not enabled on the server, so the AI service cannot be reached. No answer was generated.');
    }
    $payload = json_encode(['model' => (string)cfg('anthropic_model'), 'max_tokens' => 1200, 'system' => $system, 'messages' => $messages],
                           JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $ch = curl_init((string)cfg('anthropic_url'));
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 45, CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-api-key: ' . $key, 'anthropic-version: 2023-06-01'],
    ]);
    $raw = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    if ($raw === false) {
        error_log('[smartcampus] AI request failed: ' . $error);
        fail(502, 'The AI service could not be reached. Check the server\'s internet connection and try again. No answer was generated.');
    }
    $data = json_decode((string)$raw, true);
    if ($status !== 200 || !is_array($data)) {
        error_log('[smartcampus] AI HTTP ' . $status . ': ' . substr((string)$raw, 0, 500));
        fail(502, 'The AI service returned an error (' . $status . '). No answer was generated.');
    }
    $text = '';
    foreach (($data['content'] ?? []) as $block) {
        if (is_array($block) && ($block['type'] ?? '') === 'text') $text .= (string)($block['text'] ?? '');
    }
    if (trim($text) === '') fail(502, 'The AI service returned an empty answer. No answer was generated.');
    return trim($text);
}

function ai_messages_json(array $rows): array {
    return array_map(fn($r) => ['id' => (int)$r['id'], 'role' => $r['role'], 'content' => $r['content'],
                                'time' => date('M j, H:i', strtotime((string)$r['created_at']))], $rows);
}

function ai_scope_sql(?int $courseId): array {
    return $courseId === null ? ['course_id IS NULL', []] : ['course_id = ?', [$courseId]];
}

function optional_course_for_student(array $student, $raw): ?int {
    if ($raw === null || $raw === '' || $raw === 0 || $raw === '0') return null;
    if (!(is_int($raw) || (is_string($raw) && ctype_digit($raw)))) fail(422, 'Choose a valid course.');
    $courseId = (int)$raw;
    if (!q('SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?', [$student['id'], $courseId])->fetch()) {
        fail(403, 'You are not registered for that course.');
    }
    return $courseId;
}

// ---- Campus Intelligence

function campus_analytics(?int $departmentId, ?int $courseId, ?int $semester): array {
    $all = q('SELECT c.id, c.code, c.title, c.department_id, c.semester, d.code AS dcode, d.name AS dname
              FROM courses c JOIN departments d ON d.id = c.department_id ORDER BY c.code')->fetchAll();
    $courses = array_values(array_filter($all, fn($c) =>
        ($departmentId === null || (int)$c['department_id'] === $departmentId)
        && ($courseId === null || (int)$c['id'] === $courseId)
        && ($semester === null || (int)$c['semester'] === $semester)));
    $ids = array_map(fn($c) => (int)$c['id'], $courses);
    $inSet = fn($id) => in_array((int)$id, $ids, true);

    $map = function (string $sql, string $key, string $val): array {
        $out = [];
        foreach (q($sql)->fetchAll() as $r) $out[(int)$r[$key]] = (float)$r[$val];
        return $out;
    };
    $enrolled = $map('SELECT course_id, COUNT(DISTINCT student_id) AS n FROM enrollments GROUP BY course_id', 'course_id', 'n');
    $sessions = $map("SELECT course_id, COUNT(*) AS n FROM lecture_pulse_sessions WHERE status = 'closed' GROUP BY course_id", 'course_id', 'n');
    $checkins = $map("SELECT s.course_id, COUNT(*) AS n FROM lecture_pulse_attendance a JOIN lecture_pulse_sessions s ON s.id = a.session_id
                      WHERE s.status = 'closed' GROUP BY s.course_id", 'course_id', 'n');
    $materials = $map('SELECT course_id, COUNT(*) AS n FROM learning_materials GROUP BY course_id', 'course_id', 'n');
    $views = $map('SELECT m.course_id, SUM(v.view_count) AS n FROM material_views v JOIN learning_materials m ON m.id = v.material_id GROUP BY m.course_id', 'course_id', 'n');
    $assignmentCount = $map('SELECT course_id, COUNT(*) AS n FROM assignments GROUP BY course_id', 'course_id', 'n');
    $submissionCount = $map('SELECT a.course_id, COUNT(*) AS n FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id GROUP BY a.course_id', 'course_id', 'n');
    $gradeAvg = []; $gradeN = [];
    foreach (q('SELECT a.course_id, AVG(s.grade * 100.0 / a.max_score) AS avg_pct, COUNT(*) AS n
                FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
                WHERE s.grade IS NOT NULL AND a.max_score > 0 GROUP BY a.course_id')->fetchAll() as $r) {
        $gradeAvg[(int)$r['course_id']] = (float)$r['avg_pct']; $gradeN[(int)$r['course_id']] = (int)$r['n'];
    }
    $pulse = [];
    foreach (q('SELECT s.course_id, r.confidence, COUNT(*) AS n FROM lecture_pulse_responses r JOIN lecture_pulse_sessions s ON s.id = r.session_id
                GROUP BY s.course_id, r.confidence')->fetchAll() as $r) {
        $pulse[(int)$r['course_id']][$r['confidence']] = (int)$r['n'];
    }
    $warn = [];
    foreach (q('SELECT course_id, status, COUNT(*) AS n FROM academic_warnings GROUP BY course_id, status')->fetchAll() as $r) {
        $warn[(int)$r['course_id']][$r['status']] = (int)$r['n'];
    }

    $rows = [];
    $tot = ['sessions' => 0, 'checkIns' => 0, 'possible' => 0, 'materials' => 0, 'views' => 0, 'assignments' => 0, 'submissions' => 0, 'graded' => 0];
    $pulseTotals = ['unsure' => 0, 'getting_it' => 0, 'confident' => 0];
    $warnTotals = ['open' => 0, 'reviewed' => 0, 'resolved' => 0];
    $deptAgg = [];
    foreach ($courses as $c) {
        $id = (int)$c['id'];
        $s = (int)($sessions[$id] ?? 0); $e = (int)($enrolled[$id] ?? 0); $ci = (int)($checkins[$id] ?? 0);
        $possible = $s * $e;
        $p = $pulse[$id] ?? [];
        $w = $warn[$id] ?? [];
        $rows[] = [
            'courseId' => $id, 'code' => $c['code'], 'title' => $c['title'], 'department' => $c['dname'], 'semester' => (int)$c['semester'],
            'enrolled' => $e, 'sessions' => $s,
            'attendancePercent' => $possible > 0 ? (int)round(min($ci, $possible) * 100 / $possible) : null,
            'averageGradePercent' => isset($gradeAvg[$id]) ? round($gradeAvg[$id], 1) : null,
            'gradedCount' => (int)($gradeN[$id] ?? 0),
            'openWarnings' => (int)($w['open'] ?? 0) + (int)($w['reviewed'] ?? 0),
            'materials' => (int)($materials[$id] ?? 0), 'materialViews' => (int)($views[$id] ?? 0),
        ];
        $tot['sessions'] += $s; $tot['checkIns'] += $ci; $tot['possible'] += $possible;
        $tot['materials'] += (int)($materials[$id] ?? 0); $tot['views'] += (int)($views[$id] ?? 0);
        $tot['assignments'] += (int)($assignmentCount[$id] ?? 0); $tot['submissions'] += (int)($submissionCount[$id] ?? 0);
        $tot['graded'] += (int)($gradeN[$id] ?? 0);
        foreach ($pulseTotals as $k => $_) $pulseTotals[$k] += (int)($p[$k] ?? 0);
        foreach ($warnTotals as $k => $_) $warnTotals[$k] += (int)($w[$k] ?? 0);
        $d = $c['dname'];
        $deptAgg[$d] = $deptAgg[$d] ?? ['name' => $d, 'courses' => 0, 'sum' => 0.0, 'n' => 0, 'checkIns' => 0, 'possible' => 0];
        $deptAgg[$d]['courses']++;
        if (isset($gradeAvg[$id])) { $deptAgg[$d]['sum'] += $gradeAvg[$id] * ($gradeN[$id] ?? 0); $deptAgg[$d]['n'] += (int)($gradeN[$id] ?? 0); }
        $deptAgg[$d]['checkIns'] += $ci; $deptAgg[$d]['possible'] += $possible;
    }
    $departments = array_values(array_map(fn($d) => [
        'name' => $d['name'], 'courses' => $d['courses'],
        'averageGradePercent' => $d['n'] > 0 ? round($d['sum'] / $d['n'], 1) : null,
        'attendancePercent' => $d['possible'] > 0 ? (int)round(min($d['checkIns'], $d['possible']) * 100 / $d['possible']) : null,
    ], $deptAgg));

    // Monthly check-in trend (last 6 months) for the filtered courses.
    $trend = [];
    foreach (q("SELECT s.course_id, s.created_at, (SELECT COUNT(*) FROM lecture_pulse_attendance a WHERE a.session_id = s.id) AS n
                FROM lecture_pulse_sessions s WHERE s.status = 'closed'")->fetchAll() as $r) {
        if (!$inSet($r['course_id'])) continue;
        $ts = strtotime((string)$r['created_at']);
        if ($ts === false) continue;
        $month = date('Y-m', $ts);
        $trend[$month] = $trend[$month] ?? ['month' => $month, 'sessions' => 0, 'checkIns' => 0];
        $trend[$month]['sessions']++; $trend[$month]['checkIns'] += (int)$r['n'];
    }
    ksort($trend);
    $trend = array_slice(array_values($trend), -6);

    $warnCats = [];
    foreach (q('SELECT course_id, category, COUNT(*) AS n FROM academic_warnings WHERE status <> \'resolved\' GROUP BY course_id, category')->fetchAll() as $r) {
        if ($inSet($r['course_id'])) $warnCats[$r['category']] = ($warnCats[$r['category']] ?? 0) + (int)$r['n'];
    }

    // Feedback: only aggregates, and only once a course has at least five anonymous responses.
    $feedback = [];
    foreach (q('SELECT e.course_id, COUNT(DISTINCT e.id) AS forms, COUNT(r.id) AS n,
                       AVG(r.lesson_clarity) AS a1, AVG(r.communication) AS a2, AVG(r.learning_materials) AS a3, AVG(r.engagement) AS a4
                FROM lecturer_evaluations e LEFT JOIN lecturer_evaluation_responses r ON r.evaluation_id = e.id
                GROUP BY e.course_id')->fetchAll() as $r) {
        if (!$inSet($r['course_id'])) continue;
        $code = '';
        foreach ($courses as $c) if ((int)$c['id'] === (int)$r['course_id']) $code = $c['code'];
        $n = (int)$r['n'];
        $feedback[] = ['code' => $code, 'forms' => (int)$r['forms'], 'responses' => $n,
                       'averageRating' => $n >= 5 ? round(((float)$r['a1'] + (float)$r['a2'] + (float)$r['a3'] + (float)$r['a4']) / 4, 2) : null];
    }

    // Queue statistics.
    $queue = [];
    foreach (q('SELECT id, name FROM queue_services ORDER BY name')->fetchAll() as $svc) {
        $queue[(int)$svc['id']] = ['service' => $svc['name'], 'waiting' => 0, 'called' => 0, 'completed' => 0, 'cancelled' => 0, 'skipped' => 0, 'waitSum' => 0, 'waitN' => 0];
    }
    foreach (q('SELECT service_id, status, COUNT(*) AS n FROM queue_tickets GROUP BY service_id, status')->fetchAll() as $r) {
        if (isset($queue[(int)$r['service_id']])) $queue[(int)$r['service_id']][$r['status']] = (int)$r['n'];
    }
    foreach (q('SELECT service_id, created_at, called_at FROM queue_tickets WHERE called_at IS NOT NULL ORDER BY id DESC LIMIT 5000')->fetchAll() as $r) {
        $a = strtotime((string)$r['created_at']); $b = strtotime((string)$r['called_at']);
        if ($a !== false && $b !== false && $b >= $a && isset($queue[(int)$r['service_id']])) {
            $queue[(int)$r['service_id']]['waitSum'] += ($b - $a) / 60; $queue[(int)$r['service_id']]['waitN']++;
        }
    }
    $queueRows = array_values(array_map(fn($x) => [
        'service' => $x['service'], 'waiting' => $x['waiting'], 'called' => $x['called'], 'completed' => $x['completed'],
        'cancelled' => $x['cancelled'], 'skipped' => $x['skipped'],
        'averageWaitMinutes' => $x['waitN'] > 0 ? (int)round($x['waitSum'] / $x['waitN']) : null,
    ], $queue));

    $topMaterials = [];
    foreach (q('SELECT m.title, c.code, SUM(v.view_count) AS n FROM material_views v
                JOIN learning_materials m ON m.id = v.material_id JOIN courses c ON c.id = m.course_id
                GROUP BY m.id, m.title, c.code ORDER BY n DESC LIMIT 5')->fetchAll() as $r) {
        $topMaterials[] = ['title' => $r['title'], 'course' => $r['code'], 'views' => (int)$r['n']];
    }

    $activity = [];
    foreach (q("SELECT u.full_name,
                       (SELECT COUNT(*) FROM lecture_pulse_sessions s WHERE s.lecturer_id = u.id) AS sessions,
                       (SELECT COUNT(*) FROM learning_materials m WHERE m.uploaded_by = u.id) AS materials,
                       (SELECT COUNT(*) FROM assignments a WHERE a.lecturer_id = u.id) AS assignments
                FROM users u WHERE u.role = 'lecturer' ORDER BY u.full_name")->fetchAll() as $r) {
        $activity[] = ['name' => $r['full_name'], 'sessions' => (int)$r['sessions'], 'materials' => (int)$r['materials'], 'assignments' => (int)$r['assignments']];
    }

    return [
        'generatedAt' => date('c'),
        'filters' => ['departmentId' => $departmentId, 'courseId' => $courseId, 'semester' => $semester],
        'totals' => [
            'students' => (int)q('SELECT COUNT(*) FROM students')->fetchColumn(),
            'lecturers' => (int)q('SELECT COUNT(*) FROM lecturers')->fetchColumn(),
            'departments' => (int)q('SELECT COUNT(*) FROM departments')->fetchColumn(),
            'courses' => count($all), 'filteredCourses' => count($courses),
        ],
        'attendance' => ['percent' => $tot['possible'] > 0 ? (int)round(min($tot['checkIns'], $tot['possible']) * 100 / $tot['possible']) : null,
                         'sessions' => $tot['sessions'], 'checkIns' => $tot['checkIns'], 'trend' => $trend],
        'courses' => $rows,
        'departments' => $departments,
        'warnings' => ['counts' => $warnTotals, 'byCategory' => $warnCats],
        'pulse' => ['sessions' => $tot['sessions'], 'responses' => array_sum($pulseTotals), 'confidence' => $pulseTotals],
        'feedback' => $feedback,
        'queue' => $queueRows,
        'resources' => ['materials' => $tot['materials'], 'views' => $tot['views'], 'top' => $topMaterials],
        'assessment' => ['assignments' => $tot['assignments'], 'submissions' => $tot['submissions'], 'graded' => $tot['graded']],
        'lecturerActivity' => $activity,
    ];
}

function analytics_filters(): array {
    $get = function (string $k): ?int {
        $v = $_GET[$k] ?? '';
        return is_string($v) && ctype_digit($v) && (int)$v > 0 ? (int)$v : null;
    };
    return [$get('departmentId'), $get('courseId'), $get('semester')];
}

// ------------------------------------------------------------------- routes

if ($method === 'GET' && $path === '/health') {
    q('SELECT 1');
    respond(['ok' => true]);
}

// Public: departments, programs and courses for the registration form.
if ($method === 'GET' && $path === '/meta') {
    respond(meta(false));
}

// Student self-registration.
if ($method === 'POST' && $path === '/auth/register') {
    $in = body();
    $name = str_field($in, 'fullName', 'Full name', 2, 80);
    $email = email_field($in, 'personalEmail', 'email address');
    $phone = phone_field($in, 'phone', true);
    $dept = department_or_fail(int_field($in, 'departmentId', 'Department'));
    $program = q('SELECT * FROM programs WHERE id = ? AND department_id = ?', [int_field($in, 'programId', 'Program'), $dept['id']])->fetch();
    if (!$program) fail(422, 'Choose a program that belongs to the selected department.');
    $password = (string)($in['password'] ?? '');
    if ($problem = password_problem($password)) fail(422, $problem);

    $year = (int)date('Y');
    [$userId, $publicId, $campusEmail] = create_account(
        'student', "SCU-$year-{$dept['code']}-", 4, $name, $email, $phone, $password, false, null,
        function (int $uid) use ($dept, $program, $year) {
            q('INSERT INTO students (user_id, department_id, program_id, year_level, intake_year) VALUES (?, ?, ?, 1, ?)',
              [$uid, $dept['id'], $program['id'], $year]);
            // Enrol in this department's first-year courses for the current semester.
            q('INSERT INTO enrollments (student_id, course_id, academic_year, semester)
               SELECT ?, id, ?, semester FROM courses WHERE department_id = ? AND year_level = 1 AND semester = ?',
              [$uid, academic_year(), $dept['id'], current_semester()]);
        }
    );
    $user = q('SELECT * FROM users WHERE id = ?', [$userId])->fetch();
    respond(['token' => make_token($userId, 'student'), 'user' => profile($user)], 201);
}

// Sign in with Student/Lecturer/Registrar ID, campus email or personal email.
if ($method === 'POST' && $path === '/auth/login') {
    $in = body();
    $id = strtolower(trim((string)($in['identifier'] ?? '')));
    $password = (string)($in['password'] ?? '');
    if ($id === '' || $password === '') fail(422, 'Enter your ID or email and your password.');
    $user = q('SELECT * FROM users WHERE lower(public_id) = ? OR lower(email) = ? OR lower(personal_email) = ?', [$id, $id, $id])->fetch();
    if (!$user) {
        password_verify($password, '$2y$10$jJPcSI0nRnhFy9M1FPCBTuOni5gy5C7nrlM0D8gJ50WjV7phsN0hu'); // constant-ish timing
        fail(401, 'The ID/email or password is incorrect.');
    }
    if ((int)$user['locked_until'] > time()) fail(429, 'Too many failed attempts. Try again in a few minutes.');
    if (!password_verify($password, $user['password_hash'])) {
        $attempts = (int)$user['failed_attempts'] + 1;
        if ($attempts >= (int)cfg('max_failed_attempts')) {
            q('UPDATE users SET failed_attempts = 0, locked_until = ? WHERE id = ?', [time() + (int)cfg('lock_seconds'), $user['id']]);
        } else {
            q('UPDATE users SET failed_attempts = ? WHERE id = ?', [$attempts, $user['id']]);
        }
        fail(401, 'The ID/email or password is incorrect.');
    }
    if ($user['status'] !== 'active') fail(403, 'This account has been suspended. Contact the registrar.');
    q('UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?', [$user['id']]);
    respond(['token' => make_token((int)$user['id'], $user['role']), 'user' => profile($user)]);
}

if ($method === 'GET' && $path === '/me') {
    respond(['user' => profile(require_user())]);
}

if ($method === 'POST' && $path === '/me/password') {
    $user = require_user();
    $in = body();
    $current = (string)($in['currentPassword'] ?? '');
    $new = (string)($in['newPassword'] ?? '');
    if (!password_verify($current, $user['password_hash'])) fail(403, 'Current password is incorrect.');
    if ($problem = password_problem($new)) fail(422, $problem);
    if ($new === $current) fail(422, 'Choose a password different from your current one.');
    q('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [password_hash($new, PASSWORD_BCRYPT), $user['id']]);
    respond(['ok' => true]);
}

// Everything the signed-in user's screens need, in one call.
if ($method === 'GET' && $path === '/bootstrap') {
    $user = require_user();
    $me = profile($user);
    $meta = meta(true);
    $out = ['me' => $me, 'meta' => $meta];
    $byId = [];
    foreach ($meta['courses'] as $c) $byId[$c['id']] = $c;

    if ($user['role'] === 'student') {
        $rows = q('SELECT course_id FROM enrollments WHERE student_id = ? ORDER BY academic_year DESC, course_id', [$user['id']])->fetchAll();
        $out['myCourses'] = array_values(array_filter(array_map(fn($r) => $byId[(int)$r['course_id']] ?? null, $rows)));
    } elseif ($user['role'] === 'lecturer') {
        $rows = q('SELECT lc.course_id, (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = lc.course_id) AS students
                   FROM lecturer_courses lc WHERE lc.lecturer_id = ? ORDER BY lc.course_id', [$user['id']])->fetchAll();
        $teaching = [];
        $total = 0;
        foreach ($rows as $r) {
            $c = $byId[(int)$r['course_id']] ?? null;
            if ($c) { $c['students'] = (int)$r['students']; $total += $c['students']; $teaching[] = $c; }
        }
        $out['teaching'] = $teaching;
        $out['totalStudents'] = $total;
    } else {
        $students = [];
        foreach (q('SELECT u.public_id, u.full_name, u.email, u.personal_email, u.phone, u.status AS account_status,
                           s.year_level, s.intake_year, s.status, d.code AS dcode, d.name AS dname, p.name AS pname,
                           (SELECT COUNT(*) FROM enrollments e WHERE e.student_id = u.id) AS courses
                    FROM users u JOIN students s ON s.user_id = u.id
                    JOIN departments d ON d.id = s.department_id JOIN programs p ON p.id = s.program_id
                    ORDER BY u.id DESC')->fetchAll() as $r) {
            $students[] = ['id' => $r['public_id'], 'name' => $r['full_name'], 'email' => $r['email'], 'contactEmail' => $r['personal_email'],
                           'phone' => (string)$r['phone'], 'program' => $r['pname'], 'departmentCode' => $r['dcode'], 'department' => $r['dname'],
                           'yearLevel' => (int)$r['year_level'], 'intakeYear' => (int)$r['intake_year'], 'status' => $r['status'], 'courses' => (int)$r['courses']];
        }
        $codes = [];
        foreach (q('SELECT lc.lecturer_id, c.code FROM lecturer_courses lc JOIN courses c ON c.id = lc.course_id ORDER BY c.code')->fetchAll() as $r) {
            $codes[(int)$r['lecturer_id']][] = $r['code'];
        }
        $lecturers = [];
        foreach (q('SELECT u.id, u.public_id, u.full_name, u.email, u.personal_email, u.phone, l.title, d.id AS did, d.name AS dname
                    FROM users u JOIN lecturers l ON l.user_id = u.id JOIN departments d ON d.id = l.department_id
                    ORDER BY u.id DESC')->fetchAll() as $r) {
            $lecturers[] = ['id' => $r['public_id'], 'userId' => (int)$r['id'], 'name' => $r['full_name'], 'email' => $r['email'], 'contactEmail' => $r['personal_email'],
                            'phone' => (string)$r['phone'], 'title' => $r['title'], 'departmentId' => (int)$r['did'], 'department' => $r['dname'],
                            'courses' => $codes[(int)$r['id']] ?? []];
        }
        $by = [];
        foreach (q('SELECT d.name, COUNT(s.user_id) AS n FROM departments d LEFT JOIN students s ON s.department_id = d.id GROUP BY d.id, d.name ORDER BY d.name')->fetchAll() as $r) {
            $by[] = ['name' => $r['name'], 'count' => (int)$r['n']];
        }
        $out['students'] = $students;
        $out['lecturers'] = $lecturers;
        $out['stats'] = ['students' => count($students), 'lecturers' => count($lecturers), 'courses' => count($meta['courses']),
                         'departments' => count($meta['departments']), 'byDepartment' => $by];
    }

    if ($user['role'] === 'student') {
        $studentInfo = q('SELECT s.department_id, d.faculty FROM students s JOIN departments d ON d.id = s.department_id WHERE s.user_id = ?', [$user['id']])->fetch();
        $annRows = q("SELECT a.id, a.title, a.content, a.created_at, a.course_id, u.full_name AS author,
                             c.code AS course_code, a.audience_type, a.audience_faculty,
                             ad.code AS audience_department_code
                      FROM announcements a JOIN users u ON u.id = a.author_id
                      LEFT JOIN courses c ON c.id = a.course_id
                      LEFT JOIN departments ad ON ad.id = a.audience_department_id
                      WHERE a.audience_type = 'campus'
                         OR (a.audience_type = 'faculty' AND a.audience_faculty = ?)
                         OR (a.audience_type = 'department' AND a.audience_department_id = ?)
                         OR (a.audience_type = 'course' AND a.course_id IN (SELECT course_id FROM enrollments WHERE student_id = ?))
                      ORDER BY a.created_at DESC, a.id DESC",
                     [$studentInfo['faculty'], $studentInfo['department_id'], $user['id']])->fetchAll();
        $materialRows = q('SELECT m.id, m.title, m.original_name, m.mime_type, m.file_size, m.created_at,
                                  c.id AS course_id, c.code AS course_code, c.title AS course_title
                           FROM learning_materials m JOIN courses c ON c.id = m.course_id
                           JOIN enrollments e ON e.course_id = c.id
                           WHERE e.student_id = ? ORDER BY m.created_at DESC, m.id DESC', [$user['id']])->fetchAll();
        $timetableRows = q('SELECT t.id, t.title, t.academic_year, t.semester, t.original_name, t.file_size, t.created_at,
                                   d.name AS department
                            FROM timetables t LEFT JOIN departments d ON d.id = t.department_id
                            WHERE t.department_id IS NULL OR t.department_id = ?
                            ORDER BY t.created_at DESC, t.id DESC', [$studentInfo['department_id']])->fetchAll();
    } elseif ($user['role'] === 'lecturer') {
        $lecturerInfo = q('SELECT l.department_id, d.faculty FROM lecturers l JOIN departments d ON d.id = l.department_id WHERE l.user_id = ?', [$user['id']])->fetch();
        $annRows = q("SELECT a.id, a.title, a.content, a.created_at, a.course_id, u.full_name AS author,
                             c.code AS course_code, a.audience_type, a.audience_faculty,
                             ad.code AS audience_department_code
                      FROM announcements a JOIN users u ON u.id = a.author_id
                      LEFT JOIN courses c ON c.id = a.course_id
                      LEFT JOIN departments ad ON ad.id = a.audience_department_id
                      WHERE a.audience_type = 'campus'
                         OR (a.audience_type = 'faculty' AND a.audience_faculty = ?)
                         OR (a.audience_type = 'department' AND a.audience_department_id = ?)
                         OR (a.audience_type = 'course' AND a.course_id IN (SELECT course_id FROM lecturer_courses WHERE lecturer_id = ?))
                      ORDER BY a.created_at DESC, a.id DESC",
                     [$lecturerInfo['faculty'], $lecturerInfo['department_id'], $user['id']])->fetchAll();
        $materialRows = q('SELECT m.id, m.title, m.original_name, m.mime_type, m.file_size, m.created_at,
                                  c.id AS course_id, c.code AS course_code, c.title AS course_title
                           FROM learning_materials m JOIN courses c ON c.id = m.course_id
                           JOIN lecturer_courses lc ON lc.course_id = c.id
                           WHERE lc.lecturer_id = ? ORDER BY m.created_at DESC, m.id DESC', [$user['id']])->fetchAll();
        $timetableRows = q('SELECT t.id, t.title, t.academic_year, t.semester, t.original_name, t.file_size, t.created_at,
                                   d.name AS department
                            FROM timetables t LEFT JOIN departments d ON d.id = t.department_id
                            LEFT JOIN lecturers l ON l.department_id = t.department_id AND l.user_id = ?
                            WHERE t.department_id IS NULL OR l.user_id IS NOT NULL
                            ORDER BY t.created_at DESC, t.id DESC', [$user['id']])->fetchAll();
    } else {
        $annRows = q('SELECT a.id, a.title, a.content, a.created_at, a.course_id, u.full_name AS author,
                             c.code AS course_code, a.audience_type, a.audience_faculty,
                             ad.code AS audience_department_code
                      FROM announcements a JOIN users u ON u.id = a.author_id
                      LEFT JOIN courses c ON c.id = a.course_id
                      LEFT JOIN departments ad ON ad.id = a.audience_department_id
                      ORDER BY a.created_at DESC, a.id DESC')->fetchAll();
        $materialRows = q('SELECT m.id, m.title, m.original_name, m.mime_type, m.file_size, m.created_at,
                                  c.id AS course_id, c.code AS course_code, c.title AS course_title
                           FROM learning_materials m JOIN courses c ON c.id = m.course_id
                           ORDER BY m.created_at DESC, m.id DESC')->fetchAll();
        $timetableRows = q('SELECT t.id, t.title, t.academic_year, t.semester, t.original_name, t.file_size, t.created_at,
                                   d.name AS department
                            FROM timetables t LEFT JOIN departments d ON d.id = t.department_id
                            ORDER BY t.created_at DESC, t.id DESC')->fetchAll();
    }
    $out['announcements'] = array_map(fn($r) => [
        'id' => (int)$r['id'], 'title' => $r['title'], 'content' => $r['content'],
        'summary' => mb_substr($r['content'], 0, 180), 'author' => $r['author'],
        'date' => date('M j, Y', strtotime($r['created_at'])),
        'category' => match ($r['audience_type']) {
            'faculty' => 'Faculty • ' . $r['audience_faculty'],
            'department' => 'Department • ' . $r['audience_department_code'],
            'course' => 'Course • ' . $r['course_code'],
            default => 'Campus-wide',
        },
        'audienceType' => $r['audience_type'],
        'courseId' => $r['course_id'] === null ? null : (int)$r['course_id'],
        'courseCode' => $r['course_code'], 'isUrgent' => false,
    ], $annRows);
    $out['resources'] = array_map(fn($r) => [
        'id' => (int)$r['id'], 'fileId' => (int)$r['id'], 'title' => $r['title'],
        'filename' => $r['original_name'], 'mimeType' => $r['mime_type'], 'fileSize' => number_format((int)$r['file_size'] / 1024, 0) . ' KB',
        'uploadDate' => date('M j, Y', strtotime($r['created_at'])), 'courseId' => (int)$r['course_id'],
        'courseCode' => $r['course_code'], 'course' => $r['course_code'] . ' • ' . $r['course_title'],
    ], $materialRows);
    $out['timetables'] = array_map(fn($r) => [
        'id' => (int)$r['id'], 'fileId' => (int)$r['id'], 'title' => $r['title'],
        'filename' => $r['original_name'], 'fileSize' => number_format((int)$r['file_size'] / 1024, 0) . ' KB',
        'academicYear' => $r['academic_year'], 'semester' => (int)$r['semester'],
        'department' => $r['department'] ?: 'All departments', 'uploadDate' => date('M j, Y', strtotime($r['created_at'])),
    ], $timetableRows);
    $out['schedules'] = schedules_for($user);
    $out['assignments'] = assignments_for($user);
    $out['examinations'] = exams_for($user);
    $out['lecturerEvaluations'] = evaluations_for($user);
    $out['lecturePulseHistory'] = lecture_pulse_history_for($user);
    $out['queueServices'] = queue_services_for();
    $out['myQueueTicket'] = queue_ticket_for_user((int)$user['id']);
    $out['academicWarnings'] = academic_warnings_for($user);
    if ($user['role'] !== 'student') $out['academicWarningSettings'] = academic_warning_settings_for();
    $out['lostFound'] = lost_found_for_user($user);
    $out['issues'] = issues_for($user);
    $out['notifications'] = notifications_for($user);
    respond($out);
}

// ---------------------------------------------- registrar-only administration

if ($method === 'GET' && $path === '/schedules') {
    $user = require_user();
    respond(['schedules' => schedules_for($user)]);
}

if ($method === 'POST' && $path === '/schedules') {
    $registrar = require_role('registrar');
    $in = body();
    $courseId = int_field($in, 'courseId', 'Course');
    $lecturerId = int_field($in, 'lecturerId', 'Lecturer');
    $weekday = (string)($in['weekday'] ?? '');
    if (!in_array($weekday, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], true)) fail(422, 'Choose a valid weekday.');
    $startsAt = (string)($in['startsAt'] ?? '');
    $endsAt = (string)($in['endsAt'] ?? '');
    if (!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $startsAt)
        || !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $endsAt) || $startsAt >= $endsAt) {
        fail(422, 'Enter a valid start and end time; end time must be later.');
    }
    $classroom = str_field($in, 'classroom', 'Classroom', 1, 80);
    $year = trim((string)($in['academicYear'] ?? academic_year()));
    if (!preg_match('/^\d{4}-\d{4}$/', $year)) fail(422, 'Enter an academic year in YYYY-YYYY format.');
    $semester = int_field($in, 'semester', 'Semester', 1, 2);
    if (!q('SELECT 1 FROM courses WHERE id = ?', [$courseId])->fetch()) fail(422, 'Choose a valid course.');
    if (!q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$lecturerId, $courseId])->fetch()) {
        fail(422, 'The lecturer must be assigned to this course first.');
    }

    $conflicts = schedule_conflicts($courseId, $lecturerId, $weekday, $startsAt, $endsAt, $classroom, $year, $semester);
    if ($conflicts) {
        $startMinutes = ((int)substr($startsAt, 0, 2) * 60) + (int)substr($startsAt, 3, 2);
        $endMinutes = ((int)substr($endsAt, 0, 2) * 60) + (int)substr($endsAt, 3, 2);
        $duration = $endMinutes - $startMinutes;
        $alternatives = [];
        foreach (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as $candidateDay) {
            foreach ([480, 600, 780, 900] as $candidateStart) {
                if ($candidateStart + $duration > 1080) continue;
                $candidateStartText = sprintf('%02d:%02d', intdiv($candidateStart, 60), $candidateStart % 60);
                $candidateEnd = $candidateStart + $duration;
                $candidateEndText = sprintf('%02d:%02d', intdiv($candidateEnd, 60), $candidateEnd % 60);
                if (!schedule_conflicts($courseId, $lecturerId, $candidateDay, $candidateStartText, $candidateEndText,
                                        $classroom, $year, $semester)) {
                    $alternatives[] = ['weekday' => $candidateDay, 'startsAt' => $candidateStartText, 'endsAt' => $candidateEndText];
                    if (count($alternatives) === 3) break 2;
                }
            }
        }
        respond(['error' => 'This schedule conflicts with existing classes.', 'conflicts' => $conflicts, 'alternatives' => $alternatives], 409);
    }
    q('INSERT INTO class_schedules (course_id, lecturer_id, weekday, starts_at, ends_at, classroom, academic_year, semester, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [$courseId, $lecturerId, $weekday, $startsAt . ':00', $endsAt . ':00', $classroom, $year, $semester, $registrar['id']]);
    respond(['ok' => true, 'scheduleId' => (int)db()->lastInsertId()], 201);
}

if ($method === 'GET' && $path === '/assignments') {
    $user = require_role('student', 'lecturer');
    respond(['assignments' => assignments_for($user)]);
}

if ($method === 'GET' && $path === '/exams') {
    $user = require_role('student', 'lecturer', 'registrar');
    respond(['examinations' => exams_for($user)]);
}

if ($method === 'GET' && $path === '/evaluations') {
    $user = require_role('student', 'lecturer', 'registrar');
    respond(['evaluations' => evaluations_for($user)]);
}

if ($method === 'POST' && $path === '/evaluations') {
    $registrar = require_role('registrar');
    $in = body();
    $courseId = int_field($in, 'courseId', 'Course');
    $title = trim((string)($in['title'] ?? ''));
    $opensAt = trim((string)($in['opensAt'] ?? ''));
    $closesAt = trim((string)($in['closesAt'] ?? ''));
    if ($title === '' || mb_strlen($title) > 160) fail(422, 'Enter an evaluation title up to 160 characters.');
    $parseDate = static function (string $value): ?DateTime {
        $date = DateTime::createFromFormat('!Y-m-d\TH:i', $value);
        $errors = DateTime::getLastErrors();
        return $date && (!$errors || (!$errors['warning_count'] && !$errors['error_count'])) ? $date : null;
    };
    $opens = $parseDate($opensAt);
    $closes = $parseDate($closesAt);
    if (!$opens || !$closes || $closes <= $opens) fail(422, 'Choose valid opening and closing times; closing must be later.');
    if (!q('SELECT 1 FROM courses WHERE id = ?', [$courseId])->fetch()) fail(422, 'Choose a valid course.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q("INSERT INTO lecturer_evaluations (course_id, created_by, title, opens_at, closes_at)
           VALUES (?, ?, ?, ?, ?)",
          [$courseId, $registrar['id'], $title, $opens->format('Y-m-d H:i:s'), $closes->format('Y-m-d H:i:s')]);
        $evaluationId = (int)$pdo->lastInsertId();
        $course = q('SELECT code FROM courses WHERE id = ?', [$courseId])->fetch();
        foreach (q('SELECT DISTINCT student_id FROM enrollments WHERE course_id = ?', [$courseId])->fetchAll() as $student) {
            q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
              [$student['student_id'], 'lecturer_evaluation', 'Course evaluation available',
               $course['code'] . ' · ' . $title . ' is ready for your anonymous feedback.']);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true, 'evaluationId' => $evaluationId], 201);
}

if ($method === 'POST' && preg_match('#^/evaluations/(\d+)/responses$#', $path, $m)) {
    $student = require_role('student');
    $evaluationId = (int)$m[1];
    $form = q('SELECT * FROM lecturer_evaluations WHERE id = ?', [$evaluationId])->fetch();
    if (!$form) fail(404, 'Evaluation form not found.');
    if (!q('SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?', [$student['id'], $form['course_id']])->fetch()) {
        fail(403, 'You are not enrolled in this course.');
    }
    $now = date('Y-m-d H:i:s');
    if ($form['status'] !== 'open' || $form['opens_at'] > $now || $form['closes_at'] < $now) {
        fail(409, 'This evaluation is not currently accepting responses.');
    }
    if (q('SELECT 1 FROM lecturer_evaluation_submissions WHERE evaluation_id = ? AND student_id = ?', [$evaluationId, $student['id']])->fetch()) {
        fail(409, 'You have already submitted feedback for this evaluation.');
    }
    $in = body();
    $ratings = [];
    foreach (['lessonClarity' => 'Lesson clarity', 'communication' => 'Communication',
              'learningMaterials' => 'Learning materials', 'engagement' => 'Engagement'] as $key => $label) {
        $ratings[] = int_field($in, $key, $label, 1, 5);
    }
    $comment = trim((string)($in['comment'] ?? ''));
    if (mb_strlen($comment) > 1500) fail(422, 'Comments must be 1500 characters or fewer.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q('INSERT INTO lecturer_evaluation_responses
           (evaluation_id, lesson_clarity, communication, learning_materials, engagement, comment)
           VALUES (?, ?, ?, ?, ?, ?)', array_merge([$evaluationId], $ratings, [$comment === '' ? null : $comment]));
        q('INSERT INTO lecturer_evaluation_submissions (evaluation_id, student_id) VALUES (?, ?)',
          [$evaluationId, $student['id']]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        if ($e instanceof PDOException && is_duplicate($e)) fail(409, 'You have already submitted feedback for this evaluation.');
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'GET' && preg_match('#^/evaluations/(\d+)/results$#', $path, $m)) {
    $user = require_role('lecturer', 'registrar');
    $evaluationId = (int)$m[1];
    if ($user['role'] === 'lecturer' &&
        !q('SELECT 1 FROM lecturer_evaluations e JOIN lecturer_courses lc ON lc.course_id = e.course_id
            WHERE e.id = ? AND lc.lecturer_id = ?', [$evaluationId, $user['id']])->fetch()) {
        fail(403, 'You may only view results for courses you teach.');
    }
    respond(['results' => evaluation_results_for($evaluationId)]);
}

if ($method === 'PUT' && preg_match('#^/evaluations/(\d+)$#', $path, $m)) {
    require_role('registrar');
    $evaluationId = (int)$m[1];
    $status = (string)(body()['status'] ?? '');
    if (!in_array($status, ['open', 'closed'], true)) fail(422, 'Choose open or closed.');
    if (!q('SELECT 1 FROM lecturer_evaluations WHERE id = ?', [$evaluationId])->fetch()) fail(404, 'Evaluation form not found.');
    q('UPDATE lecturer_evaluations SET status = ? WHERE id = ?', [$status, $evaluationId]);
    respond(['ok' => true]);
}

if ($method === 'POST' && $path === '/exams') {
    $registrar = require_role('registrar');
    [$courseId, $title, $startsAt, $endsAt, $venue, $year, $semester] = exam_input(body());
    $conflicts = exam_conflicts($courseId, $startsAt, $endsAt, $venue, $year, $semester);
    if ($conflicts) respond(['error' => 'This exam conflicts with another scheduled exam.', 'conflicts' => $conflicts], 409);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q("INSERT INTO examinations (course_id, created_by, title, starts_at, ends_at, venue, academic_year, semester)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [$courseId, $registrar['id'], $title, $startsAt, $endsAt, $venue, $year, $semester]);
        $examId = (int)$pdo->lastInsertId();
        $course = q('SELECT code FROM courses WHERE id = ?', [$courseId])->fetch();
        $students = q('SELECT DISTINCT student_id FROM enrollments
                       WHERE course_id = ? AND academic_year = ? AND semester = ?', [$courseId, $year, $semester])->fetchAll();
        foreach ($students as $student) {
            q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
              [$student['student_id'], 'exam_scheduled', 'Examination scheduled',
               $course['code'] . ' · ' . $title . ' on ' . $startsAt . ' at ' . $venue . '.']);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true, 'examId' => $examId], 201);
}

if ($method === 'PUT' && preg_match('#^/exams/(\d+)$#', $path, $m)) {
    $registrar = require_role('registrar');
    $examId = (int)$m[1];
    $existing = q('SELECT * FROM examinations WHERE id = ?', [$examId])->fetch();
    if (!$existing) fail(404, 'Examination not found.');
    if ($existing['status'] !== 'scheduled') fail(409, 'Only scheduled exams can be changed.');
    $in = body();
    $pdo = db();
    $pdo->beginTransaction();
    try {
        if (isset($in['status'])) {
            $status = (string)$in['status'];
            if (!in_array($status, ['cancelled', 'completed'], true)) fail(422, 'Choose cancelled or completed.');
            q('UPDATE examinations SET status = ? WHERE id = ?', [$status, $examId]);
            $course = q('SELECT code FROM courses WHERE id = ?', [$existing['course_id']])->fetch();
            $students = q('SELECT DISTINCT student_id FROM enrollments
                           WHERE course_id = ? AND academic_year = ? AND semester = ?',
                          [$existing['course_id'], $existing['academic_year'], $existing['semester']])->fetchAll();
            foreach ($students as $student) {
                q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
                  [$student['student_id'], 'exam_update', 'Examination ' . $status,
                   $course['code'] . ' · ' . $existing['title'] . ' has been marked ' . $status . '.']);
            }
            $pdo->commit();
            respond(['ok' => true]);
        }
        [$courseId, $title, $startsAt, $endsAt, $venue, $year, $semester] = exam_input($in);
        $conflicts = exam_conflicts($courseId, $startsAt, $endsAt, $venue, $year, $semester, $examId);
        if ($conflicts) {
            $pdo->rollBack();
            respond(['error' => 'This exam conflicts with another scheduled exam.', 'conflicts' => $conflicts], 409);
        }
        q('UPDATE examinations SET course_id = ?, title = ?, starts_at = ?, ends_at = ?, venue = ?,
                                  academic_year = ?, semester = ? WHERE id = ?',
          [$courseId, $title, $startsAt, $endsAt, $venue, $year, $semester, $examId]);
        $course = q('SELECT code FROM courses WHERE id = ?', [$courseId])->fetch();
        $students = q('SELECT DISTINCT student_id FROM enrollments
                       WHERE course_id = ? AND academic_year = ? AND semester = ?', [$courseId, $year, $semester])->fetchAll();
        foreach ($students as $student) {
            q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
              [$student['student_id'], 'exam_update', 'Examination schedule changed',
               $course['code'] . ' · ' . $title . ' is now scheduled for ' . $startsAt . ' at ' . $venue . '.']);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'GET' && $path === '/lecture-pulse/history') {
    $lecturer = require_role('lecturer');
    respond(['sessions' => lecture_pulse_history_for($lecturer)]);
}

if ($method === 'GET' && $path === '/issues') {
    $user = require_user();
    respond(['issues' => issues_for($user)]);
}

if ($method === 'POST' && $path === '/issues') {
    $user = require_role('student', 'lecturer');
    $in = body();
    $category = str_field($in, 'category', 'Category', 2, 80);
    $title = str_field($in, 'title', 'Title', 2, 160);
    $location = str_field($in, 'location', 'Location', 2, 160);
    $description = str_field($in, 'description', 'Description', 5, 5000);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q('INSERT INTO campus_issues (ticket_code, created_by, category, title, location, description)
           VALUES (?, ?, ?, ?, ?, ?)', ['TMP-' . bin2hex(random_bytes(8)), $user['id'], $category, $title, $location, $description]);
        $issueId = (int)$pdo->lastInsertId();
        $ticketCode = 'ISS-' . date('Y') . '-' . str_pad((string)$issueId, 6, '0', STR_PAD_LEFT);
        q('UPDATE campus_issues SET ticket_code = ? WHERE id = ?', [$ticketCode, $issueId]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true, 'ticketCode' => $ticketCode], 201);
}

if ($method === 'PUT' && preg_match('#^/issues/(\d+)$#', $path, $m)) {
    $staff = require_role('registrar');
    $issueId = (int)$m[1];
    $in = body();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['open', 'in_progress', 'resolved', 'rejected'], true)) fail(422, 'Choose a valid issue status.');
    $note = trim((string)($in['note'] ?? ''));
    if (mb_strlen($note) > 2000) fail(422, 'Resolution note must be at most 2000 characters.');
    $issue = q('SELECT created_by, ticket_code FROM campus_issues WHERE id = ?', [$issueId])->fetch();
    if (!$issue) fail(404, 'Issue ticket not found.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q('UPDATE campus_issues SET status = ?, resolution = ?, assigned_to = ? WHERE id = ?',
          [$status, $note !== '' ? $note : null, $staff['id'], $issueId]);
        q('INSERT INTO campus_issue_updates (issue_id, actor_id, status, note) VALUES (?, ?, ?, ?)',
          [$issueId, $staff['id'], $status, $note !== '' ? $note : null]);
        q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
          [$issue['created_by'], 'issue_update', 'Issue ticket updated',
           $issue['ticket_code'] . ' is now ' . str_replace('_', ' ', $status) . ($note !== '' ? ': ' . $note : '.')]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'GET' && $path === '/notifications') {
    $user = require_user();
    respond(['notifications' => notifications_for($user)]);
}

if ($method === 'POST' && preg_match('#^/notifications/(\d+)/read$#', $path, $m)) {
    $user = require_user();
    $updated = q('UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
                 [(int)$m[1], $user['id']]);
    if ($updated->rowCount() === 0 && !q('SELECT 1 FROM notifications WHERE id = ? AND user_id = ?', [(int)$m[1], $user['id']])->fetch()) {
        fail(404, 'Notification not found.');
    }
    respond(['ok' => true]);
}

if ($method === 'POST' && $path === '/queues/tickets') {
    $user = require_role('student', 'lecturer');
    $serviceId = int_field(body(), 'serviceId', 'Service');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        $service = q('SELECT id, active FROM queue_services WHERE id = ?' . $lock, [$serviceId])->fetch();
        if (!$service) fail(404, 'Queue service not found.');
        if (!(bool)$service['active']) fail(409, 'This service is not currently accepting queue tickets.');
        $existing = q("SELECT ticket_code FROM queue_tickets
                       WHERE user_id = ? AND status IN ('waiting','called') LIMIT 1", [$user['id']])->fetch();
        if ($existing) fail(409, 'You already have an active queue ticket: ' . $existing['ticket_code']);
        q('INSERT INTO queue_tickets (service_id, user_id, ticket_code) VALUES (?, ?, ?)',
          [$serviceId, $user['id'], 'TMP-' . bin2hex(random_bytes(8))]);
        $ticketId = (int)$pdo->lastInsertId();
        $ticketCode = 'Q-' . date('ymd') . '-' . str_pad((string)$ticketId, 6, '0', STR_PAD_LEFT);
        q('UPDATE queue_tickets SET ticket_code = ? WHERE id = ?', [$ticketCode, $ticketId]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true, 'ticketCode' => $ticketCode, 'ticket' => queue_ticket_for_user((int)$user['id'])], 201);
}

if ($method === 'POST' && preg_match('#^/queues/tickets/(\d+)/cancel$#', $path, $m)) {
    $user = require_role('student', 'lecturer');
    $ticketId = (int)$m[1];
    $updated = q("UPDATE queue_tickets SET status = 'cancelled', closed_at = CURRENT_TIMESTAMP
                  WHERE id = ? AND user_id = ? AND status = 'waiting'", [$ticketId, $user['id']]);
    if ($updated->rowCount() === 0) {
        $ticket = q('SELECT user_id, status FROM queue_tickets WHERE id = ?', [$ticketId])->fetch();
        if (!$ticket) fail(404, 'Queue ticket not found.');
        if ((int)$ticket['user_id'] !== (int)$user['id']) fail(404, 'Queue ticket not found.');
        fail(409, 'Only a waiting ticket can be cancelled.');
    }
    respond(['ok' => true]);
}

if ($method === 'GET' && preg_match('#^/queues/services/(\d+)$#', $path, $m)) {
    require_role('registrar');
    respond(queue_board_for((int)$m[1]));
}

if ($method === 'POST' && preg_match('#^/queues/services/(\d+)/call-next$#', $path, $m)) {
    $staff = require_role('registrar');
    $serviceId = (int)$m[1];
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        $service = q('SELECT id, name FROM queue_services WHERE id = ?' . $lock, [$serviceId])->fetch();
        if (!$service) fail(404, 'Queue service not found.');
        if (q("SELECT 1 FROM queue_tickets WHERE service_id = ? AND status = 'called' LIMIT 1", [$serviceId])->fetch()) {
            fail(409, 'Complete the currently called ticket before calling another student.');
        }
        $ticket = q("SELECT id, user_id, ticket_code FROM queue_tickets
                     WHERE service_id = ? AND status = 'waiting' ORDER BY created_at, id LIMIT 1" . $lock,
                    [$serviceId])->fetch();
        if (!$ticket) fail(404, 'There are no waiting tickets for this service.');
        q("UPDATE queue_tickets SET status = 'called', called_at = CURRENT_TIMESTAMP
           WHERE id = ? AND status = 'waiting'", [$ticket['id']]);
        q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
          [$ticket['user_id'], 'queue_called', 'Your turn is next', 'Please go to the ' . $service['name'] . ' service counter. Ticket ' . $ticket['ticket_code'] . '.']);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true, 'ticketCode' => $ticket['ticket_code']]);
}

if ($method === 'POST' && preg_match('#^/queues/tickets/(\d+)/close$#', $path, $m)) {
    $staff = require_role('registrar');
    $ticketId = (int)$m[1];
    $in = body();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['completed', 'skipped'], true)) fail(422, 'Choose completed or skipped.');
    $note = trim((string)($in['note'] ?? ''));
    if ($status === 'skipped' && $note === '') fail(422, 'A reason is required when skipping a ticket.');
    if (mb_strlen($note) > 500) fail(422, 'The note must be at most 500 characters.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        $ticket = q("SELECT user_id, ticket_code FROM queue_tickets WHERE id = ? AND status = 'called'" . $lock, [$ticketId])->fetch();
        if (!$ticket) fail(409, 'Only a called ticket can be completed or skipped.');
        q('UPDATE queue_tickets SET status = ?, note = ?, closed_at = CURRENT_TIMESTAMP WHERE id = ? AND status = ?',
          [$status, $note !== '' ? $note : null, $ticketId, 'called']);
        q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
          [$ticket['user_id'], 'queue_update', 'Queue ticket updated',
           $ticket['ticket_code'] . ' was marked ' . $status . ($note !== '' ? ': ' . $note : '.')]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/queues/services/(\d+)$#', $path, $m)) {
    require_role('registrar');
    $in = body();
    if (!is_bool($in['active'] ?? null)) fail(422, 'Specify whether the service is active.');
    $updated = q('UPDATE queue_services SET active = ? WHERE id = ?', [$in['active'] ? 1 : 0, (int)$m[1]]);
    if ($updated->rowCount() === 0 && !q('SELECT 1 FROM queue_services WHERE id = ?', [(int)$m[1]])->fetch()) {
        fail(404, 'Queue service not found.');
    }
    respond(['ok' => true]);
}

if ($method === 'GET' && $path === '/academic-warnings') {
    $user = require_role('registrar', 'lecturer');
    respond(['warnings' => academic_warnings_for($user), 'settings' => academic_warning_settings_for()]);
}

if ($method === 'POST' && $path === '/academic-warnings/scan') {
    require_role('registrar');
    respond(scan_academic_warnings());
}

if ($method === 'PUT' && $path === '/academic-warnings/settings') {
    require_role('registrar');
    $in = body();
    $maxAbsences = int_field($in, 'maxAbsences', 'Absence threshold');
    $maxMissing = int_field($in, 'maxMissingAssignments', 'Missing assignment threshold');
    $minGrade = $in['minAverageGrade'] ?? null;
    if ($maxAbsences < 1 || $maxAbsences > 50) fail(422, 'Absence threshold must be between 1 and 50.');
    if ($maxMissing < 1 || $maxMissing > 50) fail(422, 'Missing assignment threshold must be between 1 and 50.');
    if ((!is_int($minGrade) && !is_float($minGrade) && !(is_string($minGrade) && is_numeric($minGrade)))
        || !is_finite((float)$minGrade) || (float)$minGrade < 0 || (float)$minGrade > 100) {
        fail(422, 'Minimum average grade must be between 0 and 100.');
    }
    q('UPDATE academic_warning_settings
       SET max_absences = ?, max_missing_assignments = ?, min_average_grade = ? WHERE id = 1',
      [$maxAbsences, $maxMissing, number_format((float)$minGrade, 2, '.', '')]);
    respond(['ok' => true, 'settings' => academic_warning_settings_for()]);
}

if ($method === 'POST' && preg_match('#^/academic-warnings/(\d+)/follow-up$#', $path, $m)) {
    $actor = require_role('registrar', 'lecturer');
    $warningId = (int)$m[1];
    $in = body();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['reviewed', 'resolved'], true)) fail(422, 'Choose reviewed or resolved.');
    $note = str_field($in, 'note', 'Follow-up note', 2, 2000);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        $warning = q('SELECT student_id, course_id, status FROM academic_warnings WHERE id = ?' . $lock, [$warningId])->fetch();
        if (!$warning) fail(404, 'Academic warning not found.');
        if ($actor['role'] === 'lecturer' &&
            !q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?',
               [$actor['id'], $warning['course_id']])->fetch()) {
            fail(403, 'You are not assigned to this course.');
        }
        if ($warning['status'] === 'resolved') fail(409, 'This warning is already resolved.');
        q('UPDATE academic_warnings SET status = ? WHERE id = ?', [$status, $warningId]);
        q('INSERT INTO academic_warning_actions (warning_id, actor_id, status, note) VALUES (?, ?, ?, ?)',
          [$warningId, $actor['id'], $status, $note]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'POST' && $path === '/lost-found/reports') {
    $user = require_role('student', 'lecturer');
    $in = $_POST ?: body();
    $type = (string)($in['type'] ?? '');
    if (!in_array($type, ['lost', 'found'], true)) fail(422, 'Choose lost or found.');
    $name = str_field($in, 'itemName', 'Item name', 2, 120);
    $category = str_field($in, 'category', 'Category', 2, 80);
    $description = str_field($in, 'description', 'Description', 5, 4000);
    $location = str_field($in, 'location', 'Location', 2, 160);
    $dateText = trim((string)($in['eventDate'] ?? ''));
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $dateText);
    $dateErrors = DateTimeImmutable::getLastErrors();
    if (!$date || ($dateErrors !== false && ($dateErrors['warning_count'] || $dateErrors['error_count']))
        || $date->format('Y-m-d') !== $dateText || $date > new DateTimeImmutable('today')) {
        fail(422, 'Enter a valid lost/found date that is not in the future.');
    }
    $photo = null;
    if (isset($_FILES['photo']) && (int)($_FILES['photo']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        $photo = receive_upload('photo', ['jpg', 'jpeg', 'png', 'webp']);
    }
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q('INSERT INTO lost_found_reports (report_code, report_type, created_by, item_name, category, description,
                                            location, event_date, photo_name, photo_stored, photo_mime, photo_size)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          ['TMP-' . bin2hex(random_bytes(8)), $type, $user['id'], $name, $category, $description, $location,
           $dateText, $photo['originalName'] ?? null, $photo['storedName'] ?? null, $photo['mimeType'] ?? null,
           $photo['fileSize'] ?? null]);
        $reportId = (int)$pdo->lastInsertId();
        $reportCode = strtoupper($type) . '-' . date('ymd') . '-' . str_pad((string)$reportId, 6, '0', STR_PAD_LEFT);
        q('UPDATE lost_found_reports SET report_code = ? WHERE id = ?', [$reportCode, $reportId]);
        $report = ['item_name' => $name, 'category' => $category, 'description' => $description,
                   'location' => $location, 'event_date' => $dateText];
        $otherType = $type === 'lost' ? 'found' : 'lost';
        $candidates = q("SELECT id, created_by, report_type, item_name, category, description, location, event_date
                         FROM lost_found_reports WHERE report_type = ? AND status = 'open' AND created_by <> ?
                           AND lower(category) = lower(?) ORDER BY created_at DESC LIMIT 200",
                        [$otherType, $user['id'], $category])->fetchAll();
        foreach ($candidates as $candidate) {
            $score = lost_found_match_score($report, $candidate);
            if ($score < 50) continue;
            $lostId = $type === 'lost' ? $reportId : (int)$candidate['id'];
            $foundId = $type === 'found' ? $reportId : (int)$candidate['id'];
            q('INSERT INTO lost_found_matches (lost_report_id, found_report_id, match_score) VALUES (?, ?, ?)',
              [$lostId, $foundId, $score]);
            q("UPDATE lost_found_reports SET status = 'matched' WHERE id IN (?, ?)", [$lostId, $foundId]);
            foreach (array_unique([(int)$candidate['created_by'], (int)$user['id']]) as $recipient) {
                q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
                  [$recipient, 'lost_found_match', 'Possible lost-and-found match',
                   'A report may match your ' . $type . ' item. Review Lost & Found in Campus Services.']);
            }
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        if ($photo) {
            $photoPath = (string)cfg('upload_dir') . DIRECTORY_SEPARATOR . $photo['storedName'];
            if (is_file($photoPath)) unlink($photoPath);
        }
        throw $e;
    }
    respond(['ok' => true, 'reportId' => $reportId, 'reportCode' => $reportCode], 201);
}

if ($method === 'POST' && preg_match('#^/lost-found/matches/(\d+)/claim$#', $path, $m)) {
    $user = require_role('student', 'lecturer');
    $note = str_field(body(), 'ownershipDetails', 'Ownership details', 10, 2000);
    $matchId = (int)$m[1];
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        $match = q("SELECT m.status, m.lost_report_id, m.found_report_id,
                           l.created_by AS lost_owner, f.created_by AS found_owner, f.report_code
                    FROM lost_found_matches m JOIN lost_found_reports l ON l.id = m.lost_report_id
                    JOIN lost_found_reports f ON f.id = m.found_report_id
                    WHERE m.id = ?" . $lock, [$matchId])->fetch();
        if (!$match) fail(404, 'Possible match not found.');
        if ((int)$match['lost_owner'] !== (int)$user['id']) fail(404, 'Possible match not found.');
        if ($match['status'] !== 'suggested') fail(409, 'This possible match is no longer available to claim.');
        q("UPDATE lost_found_matches SET status = 'claimed', claimed_by = ?, claim_note = ? WHERE id = ?",
          [$user['id'], $note, $matchId]);
        q("UPDATE lost_found_reports SET status = 'matched' WHERE id IN (?, ?)",
          [$match['lost_report_id'], $match['found_report_id']]);
        q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
          [$match['found_owner'], 'lost_found_claim', 'Possible item match is being reviewed',
           'A possible match for found item ' . $match['report_code'] . ' was reported. Staff will verify ownership before return.']);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/lost-found/matches/(\d+)/review$#', $path, $m)) {
    $staff = require_role('registrar');
    $in = body();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['verified', 'rejected', 'returned'], true)) fail(422, 'Choose verified, rejected, or returned.');
    $note = str_field($in, 'note', 'Review note', 2, 2000);
    $matchId = (int)$m[1];
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
        $match = q("SELECT m.status, m.claimed_by, l.id AS lost_id, l.created_by AS lost_owner,
                           f.id AS found_id, f.created_by AS found_owner
                    FROM lost_found_matches m JOIN lost_found_reports l ON l.id = m.lost_report_id
                    JOIN lost_found_reports f ON f.id = m.found_report_id
                    WHERE m.id = ?" . $lock, [$matchId])->fetch();
        if (!$match) fail(404, 'Possible match not found.');
        if ($status === 'returned' && $match['status'] !== 'verified') fail(409, 'Verify ownership before marking an item returned.');
        if (in_array($match['status'], ['rejected', 'returned'], true)) fail(409, 'This match has already been closed.');
        if (in_array($status, ['verified', 'rejected'], true) && $match['status'] !== 'claimed') {
            fail(409, 'A claimant must submit ownership details before staff review.');
        }
        q('UPDATE lost_found_matches SET status = ?, reviewed_by = ?, review_note = ? WHERE id = ?',
          [$status, $staff['id'], $note, $matchId]);
        if ($status === 'returned') {
            q("UPDATE lost_found_reports SET status = 'returned' WHERE id IN (?, ?)", [$match['lost_id'], $match['found_id']]);
        } elseif ($status === 'rejected') {
            q("UPDATE lost_found_reports SET status = 'open' WHERE id IN (?, ?)", [$match['lost_id'], $match['found_id']]);
        }
        foreach (array_unique([(int)$match['lost_owner'], (int)$match['found_owner']]) as $recipient) {
            q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
              [$recipient, 'lost_found_review', 'Lost-and-found match updated',
               'Staff recorded the match as ' . $status . '. Review Lost & Found for the update.']);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'POST' && $path === '/assignments') {
    $lecturer = require_role('lecturer');
    $in = body();
    $courseId = int_field($in, 'courseId', 'Course');
    if (!q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$lecturer['id'], $courseId])->fetch()) {
        fail(403, 'You do not teach this course.');
    }
    $title = str_field($in, 'title', 'Assignment title', 2, 160);
    $instructions = str_field($in, 'instructions', 'Instructions', 2, 5000);
    $dueText = trim((string)($in['dueAt'] ?? ''));
    $dueTimestamp = strtotime($dueText);
    if ($dueTimestamp === false) fail(422, 'Enter a valid assignment deadline.');
    $maxScore = $in['maxScore'] ?? null;
    if ((!is_int($maxScore) && !is_float($maxScore) && !(is_string($maxScore) && is_numeric($maxScore)))
        || !is_finite((float)$maxScore) || (float)$maxScore <= 0 || (float)$maxScore > 10000) {
        fail(422, 'Maximum score must be greater than zero and at most 10000.');
    }
    q('INSERT INTO assignments (course_id, lecturer_id, title, instructions, due_at, max_score)
       VALUES (?, ?, ?, ?, ?, ?)',
      [$courseId, $lecturer['id'], $title, $instructions, date('Y-m-d H:i:s', $dueTimestamp), number_format((float)$maxScore, 2, '.', '')]);
    respond(['ok' => true, 'assignmentId' => (int)db()->lastInsertId()], 201);
}

if ($method === 'POST' && preg_match('#^/assignments/(\d+)/submissions$#', $path, $m)) {
    $student = require_role('student');
    $assignmentId = (int)$m[1];
    $assignment = q("SELECT a.course_id, a.due_at FROM assignments a
                     WHERE a.id = ? AND a.status = 'published'", [$assignmentId])->fetch();
    if (!$assignment) fail(404, 'Assignment not found or closed.');
    if (!q('SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ? AND academic_year = ? AND semester = ?',
           [$student['id'], $assignment['course_id'], academic_year(), current_semester()])->fetch()) {
        fail(403, 'You are not enrolled in this course.');
    }
    $upload = receive_upload('file', ['pdf', 'doc', 'docx', 'txt']);
    $pdo = db();
    try {
        $pdo->beginTransaction();
        $revision = (int)q('SELECT COALESCE(MAX(revision), 0) + 1 FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
                           [$assignmentId, $student['id']])->fetchColumn();
        q('INSERT INTO assignment_submissions (assignment_id, student_id, revision, original_name, stored_name, mime_type, file_size)
           VALUES (?, ?, ?, ?, ?, ?, ?)',
          [$assignmentId, $student['id'], $revision, $upload['originalName'], $upload['storedName'],
           $upload['mimeType'], $upload['fileSize']]);
        $submissionId = (int)$pdo->lastInsertId();
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        @unlink((string)cfg('upload_dir') . DIRECTORY_SEPARATOR . $upload['storedName']);
        throw $e;
    }
    respond(['ok' => true, 'submissionId' => $submissionId, 'revision' => $revision,
             'late' => strtotime((string)$assignment['due_at']) < time()], 201);
}

if ($method === 'PUT' && preg_match('#^/assignment-submissions/(\d+)/grade$#', $path, $m)) {
    $lecturer = require_role('lecturer');
    $submissionId = (int)$m[1];
    $in = body();
    $grade = $in['grade'] ?? null;
    if ((!is_int($grade) && !is_float($grade) && !(is_string($grade) && is_numeric($grade)))
        || !is_finite((float)$grade) || (float)$grade < 0) fail(422, 'Enter a valid non-negative grade.');
    $feedback = trim((string)($in['feedback'] ?? ''));
    if (mb_strlen($feedback) > 5000) fail(422, 'Feedback must be at most 5000 characters.');
    $submission = q('SELECT s.assignment_id, a.max_score, a.lecturer_id
                     FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
                     WHERE s.id = ?', [$submissionId])->fetch();
    if (!$submission) fail(404, 'Assignment submission not found.');
    if ((int)$submission['lecturer_id'] !== (int)$lecturer['id']) fail(403, 'You do not teach this assignment.');
    if ((float)$grade > (float)$submission['max_score']) fail(422, 'Grade cannot exceed the assignment maximum score.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        q('INSERT INTO assignment_grade_history (submission_id, grade, feedback, graded_by) VALUES (?, ?, ?, ?)',
          [$submissionId, number_format((float)$grade, 2, '.', ''), $feedback, $lecturer['id']]);
        q('UPDATE assignment_submissions SET grade = ?, feedback = ?, graded_by = ?, graded_at = CURRENT_TIMESTAMP WHERE id = ?',
          [number_format((float)$grade, 2, '.', ''), $feedback, $lecturer['id'], $submissionId]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true]);
}

if ($method === 'GET' && preg_match('#^/assignment-submissions/(\d+)/history$#', $path, $m)) {
    $user = require_role('student', 'lecturer');
    $submission = q('SELECT s.student_id, a.lecturer_id FROM assignment_submissions s
                     JOIN assignments a ON a.id = s.assignment_id WHERE s.id = ?', [(int)$m[1]])->fetch();
    if (!$submission) fail(404, 'Assignment submission not found.');
    $allowed = ($user['role'] === 'student' && (int)$submission['student_id'] === (int)$user['id'])
        || ($user['role'] === 'lecturer' && (int)$submission['lecturer_id'] === (int)$user['id']);
    if (!$allowed) fail(403, 'You do not have permission to view this grade history.');
    $rows = q('SELECT grade, feedback, graded_at FROM assignment_grade_history
               WHERE submission_id = ? ORDER BY id', [(int)$m[1]])->fetchAll();
    respond(['history' => array_map(fn($r) => [
        'grade' => (float)$r['grade'], 'feedback' => $r['feedback'], 'gradedAt' => $r['graded_at'],
    ], $rows)]);
}

if ($method === 'GET' && preg_match('#^/files/assignment-submissions/(\d+)$#', $path, $m)) {
    $user = require_role('student', 'lecturer');
    $file = q('SELECT s.id, s.student_id, s.original_name, s.stored_name, s.mime_type, a.lecturer_id
               FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
               WHERE s.id = ?', [(int)$m[1]])->fetch();
    if (!$file) fail(404, 'Submission file not found.');
    $allowed = ($user['role'] === 'student' && (int)$file['student_id'] === (int)$user['id'])
        || ($user['role'] === 'lecturer' && (int)$file['lecturer_id'] === (int)$user['id']);
    if (!$allowed) fail(403, 'You do not have permission to access this submission.');
    $stored = basename((string)$file['stored_name']);
    $directory = realpath((string)cfg('upload_dir'));
    $pathOnDisk = $directory === false ? false : realpath($directory . DIRECTORY_SEPARATOR . $stored);
    if ($pathOnDisk === false || dirname($pathOnDisk) !== $directory || !is_file($pathOnDisk)) {
        fail(404, 'Submission file is no longer available.');
    }
    $safeName = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string)$file['original_name']) ?: 'submission';
    header('Content-Type: ' . $file['mime_type']);
    header('Content-Length: ' . filesize($pathOnDisk));
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', $safeName) . '"; filename*=UTF-8\'\'' . rawurlencode((string)$file['original_name']));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    readfile($pathOnDisk);
    exit;
}

if ($method === 'POST' && $path === '/timetables') {
    $registrar = require_role('registrar');
    $title = str_field($_POST, 'title', 'Title', 2, 160);
    $year = trim((string)($_POST['academicYear'] ?? academic_year()));
    if (!preg_match('/^\d{4}-\d{4}$/', $year)) fail(422, 'Enter an academic year in YYYY-YYYY format.');
    $semester = int_field($_POST, 'semester', 'Semester', 1, 2);
    $departmentId = trim((string)($_POST['departmentId'] ?? ''));
    $department = $departmentId === '' ? null : department_or_fail(int_field($_POST, 'departmentId', 'Department'));
    $upload = receive_upload('file', ['pdf', 'csv']);
    try {
        q('INSERT INTO timetables (department_id, title, academic_year, semester, original_name, stored_name, mime_type, file_size, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [$department['id'] ?? null, $title, $year, $semester, $upload['originalName'], $upload['storedName'],
           $upload['mimeType'], $upload['fileSize'], $registrar['id']]);
    } catch (Throwable $e) {
        @unlink((string)cfg('upload_dir') . DIRECTORY_SEPARATOR . $upload['storedName']);
        throw $e;
    }
    respond(['ok' => true], 201);
}

if ($method === 'POST' && $path === '/announcements') {
    $author = require_role('registrar', 'lecturer');
    $in = body();
    $title = str_field($in, 'title', 'Title', 2, 160);
    $content = str_field($in, 'content', 'Message', 2, 5000);
    $audienceType = (string)($in['audienceType'] ?? (isset($in['courseId']) || $author['role'] === 'lecturer' ? 'course' : 'campus'));
    if (!in_array($audienceType, ['campus', 'faculty', 'department', 'course'], true)) {
        fail(422, 'Choose a valid announcement audience.');
    }
    if ($author['role'] === 'lecturer' && $audienceType !== 'course') {
        fail(403, 'Lecturers can only publish announcements to their assigned courses.');
    }
    $courseId = null;
    $departmentId = null;
    $faculty = null;
    if ($audienceType === 'course') {
        $courseId = int_field($in, 'courseId', 'Course');
        if ($author['role'] === 'lecturer') {
        if (!q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$author['id'], $courseId])->fetch()) {
            fail(403, 'You can only post announcements to your assigned courses.');
        }
        } elseif (!q('SELECT 1 FROM courses WHERE id = ?', [$courseId])->fetch()) {
            fail(422, 'Choose a valid course.');
        }
    } elseif ($audienceType === 'department') {
        $departmentId = int_field($in, 'departmentId', 'Department');
        department_or_fail($departmentId);
    } elseif ($audienceType === 'faculty') {
        $faculty = str_field($in, 'faculty', 'Faculty', 2, 120);
        if (!q('SELECT 1 FROM departments WHERE faculty = ?', [$faculty])->fetch()) fail(422, 'Choose a valid faculty.');
    }
    q('INSERT INTO announcements (course_id, audience_type, audience_department_id, audience_faculty, title, content, author_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)',
      [$courseId, $audienceType, $departmentId, $faculty, $title, $content, $author['id']]);
    respond(['ok' => true], 201);
}

if ($method === 'POST' && $path === '/materials') {
    $lecturer = require_role('lecturer');
    $title = str_field($_POST, 'title', 'Title', 2, 160);
    $courseId = int_field($_POST, 'courseId', 'Course');
    if (!q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$lecturer['id'], $courseId])->fetch()) {
        fail(403, 'You can only upload materials to your assigned courses.');
    }
    $upload = receive_upload('file', ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx', 'txt']);
    try {
        q('INSERT INTO learning_materials (course_id, title, original_name, stored_name, mime_type, file_size, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)',
          [$courseId, $title, $upload['originalName'], $upload['storedName'], $upload['mimeType'], $upload['fileSize'], $lecturer['id']]);
    } catch (Throwable $e) {
        @unlink((string)cfg('upload_dir') . DIRECTORY_SEPARATOR . $upload['storedName']);
        throw $e;
    }
    $materialCourse = q('SELECT code FROM courses WHERE id = ?', [$courseId])->fetch();
    foreach (q('SELECT DISTINCT student_id FROM enrollments WHERE course_id = ?', [$courseId])->fetchAll() as $enrolledStudent) {
        q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
          [$enrolledStudent['student_id'], 'new_material', 'New learning material',
           ($materialCourse['code'] ?? 'Your course') . ': ' . $title . ' was added.']);
    }
    respond(['ok' => true], 201);
}

// The registrar creates lecturer records (account + department + assigned courses).
if ($method === 'POST' && $path === '/lecturers') {
    $reg = require_role('registrar');
    $in = body();
    $name = str_field($in, 'fullName', 'Full name', 2, 80);
    $email = email_field($in, 'personalEmail', 'email address');
    $phone = phone_field($in, 'phone', false);
    $title = str_field($in, 'title', 'Position / title', 2, 80);
    $dept = department_or_fail(int_field($in, 'departmentId', 'Department'));
    $courseIds = array_values(array_unique(array_map('intval', (array)($in['courseIds'] ?? []))));
    foreach ($courseIds as $cid) {
        if (!q('SELECT 1 FROM courses WHERE id = ? AND department_id = ?', [$cid, $dept['id']])->fetch()) {
            fail(422, 'Courses must belong to the lecturer\'s department.');
        }
    }
    $password = temp_password();
    [$userId, $publicId, $campusEmail] = create_account(
        'lecturer', 'SCU-LEC-', 3, $name, $email, $phone, $password, true, (int)$reg['id'],
        function (int $uid) use ($dept, $title, $courseIds) {
            q('INSERT INTO lecturers (user_id, department_id, title) VALUES (?, ?, ?)', [$uid, $dept['id'], $title]);
            foreach ($courseIds as $cid) q('INSERT INTO lecturer_courses (lecturer_id, course_id) VALUES (?, ?)', [$uid, $cid]);
        }
    );
    respond(['credentials' => ['role' => 'lecturer', 'id' => $publicId, 'email' => $campusEmail, 'password' => $password, 'name' => $name]], 201);
}

// Replace the courses a lecturer teaches.
if ($method === 'PUT' && preg_match('#^/lecturers/([^/]+)/courses$#', $path, $m)) {
    require_role('registrar');
    $lec = q('SELECT u.id, l.department_id FROM users u JOIN lecturers l ON l.user_id = u.id WHERE u.public_id = ?', [urldecode($m[1])])->fetch();
    if (!$lec) fail(404, 'Lecturer not found.');
    $courseIds = array_values(array_unique(array_map('intval', (array)(body()['courseIds'] ?? []))));
    foreach ($courseIds as $cid) {
        if (!q('SELECT 1 FROM courses WHERE id = ? AND department_id = ?', [$cid, $lec['department_id']])->fetch()) {
            fail(422, 'Courses must belong to the lecturer\'s department.');
        }
    }
    $pdo = db();
    $pdo->beginTransaction();
    q('DELETE FROM lecturer_courses WHERE lecturer_id = ?', [$lec['id']]);
    foreach ($courseIds as $cid) q('INSERT INTO lecturer_courses (lecturer_id, course_id) VALUES (?, ?)', [$lec['id'], $cid]);
    $pdo->commit();
    respond(['ok' => true]);
}

// Issue a new temporary password to a student or lecturer who forgot theirs.
if ($method === 'POST' && preg_match('#^/users/([^/]+)/reset-password$#', $path, $m)) {
    require_role('registrar');
    $u = q('SELECT * FROM users WHERE public_id = ?', [urldecode($m[1])])->fetch();
    if (!$u || $u['role'] === 'registrar') fail(404, 'Student or lecturer not found.');
    $password = temp_password();
    q('UPDATE users SET password_hash = ?, must_change_password = 1, failed_attempts = 0, locked_until = 0 WHERE id = ?',
      [password_hash($password, PASSWORD_BCRYPT), $u['id']]);
    respond(['credentials' => ['role' => $u['role'], 'id' => $u['public_id'], 'email' => $u['email'], 'password' => $password, 'name' => $u['full_name']]]);
}

if ($method === 'POST' && $path === '/departments') {
    require_role('registrar');
    $in = body();
    $code = strtoupper(str_field($in, 'code', 'Department code', 2, 8));
    if (!preg_match('/^[A-Z0-9]{2,8}$/', $code)) fail(422, 'Department code must be 2-8 letters or digits.');
    $name = str_field($in, 'name', 'Department name', 3, 120);
    $faculty = str_field($in, 'faculty', 'Faculty', 3, 120);
    if (q('SELECT 1 FROM departments WHERE code = ? OR name = ?', [$code, $name])->fetch()) fail(409, 'A department with that code or name already exists.');
    q('INSERT INTO departments (code, name, faculty) VALUES (?, ?, ?)', [$code, $name, $faculty]);
    respond(['ok' => true], 201);
}

if ($method === 'POST' && $path === '/programs') {
    require_role('registrar');
    $in = body();
    $dept = department_or_fail(int_field($in, 'departmentId', 'Department'));
    $name = str_field($in, 'name', 'Program name', 3, 120);
    $years = int_field($in, 'durationYears', 'Duration', 1, 8);
    if (q('SELECT 1 FROM programs WHERE department_id = ? AND name = ?', [$dept['id'], $name])->fetch()) fail(409, 'That program already exists in this department.');
    q('INSERT INTO programs (department_id, name, duration_years) VALUES (?, ?, ?)', [$dept['id'], $name, $years]);
    respond(['ok' => true], 201);
}

if ($method === 'POST' && $path === '/courses') {
    require_role('registrar');
    $in = body();
    $code = strtoupper(str_field($in, 'code', 'Course code', 4, 12));
    if (!preg_match('/^[A-Z]{2,6}-[0-9]{3}$/', $code)) fail(422, 'Course code must look like BA-101.');
    $dept = department_or_fail(int_field($in, 'departmentId', 'Department'));
    $title = str_field($in, 'title', 'Course title', 3, 160);
    $credits = int_field($in, 'credits', 'Credits', 1, 12);
    $year = int_field($in, 'yearLevel', 'Year', 1, 6);
    $sem = int_field($in, 'semester', 'Semester', 1, 2);
    $desc = trim((string)($in['description'] ?? ''));
    if (mb_strlen($desc) > 600) fail(422, 'Description must be at most 600 characters.');
    if (q('SELECT 1 FROM courses WHERE code = ?', [$code])->fetch()) fail(409, 'A course with that code already exists.');
    q('INSERT INTO courses (code, title, department_id, credits, year_level, semester, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [$code, $title, $dept['id'], $credits, $year, $sem, $desc !== '' ? $desc : null]);
    respond(['ok' => true], 201);
}

// Students enrolled in a course: the lecturer who teaches it, or the registrar.
if ($method === 'GET' && preg_match('#^/courses/(\d+)/roster$#', $path, $m)) {
    $user = require_role('lecturer', 'registrar');
    $cid = (int)$m[1];
    if ($user['role'] === 'lecturer' && !q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$user['id'], $cid])->fetch()) {
        fail(403, 'You do not teach this course.');
    }
    $rows = q('SELECT u.public_id, u.full_name, u.email, p.name AS pname, s.year_level
               FROM enrollments e JOIN users u ON u.id = e.student_id JOIN students s ON s.user_id = u.id JOIN programs p ON p.id = s.program_id
               WHERE e.course_id = ? ORDER BY u.full_name', [$cid])->fetchAll();
    respond(['students' => array_map(fn($r) => ['id' => $r['public_id'], 'name' => $r['full_name'], 'email' => $r['email'],
                                                'program' => $r['pname'], 'yearLevel' => (int)$r['year_level']], $rows)]);
}

if ($method === 'POST' && $path === '/lecture-pulse/sessions') {
    $lecturer = require_role('lecturer');
    $in = body();
    $courseId = int_field($in, 'courseId', 'Course');
    if (!q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$lecturer['id'], $courseId])->fetch()) {
        fail(403, 'You do not teach this course.');
    }

    $existing = q("SELECT id, join_code, qr_token, qr_expires_at FROM lecture_pulse_sessions
                   WHERE lecturer_id = ? AND course_id = ? AND status = 'active'
                   ORDER BY id DESC LIMIT 1", [$lecturer['id'], $courseId])->fetch();
    if ($existing) {
        $token = $existing['qr_token']; $expires = $existing['qr_expires_at'];
        if (!$token || !$expires || strtotime((string)$expires) <= time()) {
            $qr = rotate_qr_token((int)$existing['id']);
            $token = $qr['token']; $expires = $qr['expiresAt'];
        }
        respond(['sessionId' => (int)$existing['id'], 'code' => $existing['join_code'], 'alreadyActive' => true] + qr_json($token, $expires));
    }

    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for ($attempt = 0; $attempt < 5; $attempt++) {
        $code = '';
        for ($i = 0; $i < 6; $i++) $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        if (q('SELECT 1 FROM lecture_pulse_sessions WHERE join_code = ?', [$code])->fetch()) continue;
        $qrToken = new_qr_token();
        $qrExpires = date('Y-m-d H:i:s', time() + max(60, (int)cfg('qr_ttl')));
        q("INSERT INTO lecture_pulse_sessions (course_id, lecturer_id, join_code, qr_token, qr_expires_at, status)
           VALUES (?, ?, ?, ?, ?, 'active')", [$courseId, $lecturer['id'], $code, $qrToken, $qrExpires]);
        $newSessionId = (int)db()->lastInsertId();
        $courseRow = q('SELECT code FROM courses WHERE id = ?', [$courseId])->fetch();
        foreach (q('SELECT DISTINCT student_id FROM enrollments WHERE course_id = ?', [$courseId])->fetchAll() as $enrolledStudent) {
            q('INSERT INTO notifications (user_id, kind, title, message) VALUES (?, ?, ?, ?)',
              [$enrolledStudent['student_id'], 'lecture_pulse', 'Class check-in is open',
               ($courseRow['code'] ?? 'Your course') . ' has started a Lecture Pulse session. Open Lecture Pulse to check in.']);
        }
        respond(['sessionId' => $newSessionId, 'code' => $code, 'alreadyActive' => false] + qr_json($qrToken, $qrExpires), 201);
    }
    fail(503, 'Could not create a unique session code. Please try again.');
}

if ($method === 'POST' && preg_match('#^/lecture-pulse/sessions/(\d+)/close$#', $path, $m)) {
    $lecturer = require_role('lecturer');
    $sessionId = (int)$m[1];
    $session = q('SELECT lecturer_id, status FROM lecture_pulse_sessions WHERE id = ?', [$sessionId])->fetch();
    if (!$session) fail(404, 'Lecture Pulse session not found.');
    if ((int)$session['lecturer_id'] !== (int)$lecturer['id']) fail(403, 'You did not start this session.');
    if ($session['status'] !== 'active') fail(409, 'This session is already closed.');
    q("UPDATE lecture_pulse_sessions SET status = 'closed', closed_at = CURRENT_TIMESTAMP WHERE id = ?", [$sessionId]);
    respond(['ok' => true]);
}

if ($method === 'GET' && preg_match('#^/lecture-pulse/sessions/(\d+)$#', $path, $m)) {
    $lecturer = require_role('lecturer');
    $session = q('SELECT s.id, s.course_id, s.lecturer_id, s.join_code, s.status, s.created_at, s.qr_token, s.qr_expires_at,
                         c.code AS course_code, c.title AS course_title
                  FROM lecture_pulse_sessions s JOIN courses c ON c.id = s.course_id
                  WHERE s.id = ?', [(int)$m[1]])->fetch();
    if (!$session) fail(404, 'Lecture Pulse session not found.');
    if ((int)$session['lecturer_id'] !== (int)$lecturer['id']) fail(403, 'You did not start this session.');
    $attendance = q('SELECT u.public_id, u.full_name, a.checked_in_at
                     FROM lecture_pulse_attendance a JOIN users u ON u.id = a.student_id
                     WHERE a.session_id = ? ORDER BY a.checked_in_at, u.full_name', [$session['id']])->fetchAll();
    $counts = ['unsure' => 0, 'getting_it' => 0, 'confident' => 0];
    foreach (q('SELECT confidence, COUNT(*) AS total FROM lecture_pulse_responses
                WHERE session_id = ? GROUP BY confidence', [$session['id']])->fetchAll() as $row) {
        $counts[$row['confidence']] = (int)$row['total'];
    }
    $expected = (int)q('SELECT COUNT(DISTINCT student_id) FROM enrollments WHERE course_id = ?', [$session['course_id']])->fetchColumn();
    respond([
        'sessionId' => (int)$session['id'], 'courseId' => (int)$session['course_id'],
        'courseCode' => $session['course_code'], 'courseTitle' => $session['course_title'],
        'code' => $session['join_code'], 'status' => $session['status'],
        'expectedStudents' => $expected,
        'attendance' => array_map(fn($r) => ['id' => $r['public_id'], 'name' => $r['full_name'], 'checkedInAt' => $r['checked_in_at']], $attendance),
        'confidence' => $counts,
    ] + ($session['status'] === 'active' ? qr_json($session['qr_token'] ?? null, $session['qr_expires_at'] ?? null)
                                         : qr_json(null, null)));
}

if ($method === 'POST' && $path === '/lecture-pulse/join') {
    $student = require_role('student');
    $in = body();
    $scanned = strtolower(trim((string)($in['token'] ?? '')));
    if ($scanned !== '') {
        // QR check-in: the token is session-specific and expires.
        if (!preg_match('/^(?:sc1:)?([a-f0-9]{32})$/', $scanned, $tm)) fail(422, 'That is not a Smart Campus attendance QR code.');
        $session = q("SELECT s.id, s.course_id, s.join_code, s.qr_expires_at, c.code AS course_code, c.title AS course_title
                      FROM lecture_pulse_sessions s JOIN courses c ON c.id = s.course_id
                      WHERE s.qr_token = ? AND s.status = 'active'", [$tm[1]])->fetch();
        if (!$session) fail(404, 'This QR code is not active. Ask your lecturer to show a new one.');
        if (!$session['qr_expires_at'] || strtotime((string)$session['qr_expires_at']) <= time()) {
            fail(410, 'This QR code has expired. Ask your lecturer to refresh it.');
        }
    } else {
        // Alternative check-in without a camera: the 6-character class code.
        $code = strtoupper(trim((string)($in['code'] ?? '')));
        if (!preg_match('/^[A-Z0-9]{6}$/', $code)) fail(422, 'Scan the class QR code or enter the 6-character class code.');
        $session = q("SELECT s.id, s.course_id, s.join_code, c.code AS course_code, c.title AS course_title
                      FROM lecture_pulse_sessions s JOIN courses c ON c.id = s.course_id
                      WHERE s.join_code = ? AND s.status = 'active'", [$code])->fetch();
        if (!$session) fail(404, 'No active class was found for that code.');
    }
    if (!q('SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?', [$student['id'], $session['course_id']])->fetch()) {
        fail(403, 'You are not enrolled in this course.');
    }
    $alreadyCheckedIn = (bool)q('SELECT 1 FROM lecture_pulse_attendance WHERE session_id = ? AND student_id = ?',
                                [$session['id'], $student['id']])->fetch();
    if (!$alreadyCheckedIn) {
        try {
            q('INSERT INTO lecture_pulse_attendance (session_id, student_id) VALUES (?, ?)', [$session['id'], $student['id']]);
        } catch (PDOException $e) {
            if (!is_duplicate($e)) throw $e;
            $alreadyCheckedIn = true; // a second tap at the same moment still counts only once
        }
    }
    $alreadyResponded = (bool)q('SELECT 1 FROM lecture_pulse_responses WHERE session_id = ? AND student_id = ?', [$session['id'], $student['id']])->fetch();
    respond([
        'sessionId' => (int)$session['id'], 'courseCode' => $session['course_code'],
        'courseTitle' => $session['course_title'], 'code' => $session['join_code'],
        'alreadyCheckedIn' => $alreadyCheckedIn, 'alreadyResponded' => $alreadyResponded,
    ]);
}

if ($method === 'POST' && preg_match('#^/lecture-pulse/sessions/(\d+)/response$#', $path, $m)) {
    $student = require_role('student');
    $sessionId = (int)$m[1];
    $in = body();
    $confidence = $in['confidence'] ?? '';
    if (!in_array($confidence, ['unsure', 'getting_it', 'confident'], true)) fail(422, 'Choose one of the confidence options.');
    $session = q("SELECT course_id FROM lecture_pulse_sessions WHERE id = ? AND status = 'active'", [$sessionId])->fetch();
    if (!$session) fail(404, 'This Lecture Pulse session is no longer active.');
    if (!q('SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?', [$student['id'], $session['course_id']])->fetch()) {
        fail(403, 'You are not enrolled in this course.');
    }
    if (!q('SELECT 1 FROM lecture_pulse_attendance WHERE session_id = ? AND student_id = ?', [$sessionId, $student['id']])->fetch()) {
        fail(403, 'Check in to the class before submitting your response.');
    }
    if (q('SELECT 1 FROM lecture_pulse_responses WHERE session_id = ? AND student_id = ?', [$sessionId, $student['id']])->fetch()) {
        fail(409, 'You have already submitted your confidence response.');
    }
    q('INSERT INTO lecture_pulse_responses (session_id, student_id, confidence) VALUES (?, ?, ?)',
      [$sessionId, $student['id'], $confidence]);
    respond(['ok' => true], 201);
}

if ($method === 'GET' && preg_match('#^/files/lost-found/(\d+)$#', $path, $m)) {
    $user = require_user();
    $report = q('SELECT id, created_by, photo_name, photo_stored, photo_mime
                 FROM lost_found_reports WHERE id = ?', [(int)$m[1]])->fetch();
    if (!$report || !$report['photo_stored']) fail(404, 'Item photo not found.');
    $allowed = $user['role'] === 'registrar' || (int)$report['created_by'] === (int)$user['id'];
    if (!$allowed) {
        $allowed = (bool)q("SELECT 1 FROM lost_found_matches m
                            JOIN lost_found_reports l ON l.id = m.lost_report_id
                            JOIN lost_found_reports f ON f.id = m.found_report_id
                            WHERE m.status IN ('verified','returned')
                              AND (l.id = ? OR f.id = ?)
                              AND (l.created_by = ? OR f.created_by = ?)",
                           [$report['id'], $report['id'], $user['id'], $user['id']])->fetch();
    }
    if (!$allowed) fail(403, 'The item photo is only available to its reporter, authorized staff, or parties to a verified match.');
    $stored = basename((string)$report['photo_stored']);
    $directory = realpath((string)cfg('upload_dir'));
    $pathOnDisk = $directory === false ? false : realpath($directory . DIRECTORY_SEPARATOR . $stored);
    if ($pathOnDisk === false || dirname($pathOnDisk) !== $directory || !is_file($pathOnDisk)) {
        fail(404, 'Item photo is no longer available.');
    }
    $safeName = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string)$report['photo_name']) ?: 'item-photo';
    header('Content-Type: ' . $report['photo_mime']);
    header('Content-Length: ' . filesize($pathOnDisk));
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', $safeName) . '"');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    readfile($pathOnDisk);
    exit;
}

if ($method === 'GET' && preg_match('#^/files/(materials|timetables)/(\d+)$#', $path, $m)) {
    $user = require_user();
    $kind = $m[1];
    $id = (int)$m[2];
    if ($kind === 'materials') {
        $file = q('SELECT id, course_id, original_name, stored_name, mime_type FROM learning_materials WHERE id = ?', [$id])->fetch();
        if (!$file) fail(404, 'File not found.');
        $allowed = $user['role'] === 'registrar'
            || ($user['role'] === 'lecturer' && q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$user['id'], $file['course_id']])->fetch())
            || ($user['role'] === 'student' && q('SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?', [$user['id'], $file['course_id']])->fetch());
    } else {
        $file = q('SELECT id, department_id, original_name, stored_name, mime_type FROM timetables WHERE id = ?', [$id])->fetch();
        if (!$file) fail(404, 'File not found.');
        $allowed = $user['role'] === 'registrar'
            || ($file['department_id'] === null)
            || ($user['role'] === 'student' && q('SELECT 1 FROM students WHERE user_id = ? AND department_id = ?', [$user['id'], $file['department_id']])->fetch())
            || ($user['role'] === 'lecturer' && q('SELECT 1 FROM lecturers WHERE user_id = ? AND department_id = ?', [$user['id'], $file['department_id']])->fetch());
    }
    if (!$allowed) fail(403, 'You do not have permission to access this file.');
    $stored = basename((string)$file['stored_name']);
    $directory = realpath((string)cfg('upload_dir'));
    $pathOnDisk = $directory === false ? false : realpath($directory . DIRECTORY_SEPARATOR . $stored);
    if ($pathOnDisk === false || dirname($pathOnDisk) !== $directory || !is_file($pathOnDisk)) {
        fail(404, 'File is no longer available.');
    }
    if ($kind === 'materials' && $user['role'] === 'student') record_material_view((int)$file['id'], (int)$user['id']);
    $safeName = preg_replace('/[^A-Za-z0-9._ -]/', '_', (string)$file['original_name']) ?: 'download';
    header('Content-Type: ' . $file['mime_type']);
    header('Content-Length: ' . filesize($pathOnDisk));
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', $safeName) . '"; filename*=UTF-8\'\'' . rawurlencode((string)$file['original_name']));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    readfile($pathOnDisk);
    exit;
}

// ------------------------------------------------ QR refresh, attendance, reports

// Lecturer issues a fresh QR code for a running session.
if ($method === 'POST' && preg_match('#^/lecture-pulse/sessions/(\d+)/qr$#', $path, $m)) {
    $lecturer = require_role('lecturer');
    $session = q('SELECT lecturer_id, status FROM lecture_pulse_sessions WHERE id = ?', [(int)$m[1]])->fetch();
    if (!$session) fail(404, 'Lecture Pulse session not found.');
    if ((int)$session['lecturer_id'] !== (int)$lecturer['id']) fail(403, 'You did not start this session.');
    if ($session['status'] !== 'active') fail(409, 'This session is closed.');
    $qr = rotate_qr_token((int)$m[1]);
    respond(qr_json($qr['token'], $qr['expiresAt']));
}

// Attendance report for a course (assigned lecturer or registrar).
if ($method === 'GET' && $path === '/attendance/report') {
    $user = require_role('lecturer', 'registrar');
    $raw = $_GET['courseId'] ?? '';
    if (!is_string($raw) || !ctype_digit($raw) || (int)$raw < 1) fail(422, 'Choose a course.');
    $courseId = (int)$raw;
    if ($user['role'] === 'lecturer'
        && !q('SELECT 1 FROM lecturer_courses WHERE lecturer_id = ? AND course_id = ?', [$user['id'], $courseId])->fetch()) {
        fail(403, 'You do not teach this course.');
    }
    respond(attendance_report_for_course($courseId));
}

// A student's own attendance.
if ($method === 'GET' && $path === '/attendance/me') {
    $student = require_role('student');
    respond(['courses' => attendance_summary_for_student((int)$student['id'])]);
}

// ------------------------------------------------------ study recommendations

if ($method === 'GET' && $path === '/recommendations') {
    $student = require_role('student');
    respond(recommendations_for_student((int)$student['id']));
}

// ------------------------------------------------------ AI Academic Assistant

if ($method === 'GET' && $path === '/assistant/status') {
    require_role('student');
    $keyConfigured = trim((string)cfg('anthropic_api_key')) !== '';
    $curlAvailable = function_exists('curl_init');
    $reason = !$keyConfigured
        ? 'The server administrator must set ANTHROPIC_API_KEY in Apache and restart Apache.'
        : (!$curlAvailable ? 'Enable the PHP cURL extension in XAMPP, then restart Apache.' : null);
    respond([
        'available' => $keyConfigured && $curlAvailable,
        'reason' => $reason,
        'model' => (string)cfg('anthropic_model'),
    ]);
}

if ($method === 'GET' && $path === '/assistant/history') {
    $student = require_role('student');
    $courseId = optional_course_for_student($student, $_GET['courseId'] ?? null);
    [$scope, $scopeParams] = ai_scope_sql($courseId);
    $rows = q("SELECT id, role, content, created_at FROM ai_messages WHERE user_id = ? AND $scope ORDER BY id DESC LIMIT 40",
              array_merge([$student['id']], $scopeParams))->fetchAll();
    respond(['messages' => ai_messages_json(array_reverse($rows))]);
}

if ($method === 'POST' && $path === '/assistant/clear') {
    $student = require_role('student');
    $in = body();
    $courseId = optional_course_for_student($student, $in['courseId'] ?? null);
    [$scope, $scopeParams] = ai_scope_sql($courseId);
    q("DELETE FROM ai_messages WHERE user_id = ? AND $scope", array_merge([$student['id']], $scopeParams));
    respond(['ok' => true]);
}

if ($method === 'POST' && $path === '/assistant/chat') {
    $student = require_role('student');
    $in = body();
    $message = trim((string)($in['message'] ?? ''));
    if ($message === '') fail(422, 'Type a question first.');
    if (mb_strlen($message) > 2000) fail(422, 'Please keep your question under 2000 characters.');
    $courseId = optional_course_for_student($student, $in['courseId'] ?? null);
    if ((string)cfg('anthropic_api_key') === '') {
        fail(503, 'The AI Academic Assistant is not configured on this server (no ANTHROPIC_API_KEY is set), so no answer was generated.');
    }
    $limit = max(1, (int)cfg('ai_hourly_limit'));
    $recent = (int)q("SELECT COUNT(*) FROM ai_messages WHERE user_id = ? AND role = 'user' AND created_at >= ?",
                     [$student['id'], date('Y-m-d H:i:s', time() - 3600)])->fetchColumn();
    if ($recent >= $limit) fail(429, 'You have reached the hourly limit for AI questions. Please try again later.');

    [$scope, $scopeParams] = ai_scope_sql($courseId);
    $history = array_reverse(q("SELECT role, content FROM ai_messages WHERE user_id = ? AND $scope ORDER BY id DESC LIMIT 10",
                               array_merge([$student['id']], $scopeParams))->fetchAll());
    while ($history && $history[0]['role'] !== 'user') array_shift($history);
    $messages = [];
    foreach ($history as $h) $messages[] = ['role' => $h['role'], 'content' => $h['content']];
    $messages[] = ['role' => 'user', 'content' => $message];

    $system = "You are the Smart Campus AI Academic Assistant, helping one university student with their studies.\n"
        . "You may explain topics, give examples, summarise notes the student pastes, write revision questions and practice quizzes, "
        . "explain why an answer is wrong, and suggest study strategies.\n"
        . "Rules:\n"
        . "- For course-specific questions, rely first on the approved course information and lecturer materials below. If they do not cover the question, say so, then answer from general knowledge and make clear that it is general knowledge.\n"
        . "- Never reveal or guess other students' personal information, lecturer or administrative records, marks, or examination answers. If asked, decline briefly.\n"
        . "- Do not do graded assignments for the student; guide them to understand instead.\n"
        . "- Do not invent sources, page numbers or quotations.\n"
        . "- Keep answers clear and reasonably short.\n\n"
        . ai_context_for((int)$student['id'], $courseId);

    $reply = call_anthropic($system, $messages);

    $pdo = db();
    $pdo->beginTransaction();
    try {
        q('INSERT INTO ai_messages (user_id, course_id, role, content) VALUES (?, ?, ?, ?)', [$student['id'], $courseId, 'user', $message]);
        q('INSERT INTO ai_messages (user_id, course_id, role, content) VALUES (?, ?, ?, ?)', [$student['id'], $courseId, 'assistant', $reply]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['reply' => $reply]);
}

// ------------------------------------------------------ Campus Intelligence

if ($method === 'GET' && $path === '/analytics/campus') {
    require_role('registrar');
    [$departmentId, $courseId, $semester] = analytics_filters();
    respond(campus_analytics($departmentId, $courseId, $semester));
}

// CSV export (downloaded through the same authenticated file route style as other files).
if ($method === 'GET' && $path === '/files/reports/campus-courses') {
    require_role('registrar');
    [$departmentId, $courseId, $semester] = analytics_filters();
    $data = campus_analytics($departmentId, $courseId, $semester);
    $esc = function ($v): string {
        $s = (string)($v ?? '');
        if ($s !== '' && in_array($s[0], ['=', '+', '-', '@'], true)) $s = "'" . $s; // spreadsheet formula guard
        return '"' . str_replace('"', '""', $s) . '"';
    };
    $out = "Course code,Title,Department,Semester,Enrolled,Closed sessions,Attendance %,Average grade %,Graded submissions,Open warnings,Materials,Material views\r\n";
    foreach ($data['courses'] as $c) {
        $out .= implode(',', array_map($esc, [$c['code'], $c['title'], $c['department'], $c['semester'], $c['enrolled'], $c['sessions'],
            $c['attendancePercent'], $c['averageGradePercent'], $c['gradedCount'], $c['openWarnings'], $c['materials'], $c['materialViews']])) . "\r\n";
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="campus-course-report.csv"');
    header('Content-Length: ' . strlen($out));
    header('X-Content-Type-Options: nosniff');
    echo $out;
    exit;
}

fail(404, 'Unknown API route.');
