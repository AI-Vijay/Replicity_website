<?php
/* Replicity website server: careers applications, dashboard sign-in and publishing.
   Needs PHP 8.0+ with pdo_sqlite and fileinfo (standard on Hostinger). No setup by hand:
   the private data folder is created on first use. Optional settings: api/config.sample.php */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');

const CV_MAX = 5 * 1024 * 1024;
const STATUSES = ['New', 'Reviewed', 'Shortlisted', 'Rejected'];
const PUBLISH = ['index.html', 'careers.html', 'robots.txt', 'sitemap.xml', 'src/content.js'];
const MEDIA_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'mp4', 'webm', 'pdf'];

final class Fail extends Exception {
    public function __construct(string $m, public int $http = 400, public array $extra = []) { parent::__construct($m); }
}

function out(array $d, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function config(): array {
    static $c = null;
    if ($c === null) { $f = __DIR__ . '/config.php'; $c = is_file($f) ? (array) require $f : []; }
    return $c;
}
function site_root(): string { return dirname(__DIR__); }

/* Private folder for the database, CVs and sessions: beside the public web folder, never inside it. */
function data_dir(): string {
    static $dir = null;
    if ($dir !== null) return $dir;
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '') ?: site_root();
    $site = realpath(site_root()) ?: site_root();
    if (!str_starts_with($site . '/', $root . '/')) $root = $site;
    $d = rtrim((string) (config()['data_dir'] ?? dirname($root) . '/replicity-data'), '/');
    foreach (['', '/cv', '/sessions', '/backups'] as $s) {
        if (!is_dir($d . $s) && !@mkdir($d . $s, 0700, true) && !is_dir($d . $s)) {
            throw new Fail('The private data folder could not be created. Set data_dir in api/config.php.', 503);
        }
    }
    if (str_starts_with((realpath($d) ?: $d) . '/', $root . '/')) throw new Fail('data_dir must be outside the public web folder.', 503);
    if (!is_file("$d/.htaccess")) @file_put_contents("$d/.htaccess", "Require all denied\n"); // in case another site is served from the parent folder
    return $dir = $d;
}
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO('sqlite:' . data_dir() . '/replicity.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA busy_timeout=5000');
    $pdo->exec("CREATE TABLE IF NOT EXISTS applications(
        id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
        position TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', cv_file TEXT NOT NULL, cv_name TEXT NOT NULL, cv_type TEXT NOT NULL, cv_size INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'New', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)");
    $pdo->exec('CREATE TABLE IF NOT EXISTS throttle(k TEXT NOT NULL, at INTEGER NOT NULL)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS throttle_k ON throttle(k, at)');
    return $pdo;
}
function run(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function write_file(string $path, string $data): void {
    $dir = dirname($path);
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) throw new Fail('Cannot create a folder on the server: ' . basename($dir), 500);
    $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, $data) !== strlen($data) || !@rename($tmp, $path)) { @unlink($tmp); throw new Fail('Cannot write ' . basename($path) . ' on the server. Check the folder permissions.', 500); }
}

/* ---------- limits, session, sign-in ---------- */
function client_key(string $what): string { return $what . ':' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '-'); }
function limited(string $what, int $max, int $secs): bool {
    run('DELETE FROM throttle WHERE at < ?', [time() - 86400]);
    return (int) run('SELECT COUNT(*) FROM throttle WHERE k = ? AND at > ?', [client_key($what), time() - $secs])->fetchColumn() >= $max;
}
function hit(string $what): void { run('INSERT INTO throttle(k, at) VALUES(?, ?)', [client_key($what), time()]); }
function https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('replicity_admin');
    session_save_path(data_dir() . '/sessions');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '28800');
    ini_set('session.gc_probability', '1');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => https(), 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
    if (!empty($_SESSION['admin']) && time() - (int) ($_SESSION['seen'] ?? 0) > 28800) $_SESSION = [];
    $_SESSION['seen'] = time();
}
function admin_file(): string { return data_dir() . '/admin.json'; }
function admin_get(string $k): ?string { $f = admin_file(); return is_file($f) ? (json_decode((string) file_get_contents($f), true)[$k] ?? null) : null; }
function admin_hash(): ?string { return admin_get('hash'); }
function username(mixed $v): string { $u = strtolower(trim(is_string($v) ? $v : '')); if (!preg_match('/^[a-z0-9._@-]{3,60}$/D', $u)) throw new Fail('Use a username of 3 or more letters, numbers, dots or dashes.'); return $u; }
/* a password change signs out every other session */
function signed_in(): bool { session(); $h = admin_hash(); return $h && hash_equals(hash('sha256', $h), (string) ($_SESSION['admin'] ?? '')); }
function sign_in(): string {
    session(); session_regenerate_id(true);
    $_SESSION['admin'] = hash('sha256', (string) admin_hash());
    return $_SESSION['csrf'] = bin2hex(random_bytes(24));
}
function set_password(string $user, string $p): void {
    if (strlen($p) < 10) throw new Fail('Use a password of at least 10 characters.');
    if (strlen($p) > 72) throw new Fail('Use a password of at most 72 characters.'); // bcrypt limit
    write_file(admin_file(), (string) json_encode(['user' => $user, 'hash' => password_hash($p, PASSWORD_BCRYPT), 'set' => gmdate('c')]));
    @chmod(admin_file(), 0600);
}
function need_admin(bool $write): void {
    if (!signed_in()) throw new Fail('Please sign in again.', 401);
    if ($write && !hash_equals((string) ($_SESSION['csrf'] ?? ''), (string) ($_SERVER['HTTP_X_CSRF'] ?? ''))) throw new Fail('Your session has changed. Please reload the dashboard.', 403);
    session_write_close();
}
function same_origin(): void {
    $o = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($o !== '' && strcasecmp((string) preg_replace('~^https?://~i', '', $o), $_SERVER['HTTP_HOST'] ?? '') !== 0) throw new Fail('This form can only be sent from the website.', 403);
}
function body(): array { $j = json_decode((string) file_get_contents('php://input'), true); return is_array($j) ? $j : []; }
function text(array $a, string $k, int $max, bool $lines = false): string {
    $v = $a[$k] ?? '';
    if (!is_string($v) || !preg_match('//u', $v)) return '';
    $v = (string) preg_replace($lines ? '/[^\P{C}\n\t]/u' : '/\p{C}+/u', $lines ? '' : ' ', str_replace("\r\n", "\n", $v));
    preg_match('/^.{0,' . $max . '}/us', trim($v), $m);
    return $m[0];
}

/* ---------- careers applications ---------- */
/* The type is decided by the file's own content, not by its name or what the browser says. */
function cv_type(string $path): ?array {
    $head = (string) file_get_contents($path, false, null, 0, 1024);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path) ?: '';
    if (strpos($head, '%PDF-') !== false && $mime === 'application/pdf') return ['pdf', 'application/pdf'];
    if (str_starts_with($head, "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1")) return ['doc', 'application/msword'];
    if (str_starts_with($head, "PK\x03\x04") && str_contains((string) file_get_contents($path), 'word/document.xml')) return ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    return null;
}
function apply(): never {
    same_origin();
    if (!$_POST && !$_FILES && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) throw new Fail('Your CV is larger than the 5 MB limit.', 413, ['fields' => ['cv' => 'The limit is 5 MB.']]);
    if (!empty($_POST['website'])) out(['ok' => true]); // hidden field: only bots fill it
    if (limited('apply', 10, 3600)) throw new Fail('Too many applications from this connection. Please try again in an hour.', 429);
    $d = ['name' => text($_POST, 'name', 100), 'email' => text($_POST, 'email', 160), 'phone' => text($_POST, 'phone', 24), 'position' => text($_POST, 'position', 160), 'message' => text($_POST, 'message', 3000, true)];
    $err = [];
    if (strlen($d['name']) < 2) $err['name'] = 'Please add your full name.';
    if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $err['email'] = 'Please add a valid email address.';
    if (!preg_match('/^\+?[\d\s().-]+$/', $d['phone']) || !preg_match('/^\d{7,15}$/', (string) preg_replace('/\D/', '', $d['phone']))) $err['phone'] = 'Please add a valid contact number.';
    if ($d['position'] === '') $err['position'] = 'Please choose a position.';
    $f = $_FILES['cv'] ?? null; $code = is_array($f) && is_int($f['error'] ?? null) ? $f['error'] : UPLOAD_ERR_NO_FILE; $type = null;
    if ($code === UPLOAD_ERR_INI_SIZE || $code === UPLOAD_ERR_FORM_SIZE || ($code === UPLOAD_ERR_OK && $f['size'] > CV_MAX)) $err['cv'] = 'This file is larger than the 5 MB limit.';
    elseif ($code === UPLOAD_ERR_NO_FILE) $err['cv'] = 'Please attach your CV.';
    elseif ($code !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) $err['cv'] = 'The file did not arrive completely. Please try again.';
    elseif (!($type = cv_type($f['tmp_name']))) $err['cv'] = 'This is not a valid PDF or Word file.';
    if ($err) throw new Fail('Please check the highlighted fields.', 422, ['fields' => $err]);

    $base = trim((string) preg_replace('/[^\p{L}\p{N} ._-]+/u', '_', pathinfo(text($f, 'name', 160), PATHINFO_FILENAME)), ' .') ?: 'CV';
    $stored = bin2hex(random_bytes(20)); $path = data_dir() . '/cv/' . $stored;
    if (!move_uploaded_file($f['tmp_name'], $path)) throw new Fail('Your CV could not be saved. Please try again.', 500);
    @chmod($path, 0600);
    $ref = 'RP-' . strtoupper(bin2hex(random_bytes(4))); $now = gmdate('Y-m-d\TH:i:s\Z');
    try {
        run('INSERT INTO applications(ref,name,email,phone,position,message,cv_file,cv_name,cv_type,cv_size,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
            [$ref, $d['name'], $d['email'], $d['phone'], $d['position'], $d['message'], $stored, "$base.{$type[0]}", $type[1], filesize($path), $now, $now]);
    } catch (Throwable $e) { @unlink($path); throw $e; }
    hit('apply');
    out(['ok' => true, 'ref' => $ref]);
}
/* dates in filters are calendar days in India */
function day_utc(string $d, int $plus = 0): ?string {
    if (!preg_match('/^\d{4}-\d\d-\d\d$/', $d)) return null;
    try { return (new DateTimeImmutable("$d 00:00:00", new DateTimeZone('Asia/Kolkata')))->modify("+$plus day")->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s\Z'); } catch (Exception) { return null; }
}
function applications(): never {
    $w = []; $p = [];
    if (($v = text($_GET, 'position', 160)) !== '') { $w[] = 'position = ?'; $p[] = $v; }
    if (in_array($v = text($_GET, 'status', 20), STATUSES, true)) { $w[] = 'status = ?'; $p[] = $v; }
    if ($v = day_utc(text($_GET, 'from', 10))) { $w[] = 'created_at >= ?'; $p[] = $v; }
    if ($v = day_utc(text($_GET, 'to', 10), 1)) { $w[] = 'created_at < ?'; $p[] = $v; }
    $sql = $w ? ' WHERE ' . implode(' AND ', $w) : ''; $page = max(1, (int) ($_GET['page'] ?? 1)); $size = 25;
    out(['ok' => true,
        'items' => run("SELECT id, ref, name, email, phone, position, message, cv_name, cv_size, status, created_at FROM applications$sql ORDER BY id DESC LIMIT $size OFFSET " . ($page - 1) * $size, $p)->fetchAll(),
        'total' => (int) run("SELECT COUNT(*) FROM applications$sql", $p)->fetchColumn(), 'page' => $page, 'size' => $size, 'statuses' => STATUSES,
        'positions' => run('SELECT DISTINCT position FROM applications ORDER BY position')->fetchAll(PDO::FETCH_COLUMN),
        'counts' => (object) run('SELECT status, COUNT(*) FROM applications GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR)]);
}
function application(int $id): array { return run('SELECT * FROM applications WHERE id = ?', [$id])->fetch() ?: throw new Fail('This application no longer exists.', 404); }
function download_cv(): never {
    $a = application((int) ($_GET['id'] ?? 0)); $path = data_dir() . '/cv/' . basename($a['cv_file']);
    if (!is_file($path)) throw new Fail('The CV file is missing on the server.', 404);
    header('Content-Type: ' . $a['cv_type']);
    header('Content-Length: ' . filesize($path));
    header('Content-Disposition: attachment; filename="' . preg_replace('/[^A-Za-z0-9 ._-]/', '_', $a['cv_name']) . "\"; filename*=UTF-8''" . rawurlencode($a['cv_name']));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store');
    readfile($path);
    exit;
}

/* ---------- publishing from the dashboard ---------- */
function revision(): string { $f = site_root() . '/src/content.js'; return is_file($f) ? sha1_file($f) : ''; }
function publish(): never {
    $b = body(); $files = is_array($b['files'] ?? null) ? $b['files'] : [];
    foreach ($files as $k => $v) if (!in_array($k, PUBLISH, true) || !is_string($v) || $v === '') throw new Fail('Unexpected file: ' . $k);
    foreach (['index.html', 'careers.html', 'src/content.js', 'robots.txt'] as $k) if (!isset($files[$k])) throw new Fail('Missing file: ' . $k);
    $lock = fopen(data_dir() . '/publish.lock', 'c'); flock($lock, LOCK_EX);
    if (empty($b['force']) && ($b['base'] ?? '') !== revision()) throw new Fail('The live website was changed since this draft was started.', 409, ['conflict' => true]);
    $live = site_root() . '/src/content.js';
    if (is_file($live)) @copy($live, data_dir() . '/backups/content-' . gmdate('Ymd-His') . '.js');
    foreach (array_slice(array_reverse(glob(data_dir() . '/backups/content-*.js') ?: []), 20) as $old) @unlink($old);
    foreach ($files as $k => $v) write_file(site_root() . '/' . $k, $v);
    out(['ok' => true, 'rev' => revision()]);
}
function media(): never {
    $f = $_FILES['file'] ?? null;
    if (!is_array($f) || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) throw new Fail('The file did not arrive. It may be larger than the server allows (' . ini_get('upload_max_filesize') . ').', 413);
    $ext = strtolower(pathinfo((string) $f['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, MEDIA_EXT, true)) throw new Fail('This file type is not allowed.');
    $base = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower(pathinfo((string) $f['name'], PATHINFO_FILENAME))), '-') ?: 'file';
    $dir = site_root() . '/files/media'; $name = "$base.$ext"; $n = 1; $sum = sha1_file($f['tmp_name']);
    while (is_file("$dir/$name") && sha1_file("$dir/$name") !== $sum) $name = $base . '-' . (++$n) . ".$ext"; // never overwrite a different photo
    if (!is_file("$dir/$name") && !move_uploaded_file($f['tmp_name'], "$dir/$name")) throw new Fail('Cannot write to files/media on the server.', 500);
    @chmod("$dir/$name", 0644);
    out(['ok' => true, 'path' => "files/media/$name"]);
}

/* ---------- routes ---------- */
try {
    foreach (['pdo_sqlite', 'fileinfo'] as $x) if (!extension_loaded($x)) throw new Fail("The PHP extension $x is switched off on this server.", 503);
    $a = (string) ($_GET['a'] ?? ''); $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    $posts = ['apply', 'setup', 'login', 'logout', 'password', 'application.status', 'application.delete', 'publish', 'media'];
    if (in_array($a, $posts, true) !== $post) throw new Fail('Unknown request.', 404);
    switch ($a) {
        case 'apply': apply();
        case 'status':
            $setup = !admin_hash();
            if ($setup && !is_file(data_dir() . '/SETUP-CODE.txt')) { write_file(data_dir() . '/SETUP-CODE.txt', strtoupper(bin2hex(random_bytes(6))) . "\n"); @chmod(data_dir() . '/SETUP-CODE.txt', 0600); }
            $in = !$setup && signed_in();
            out(['ok' => true, 'app' => 'replicity', 'setup' => $setup, 'auth' => $in, 'csrf' => $in ? $_SESSION['csrf'] : null, 'rev' => $in ? revision() : null]);
        case 'setup': // the first password: only someone who can open the private folder has the code
            same_origin(); $b = body();
            if (admin_hash()) throw new Fail('A password is already set. Please sign in.', 409);
            if (limited('login', 8, 900)) throw new Fail('Too many attempts. Please wait 15 minutes.', 429);
            $code = trim((string) @file_get_contents(data_dir() . '/SETUP-CODE.txt'));
            if ($code === '' || !hash_equals($code, strtoupper(trim((string) ($b['code'] ?? ''))))) { hit('login'); throw new Fail('This setup code is not correct.', 403); }
            set_password(username($b['username'] ?? ''), (string) ($b['password'] ?? '')); @unlink(data_dir() . '/SETUP-CODE.txt');
            out(['ok' => true, 'csrf' => sign_in(), 'rev' => revision()]);
        case 'login':
            same_origin(); $h = admin_hash(); $b = body();
            if (limited('login', 8, 900)) throw new Fail('Too many attempts. Please wait 15 minutes.', 429);
            $ok = $h && password_verify((string) ($b['password'] ?? ''), $h);
            if (!$ok || !hash_equals((string) admin_get('user'), strtolower(trim((string) ($b['username'] ?? ''))))) { hit('login'); throw new Fail('The username or password is not correct.', 403); }
            run('DELETE FROM throttle WHERE k = ?', [client_key('login')]);
            out(['ok' => true, 'csrf' => sign_in(), 'rev' => revision()]);
        case 'logout': need_admin(true); session(); $_SESSION = []; session_destroy(); out(['ok' => true]);
        case 'password':
            need_admin(true); $b = body();
            if (limited('login', 8, 900)) throw new Fail('Too many attempts. Please wait 15 minutes.', 429);
            if (!password_verify((string) ($b['current'] ?? ''), (string) admin_hash())) { hit('login'); throw new Fail('The current password is not correct.', 403); }
            set_password((string) admin_get('user'), (string) ($b['password'] ?? '')); out(['ok' => true, 'csrf' => sign_in()]);
        case 'applications': need_admin(false); applications();
        case 'application.status':
            need_admin(true); $b = body(); $x = application((int) ($b['id'] ?? 0));
            if (!in_array($b['status'] ?? null, STATUSES, true)) throw new Fail('Unknown status.');
            run('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?', [$b['status'], gmdate('Y-m-d\TH:i:s\Z'), $x['id']]); out(['ok' => true]);
        case 'application.delete':
            need_admin(true); $x = application((int) (body()['id'] ?? 0));
            run('DELETE FROM applications WHERE id = ?', [$x['id']]); @unlink(data_dir() . '/cv/' . basename($x['cv_file'])); out(['ok' => true]);
        case 'cv': need_admin(false); download_cv();
        case 'publish': need_admin(true); publish();
        case 'media': need_admin(true); media();
        default: throw new Fail('Unknown request.', 404);
    }
} catch (Fail $e) {
    out(['ok' => false, 'error' => $e->getMessage()] + $e->extra, $e->http);
} catch (Throwable $e) {
    error_log('Replicity API: ' . $e->getMessage() . ' at ' . $e->getFile() . ':' . $e->getLine());
    out(['ok' => false, 'error' => 'The server had a problem. Please try again.'], 500);
}
