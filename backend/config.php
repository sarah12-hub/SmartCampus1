<?php


function env_or(string $name, string $default): string {
    $v = getenv($name);
    return $v === false ? $default : $v;
}

return [
    'db_dsn'   => env_or('SC_DB_DSN', '4801747_smartcampus'),
    'db_user'  => env_or('SC_DB_USER', '4801747_smartcampus'),
    'db_pass'  => env_or('SC_DB_PASS', 'Ikaze@123DB'),
    'upload_dir' => env_or('SC_UPLOAD_DIR', __DIR__ . '/storage/uploads'),

    // Sign-in sessions last this many seconds (12 hours).
    'token_ttl' => 43200,

    // Domain used for generated campus e-mail addresses.
    'email_domain' => 'smartcampus.ac',

    // Failed sign-ins before an account is locked, and for how long (seconds).
    'max_failed_attempts' => 5,
    'lock_seconds'        => 900,

    // Lecture Pulse QR codes stop working this many seconds after they are issued
    // (the lecturer can refresh them while the class is running).
    'qr_ttl' => (int)env_or('SC_QR_TTL', '600'),

    // AI Academic Assistant. The key is read from the environment only; it is
    // never stored in the app or the database. Without a key the assistant
    // reports that it is unavailable instead of inventing answers.
    'anthropic_api_key' => env_or('ANTHROPIC_API_KEY', ''),
    'anthropic_model'   => env_or('SC_AI_MODEL', 'claude-sonnet-5-5'),
    'anthropic_url'     => env_or('SC_AI_URL', 'https://api.anthropic.com/v1/messages'),
    'ai_hourly_limit'   => (int)env_or('SC_AI_HOURLY_LIMIT', '30'),
];
