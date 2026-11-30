<?php
declare(strict_types=1);

// Shared helpers for the Smart Campus API: database, JSON, auth tokens,
// validation, and data builders.

class ApiError extends Exception {
    public int $status;
    public function __construct(int $status, string $message) {
        parent::__construct($message);
        $this->status = $status;
    }
}

function cfg(string $key) {
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/config.php';
    }
    return $config[$key];
}

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = (string)cfg('db_dsn');
        $pdo = new PDO($dsn, (string)cfg('db_user'), (string)cfg('db_pass'), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        if (str_starts_with($dsn, 'sqlite')) {
            $pdo->exec('PRAGMA foreign_keys = ON');
        }
    }
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

function fail(int $status, string $message): never {
    throw new ApiError($status, $message);
}

function respond($data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') return [];
    $data = json_decode($raw, true);
    if (!is_array($data)) fail(400, 'Request body must be valid JSON.');
    return $data;
}

function receive_upload(string $field, array $extensions): array {
    $file = $_FILES[$field] ?? null;
    if (!$file || !is_array($file)) fail(422, 'Choose a file to upload.');
    if ((int)$file['error'] !== UPLOAD_ERR_OK) {
        if ((int)$file['error'] === UPLOAD_ERR_INI_SIZE || (int)$file['error'] === UPLOAD_ERR_FORM_SIZE) {
            fail(413, 'The file is too large. Maximum file size is 10 MB.');
        }
        fail(422, 'The file could not be uploaded. Please try again.');
    }
    if ((int)$file['size'] < 1 || (int)$file['size'] > 10 * 1024 * 1024) {
        fail(413, 'The file must be smaller than 10 MB.');
    }
    $name = str_replace('\\', '/', (string)$file['name']);
    $name = basename($name);
    $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    if (!in_array($extension, $extensions, true)) {
        fail(422, 'Unsupported file type. Allowed types: ' . implode(', ', $extensions) . '.');
    }
    $tmp = (string)$file['tmp_name'];
    if (!is_uploaded_file($tmp)) fail(422, 'The uploaded file is invalid.');
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmp) ?: 'application/octet-stream';
    $allowedMime = [
        'pdf' => ['application/pdf'],
        'csv' => ['text/plain', 'text/csv', 'application/csv', 'application/vnd.ms-excel'],
        'txt' => ['text/plain'],
        'ppt' => ['application/vnd.ms-powerpoint', 'application/x-ole-storage', 'application/octet-stream'],
        'pptx' => ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'application/octet-stream'],
        'doc' => ['application/msword', 'application/x-ole-storage', 'application/octet-stream'],
        'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'],
        'xls' => ['application/vnd.ms-excel', 'application/x-ole-storage', 'application/octet-stream'],
        'xlsx' => ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip', 'application/octet-stream'],
        'jpg' => ['image/jpeg'],
        'jpeg' => ['image/jpeg'],
        'png' => ['image/png'],
        'webp' => ['image/webp'],
    ];
    if (!in_array($mime, $allowedMime[$extension] ?? [], true)) {
        fail(422, 'The file contents do not match its file type.');
    }
    $original = preg_replace('/[\x00-\x1F\x7F]/u', '', $name) ?: 'upload.' . $extension;
    $original = mb_substr($original, 0, 255);
    $directory = (string)cfg('upload_dir');
    if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
        throw new RuntimeException('Could not create the upload directory.');
    }
    $stored = bin2hex(random_bytes(24)) . '.' . $extension;
    if (!move_uploaded_file($tmp, $directory . DIRECTORY_SEPARATOR . $stored)) {
        throw new RuntimeException('Could not save uploaded file.');
    }
    return ['originalName' => $original, 'storedName' => $stored, 'mimeType' => $mime, 'fileSize' => (int)$file['size']];
}

// ------------------------------------------------------------------ tokens

function secret_key(): string {
    $env = getenv('SC_SECRET');
    if ($env !== false && $env !== '') return $env;
    $file = __DIR__ . '/storage/secret.key';
    if (!is_file($file)) {
        if (!is_dir(dirname($file))) mkdir(dirname($file), 0775, true);
        file_put_contents($file, bin2hex(random_bytes(32)), LOCK_EX);
        @chmod($file, 0600);
    }
    return trim((string)file_get_contents($file));
}

function b64url(string $s): string {
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function b64url_decode(string $s): string {
    return (string)base64_decode(strtr($s, '-_', '+/'));
}

function make_token(int $userId, string $role): string {
    $payload = b64url(json_encode(['uid' => $userId, 'role' => $role, 'exp' => time() + (int)cfg('token_ttl')]));
    return $payload . '.' . b64url(hash_hmac('sha256', $payload, secret_key(), true));
}

function read_token(): ?string {
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($h === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strcasecmp($k, 'Authorization') === 0) { $h = $v; break; }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', $h, $m)) return trim($m[1]);
    $x = $_SERVER['HTTP_X_AUTH_TOKEN'] ?? '';
    return $x !== '' ? $x : null;
}

/** The signed-in user row (users table), or a 401. */
function require_user(): array {
    $token = read_token();
    if (!$token || substr_count($token, '.') !== 1) fail(401, 'Please sign in.');
    [$payload, $sig] = explode('.', $token);
    $expected = b64url(hash_hmac('sha256', $payload, secret_key(), true));
    if (!hash_equals($expected, $sig)) fail(401, 'Your session is invalid. Please sign in again.');
    $data = json_decode(b64url_decode($payload), true);
    if (!is_array($data) || ($data['exp'] ?? 0) < time()) fail(401, 'Your session has expired. Please sign in again.');
    $user = q('SELECT * FROM users WHERE id = ?', [(int)$data['uid']])->fetch();
    if (!$user || $user['status'] !== 'active') fail(401, 'This account is not active.');
    return $user;
}

function require_role(string ...$roles): array {
    $user = require_user();
    if (!in_array($user['role'], $roles, true)) fail(403, 'You do not have permission to do that.');
    return $user;
}

// -------------------------------------------------------------- validation

function str_field(array $in, string $key, string $label, int $min, int $max): string {
    $v = $in[$key] ?? '';
    if (!is_string($v)) fail(422, "$label is required.");
    $v = trim(preg_replace('/\s+/u', ' ', $v));
    $len = mb_strlen($v);
    if ($len < $min) fail(422, $min <= 1 ? "$label is required." : "$label must be at least $min characters.");
    if ($len > $max) fail(422, "$label must be at most $max characters.");
    return $v;
}

function email_field(array $in, string $key, string $label): string {
    $v = strtolower(trim((string)($in[$key] ?? '')));
    if ($v === '' || strlen($v) > 160 || !filter_var($v, FILTER_VALIDATE_EMAIL)) fail(422, "Enter a valid $label.");
    return $v;
}

function phone_field(array $in, string $key, bool $required): ?string {
    $v = trim((string)($in[$key] ?? ''));
    if ($v === '') {
        if ($required) fail(422, 'Phone number is required.');
        return null;
    }
    if (!preg_match('/^\+?[0-9 ()\-]{6,30}$/', $v)) fail(422, 'Enter a valid phone number.');
    return $v;
}

function int_field(array $in, string $key, string $label, int $min = 1, int $max = PHP_INT_MAX): int {
    $v = $in[$key] ?? null;
    if (!is_int($v) && !(is_string($v) && ctype_digit($v))) fail(422, "$label is required.");
    $v = (int)$v;
    if ($v < $min || $v > $max) fail(422, "$label is out of range.");
    return $v;
}

function password_problem(string $p): ?string {
    if (strlen($p) < 8 || strlen($p) > 72) return 'Password must be 8 to 72 characters long.';
    if (!preg_match('/[A-Z]/', $p) || !preg_match('/[a-z]/', $p) || !preg_match('/[0-9]/', $p) || !preg_match('/[^A-Za-z0-9]/', $p)) {
        return 'Password needs an uppercase letter, a lowercase letter, a number and a symbol.';
    }
    return null;
}

function temp_password(): string {
    $sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%'];
    $all = implode('', $sets);
    $chars = [];
    foreach ($sets as $s) $chars[] = $s[random_int(0, strlen($s) - 1)];
    while (count($chars) < 12) $chars[] = $all[random_int(0, strlen($all) - 1)];
    for ($i = count($chars) - 1; $i > 0; $i--) {
        $j = random_int(0, $i);
        [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
    }
    return implode('', $chars);
}

function slugify(string $name, string $fallback): string {
    $s = strtolower(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name) ?: $name);
    $s = trim(preg_replace('/[^a-z0-9]+/', '.', $s), '.');
    return $s !== '' ? $s : $fallback;
}

function is_duplicate(PDOException $e): bool {
    return $e->getCode() === '23000' || str_contains($e->getMessage(), 'UNIQUE constraint');
}

// ------------------------------------------------------------ academic year

function academic_year(): string {
    $y = (int)date('Y');
    return ((int)date('n') >= 8) ? "$y-" . ($y + 1) : ($y - 1) . "-$y";
}

function current_semester(): int {
    $m = (int)date('n');
    return ($m >= 8 || $m === 1) ? 1 : 2;
}

// ------------------------------------------------------------ data builders

function meta(bool $withLecturers): array {
    $departments = q('SELECT id, code, name, faculty, description FROM departments ORDER BY name')->fetchAll();
    foreach ($departments as &$d) { $d['id'] = (int)$d['id']; }
    $programs = q('SELECT id, department_id, name, duration_years FROM programs ORDER BY name')->fetchAll();
    foreach ($programs as &$p) {
        $p = ['id' => (int)$p['id'], 'departmentId' => (int)$p['department_id'], 'name' => $p['name'], 'durationYears' => (int)$p['duration_years']];
    }
    $rows = q('SELECT c.id, c.code, c.title, c.department_id, c.credits, c.year_level, c.semester, c.description
               FROM courses c ORDER BY c.code')->fetchAll();
    $lecturersByCourse = [];
    if ($withLecturers) {
        foreach (q('SELECT lc.course_id, u.full_name FROM lecturer_courses lc JOIN users u ON u.id = lc.lecturer_id ORDER BY u.full_name')->fetchAll() as $r) {
            $lecturersByCourse[(int)$r['course_id']][] = $r['full_name'];
        }
    }
    $courses = [];
    foreach ($rows as $c) {
        $courses[] = [
            'id' => (int)$c['id'], 'code' => $c['code'], 'title' => $c['title'],
            'departmentId' => (int)$c['department_id'], 'credits' => (int)$c['credits'],
            'yearLevel' => (int)$c['year_level'], 'semester' => (int)$c['semester'],
            'description' => (string)$c['description'],
            'lecturers' => $lecturersByCourse[(int)$c['id']] ?? [],
        ];
    }
    return ['departments' => $departments, 'programs' => $programs, 'courses' => $courses,
            'academicYear' => academic_year(), 'semester' => current_semester()];
}

function profile(array $u): array {
    $out = [
        'id' => $u['public_id'], 'dbId' => (int)$u['id'], 'role' => $u['role'], 'name' => $u['full_name'],
        'email' => $u['email'], 'contactEmail' => $u['personal_email'], 'phone' => (string)$u['phone'],
        'mustChangePassword' => (bool)$u['must_change_password'],
    ];
    if ($u['role'] === 'student') {
        $s = q('SELECT s.year_level, s.intake_year, s.status, d.id AS did, d.code, d.name AS dname, d.faculty, p.name AS pname
                FROM students s JOIN departments d ON d.id = s.department_id JOIN programs p ON p.id = s.program_id
                WHERE s.user_id = ?', [$u['id']])->fetch();
        if ($s) {
            $out += ['departmentId' => (int)$s['did'], 'departmentCode' => $s['code'], 'department' => $s['dname'], 'faculty' => $s['faculty'],
                     'program' => $s['pname'], 'yearLevel' => (int)$s['year_level'], 'intakeYear' => (int)$s['intake_year'], 'studentStatus' => $s['status']];
        }
    } elseif ($u['role'] === 'lecturer') {
        $l = q('SELECT l.title, l.office, d.id AS did, d.code, d.name AS dname, d.faculty
                FROM lecturers l JOIN departments d ON d.id = l.department_id WHERE l.user_id = ?', [$u['id']])->fetch();
        if ($l) {
            $out += ['departmentId' => (int)$l['did'], 'departmentCode' => $l['code'], 'department' => $l['dname'], 'faculty' => $l['faculty'],
                     'title' => $l['title'], 'office' => (string)$l['office']];
        }
    } else {
        $out += ['title' => 'Academic Registrar', 'department' => 'Office of the Academic Registrar'];
    }
    return $out;
}

function next_public_id(string $prefix, int $pad, int $attempt): string {
    $n = (int)q('SELECT COUNT(*) FROM users WHERE public_id LIKE ?', [$prefix . '%'])->fetchColumn();
    return $prefix . str_pad((string)($n + 1 + $attempt), $pad, '0', STR_PAD_LEFT);
}
