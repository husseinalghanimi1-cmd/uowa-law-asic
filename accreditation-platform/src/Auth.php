<?php
declare(strict_types=1);

namespace Uowa;

/** الأدوار وصلاحياتها. */
final class Roles
{
    public const ADMIN      = 'admin';       // قسم ضمان الجودة: إدارة كاملة
    public const QA         = 'qa';          // فريق الجودة: مراجعة الأدلة واعتمادها
    public const PRESIDENCY = 'presidency';  // رئاسة الجامعة: متابعة كل شيء دون تعديل
    public const UNIT       = 'unit';        // كلية/قسم/وحدة: رفع أدلة جهتها فقط
    public const AUDITOR    = 'auditor';     // المدققون والمفتشون: الأدلة المعتمدة فقط

    public const ALL = [self::ADMIN, self::QA, self::PRESIDENCY, self::UNIT, self::AUDITOR];

    public const LABELS = [
        self::ADMIN      => 'أدمن ضمان الجودة',
        self::QA         => 'فريق ضمان الجودة',
        self::PRESIDENCY => 'رئاسة الجامعة',
        self::UNIT       => 'جهة (كلية/قسم/وحدة)',
        self::AUDITOR    => 'مدقق / مفتش',
    ];

    public static function canReview(string $role): bool
    {
        return in_array($role, [self::ADMIN, self::QA], true);
    }

    public static function seesAll(string $role): bool
    {
        return in_array($role, [self::ADMIN, self::QA, self::PRESIDENCY, self::AUDITOR], true);
    }
}

final class Session
{
    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $secure = str_starts_with((string) Config::get('app.base_url', ''), 'https');
        session_name((string) Config::get('security.session_name', 'uowa_acc_sid'));
        session_set_cookie_params([
            'lifetime' => 0,
            'path'     => '/',
            'secure'   => $secure,
            'httponly' => true,        // لا يقرأها JavaScript
            'samesite' => 'Strict',    // لا تُرسل من مواقع أخرى
        ]);
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        session_start();

        // انتهاء الجلسة بعد مدة خمول
        $idle = (int) Config::get('security.session_idle_minutes', 30) * 60;
        if (isset($_SESSION['uid'], $_SESSION['last']) && time() - $_SESSION['last'] > $idle) {
            $_SESSION = [];
            session_regenerate_id(true);
        }
        $_SESSION['last'] = time();
    }
}

final class Auth
{
    private static ?array $user = null;

    /** المستخدم الحالي، أو null. */
    public static function user(): ?array
    {
        if (self::$user === null && isset($_SESSION['uid'])) {
            $u = Db::one('SELECT * FROM users WHERE id = ?', [$_SESSION['uid']]);
            if (!$u || $u['status'] !== 'active') {
                $_SESSION = [];
                return null;
            }
            self::$user = $u;
        }
        return self::$user;
    }

    /** يطلب مستخدماً مسجّلاً بأحد الأدوار المحددة. */
    public static function require(string ...$roles): array
    {
        $u = self::user();
        if (!$u) {
            throw new HttpError(401, 'يرجى تسجيل الدخول.');
        }
        if ($roles && !in_array($u['role'], $roles, true)) {
            throw new HttpError(403, 'ليست لديك صلاحية لهذا الإجراء.');
        }
        return $u;
    }

    public static function loginAs(array $u): void
    {
        session_regenerate_id(true);   // منع تثبيت الجلسة
        $_SESSION['uid'] = (int) $u['id'];
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        self::$user = null;
    }

    public static function logout(): void
    {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
        }
        session_destroy();
    }

    /** الصيغة العامة الآمنة لبيانات المستخدم (بلا كلمة المرور). */
    public static function publicUser(array $u): array
    {
        return [
            'id'             => (int) $u['id'],
            'name'           => $u['name'],
            'email'          => $u['email'],
            'role'           => $u['role'],
            'role_label'     => Roles::LABELS[$u['role']] ?? $u['role'],
            'requested_role' => $u['requested_role'] ?? null,
            'unit_code'      => $u['unit_code'],
            'unit_name'      => $u['unit_code'] ? Db::value('SELECT name FROM units WHERE code = ?', [$u['unit_code']]) : null,
            'title'          => $u['title'],
            'status'         => $u['status'],
            'verified'       => $u['email_verified_at'] !== null,
            'must_change_pw' => (bool) $u['must_change_pw'],
            'last_login_at'  => $u['last_login_at'],
            'created_at'     => $u['created_at'],
        ];
    }
}

/** سياسة كلمات المرور. */
final class Passwords
{
    private const COMMON = ['password', '12345678', '123456789', 'qwerty123', 'uowa2026', 'admin123', 'password1', '11111111'];

    public static function validate(string $pw, string $email = ''): void
    {
        $min = (int) Config::get('security.password_min_length', 10);
        $errors = [];
        if (mb_strlen($pw) < $min) $errors[] = "{$min} أحرف على الأقل";
        if (!preg_match('/[A-Z]/', $pw) || !preg_match('/[a-z]/', $pw)) $errors[] = 'حرف كبير وحرف صغير';
        if (!preg_match('/\d/', $pw)) $errors[] = 'رقم';
        if (!preg_match('/[^A-Za-z0-9]/', $pw)) $errors[] = 'رمز';
        if (in_array(strtolower($pw), self::COMMON, true)) $errors[] = 'كلمة مرور غير شائعة';
        $local = strtolower(explode('@', $email)[0] ?? '');
        if (strlen($local) >= 4 && str_contains(strtolower($pw), $local)) $errors[] = 'لا تتضمن اسم البريد';
        if ($errors) {
            throw new HttpError(422, 'كلمة المرور ضعيفة: يلزم ' . implode('، ', $errors) . '.', ['field' => 'password']);
        }
    }

    public static function hash(string $pw): string
    {
        return password_hash($pw, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT);
    }
}

/** رموز التحقق المرسلة بالبريد (6 أرقام، تُخزّن مجزّأة، صلاحية محددة، محاولات محدودة). */
final class Otp
{
    public static function issue(string $email, string $purpose): string
    {
        RateLimiter::hit("otp:{$email}", 5, 3600);
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        Db::run('UPDATE otp_codes SET used_at = ? WHERE email = ? AND purpose = ? AND used_at IS NULL', [Db::now(), $email, $purpose]);
        Db::insert('otp_codes', [
            'email'      => $email,
            'purpose'    => $purpose,
            'code_hash'  => password_hash($code, PASSWORD_DEFAULT),
            'expires_at' => date('Y-m-d H:i:s', time() + 60 * (int) Config::get('security.otp_minutes', 10)),
            'created_at' => Db::now(),
        ]);
        return $code;
    }

    public static function verify(string $email, string $purpose, string $code): void
    {
        $row = Db::one(
            'SELECT * FROM otp_codes WHERE email = ? AND purpose = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1',
            [$email, $purpose]
        );
        if (!$row || strtotime($row['expires_at']) < time()) {
            throw new HttpError(422, 'انتهت صلاحية الرمز، اطلب رمزاً جديداً.');
        }
        if ((int) $row['attempts'] >= (int) Config::get('security.otp_max_attempts', 5)) {
            throw new HttpError(429, 'تجاوزت عدد المحاولات، اطلب رمزاً جديداً.');
        }
        if (!preg_match('/^\d{6}$/', $code) || !password_verify($code, $row['code_hash'])) {
            Db::run('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [$row['id']]);
            throw new HttpError(422, 'الرمز غير صحيح.');
        }
        Db::run('UPDATE otp_codes SET used_at = ? WHERE id = ?', [Db::now(), $row['id']]);
    }
}

/** إرسال البريد عبر SMTP (STARTTLS) أو كتابته في سجل محلي للتجربة. */
final class Mailer
{
    public static function send(string $to, string $subject, string $text): void
    {
        $driver = Config::get('mail.driver', 'log');
        if ($driver === 'log') {
            $dir = dirname(__DIR__) . '/storage';
            @mkdir($dir, 0750, true);
            file_put_contents("{$dir}/mail.log", sprintf("[%s] To: %s | %s\n%s\n\n", Db::now(), $to, $subject, $text), FILE_APPEND);
            return;
        }
        self::smtp($to, $subject, $text);
    }

    private static function smtp(string $to, string $subject, string $text): void
    {
        $host = (string) Config::get('mail.host');
        $port = (int) Config::get('mail.port', 587);
        $fp = @stream_socket_client("tcp://{$host}:{$port}", $errno, $errstr, 15);
        if (!$fp) {
            throw new HttpError(503, 'تعذر الاتصال بخادم البريد.');
        }
        $read = static function () use ($fp): string {
            $out = '';
            while (($line = fgets($fp, 515)) !== false) {
                $out .= $line;
                if (isset($line[3]) && $line[3] === ' ') break;
            }
            return $out;
        };
        $cmd = static function (string $c, string $expect) use ($fp, $read): void {
            fwrite($fp, $c . "\r\n");
            $r = $read();
            if (!str_starts_with($r, $expect)) {
                throw new HttpError(503, 'تعذر إرسال البريد.');
            }
        };
        $read();
        $cmd('EHLO ' . (parse_url((string) Config::get('app.base_url'), PHP_URL_HOST) ?: 'localhost'), '250');
        if (Config::get('mail.encryption') === 'tls') {
            $cmd('STARTTLS', '220');
            stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT);
            $cmd('EHLO localhost', '250');
        }
        $cmd('AUTH LOGIN', '334');
        $cmd(base64_encode((string) Config::get('mail.username')), '334');
        $cmd(base64_encode((string) Config::get('mail.password')), '235');
        $from = (string) Config::get('mail.from');
        $cmd("MAIL FROM:<{$from}>", '250');
        $cmd("RCPT TO:<{$to}>", '250');
        $cmd('DATA', '354');
        $headers = implode("\r\n", [
            'From: =?UTF-8?B?' . base64_encode((string) Config::get('mail.from_name')) . "?= <{$from}>",
            "To: <{$to}>",
            'Subject: =?UTF-8?B?' . base64_encode($subject) . '?=',
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
            'Date: ' . date('r'),
        ]);
        fwrite($fp, $headers . "\r\n\r\n" . chunk_split(base64_encode($text)) . "\r\n.\r\n");
        if (!str_starts_with($read(), '250')) {
            throw new HttpError(503, 'تعذر إرسال البريد.');
        }
        fwrite($fp, "QUIT\r\n");
        fclose($fp);
    }
}
