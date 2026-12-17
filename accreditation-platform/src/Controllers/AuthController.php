<?php
declare(strict_types=1);

namespace Uowa\Controllers;

use Uowa\{Audit, Auth, Config, Csrf, Db, Http, HttpError, Mailer, Otp, Passwords, RateLimiter, Roles};

/** تسجيل الدخول وإنشاء الحساب والتحقق واستعادة كلمة المرور. */
final class AuthController
{
    private const GENERIC_SENT = 'إذا كان البريد مسجلاً فسيصلك رمز التحقق خلال دقائق.';

    public static function csrf(): array
    {
        $u = Auth::user();
        return ['csrf' => Csrf::token(), 'user' => $u ? Auth::publicUser($u) : null];
    }

    public static function register(): array
    {
        RateLimiter::hit('register:' . Http::ip(), 10, 3600);
        $name  = Http::str('name', 120);
        $email = self::email(Http::str('email', 190));
        $pw    = (string) (Http::body()['password'] ?? '');
        $unit  = Http::str('unit_code', 8);
        $title = Http::str('title', 120, false);
        $role  = Http::str('requested_role', 16, false) ?: Roles::UNIT;

        $domain = substr(strrchr($email, '@') ?: '', 1);
        if (!in_array($domain, (array) Config::get('security.allowed_email_domains', []), true)) {
            throw new HttpError(422, 'التسجيل متاح ببريد الجامعة الرسمي فقط.', ['field' => 'email']);
        }
        if (!in_array($role, [Roles::UNIT, Roles::QA, Roles::PRESIDENCY, Roles::AUDITOR], true)) {
            throw new HttpError(422, 'الدور المطلوب غير صالح.');
        }
        if (!Db::value('SELECT 1 FROM units WHERE code = ?', [$unit])) {
            throw new HttpError(422, 'اختر جهتك من القائمة.', ['field' => 'unit_code']);
        }
        Passwords::validate($pw, $email);

        // لا نكشف إن كان البريد مسجلاً سابقاً
        if (!Db::value('SELECT 1 FROM users WHERE email = ?', [$email])) {
            $id = Db::insert('users', [
                'name'          => $name,
                'email'         => $email,
                'password_hash' => Passwords::hash($pw),
                'role'           => Roles::UNIT,   // الدور النهائي يحدده الأدمن عند الموافقة
                'requested_role' => $role,
                'unit_code'     => $unit,
                'title'         => $title ?: null,
                'status'        => 'pending',
                'created_at'    => Db::now(),
                'updated_at'    => Db::now(),
            ]);
            Audit::log($id, 'user.register', 'user', (string) $id, ['requested_role' => $role, 'unit' => $unit]);
            self::sendCode($email, 'verify', $name);
        }
        return ['ok' => true, 'message' => self::GENERIC_SENT, 'next' => 'verify'];
    }

    public static function verify(): array
    {
        $email = self::email(Http::str('email', 190));
        RateLimiter::hit('verify:' . Http::ip(), 20, 900);
        Otp::verify($email, 'verify', Http::str('code', 6));
        Db::run('UPDATE users SET email_verified_at = ?, updated_at = ? WHERE email = ? AND email_verified_at IS NULL', [Db::now(), Db::now(), $email]);
        $u = Db::one('SELECT id, status FROM users WHERE email = ?', [$email]);
        Audit::log($u ? (int) $u['id'] : null, 'user.verify_email', 'user', $u ? (string) $u['id'] : null);
        return [
            'ok'      => true,
            'status'  => $u['status'] ?? 'pending',
            'message' => ($u['status'] ?? '') === 'active'
                ? 'تم التحقق من بريدك، يمكنك الدخول الآن.'
                : 'تم التحقق من بريدك. حسابك بانتظار موافقة قسم ضمان الجودة.',
        ];
    }

    public static function resend(): array
    {
        $email = self::email(Http::str('email', 190));
        $u = Db::one('SELECT name FROM users WHERE email = ? AND email_verified_at IS NULL', [$email]);
        if ($u) self::sendCode($email, 'verify', $u['name']);
        return ['ok' => true, 'message' => self::GENERIC_SENT];
    }

    public static function login(): array
    {
        $email = self::email(Http::str('email', 190));
        $pw    = (string) (Http::body()['password'] ?? '');
        RateLimiter::hit('login-ip:' . Http::ip(), 30, 900);

        $u = Db::one('SELECT * FROM users WHERE email = ?', [$email]);
        $bad = new HttpError(401, 'البريد أو كلمة المرور غير صحيحة.');
        if (!$u) {
            password_verify($pw, '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG'); // زمن ثابت
            throw $bad;
        }
        if ($u['locked_until'] && strtotime($u['locked_until']) > time()) {
            throw new HttpError(423, 'الحساب مقفل مؤقتاً بسبب محاولات خاطئة. حاول بعد دقائق.');
        }
        if (!password_verify($pw, $u['password_hash'])) {
            $fails = (int) $u['failed_logins'] + 1;
            $max = (int) Config::get('security.login_max_attempts', 5);
            $lock = $fails >= $max ? date('Y-m-d H:i:s', time() + 60 * (int) Config::get('security.login_lock_minutes', 15)) : null;
            Db::run('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?', [$lock ? 0 : $fails, $lock, $u['id']]);
            Audit::log((int) $u['id'], $lock ? 'login.locked' : 'login.failed', 'user', (string) $u['id']);
            throw $bad;
        }
        if ($u['email_verified_at'] === null) {
            self::sendCode($email, 'verify', $u['name']);
            throw new HttpError(403, 'تحقق من بريدك أولاً، أرسلنا لك رمزاً جديداً.', ['next' => 'verify']);
        }
        if ($u['status'] === 'pending') {
            throw new HttpError(403, 'حسابك بانتظار موافقة قسم ضمان الجودة.', ['next' => 'pending']);
        }
        if ($u['status'] !== 'active') {
            throw new HttpError(403, 'الحساب موقوف. راجع قسم ضمان الجودة.');
        }
        if (password_needs_rehash($u['password_hash'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT)) {
            Db::run('UPDATE users SET password_hash = ? WHERE id = ?', [Passwords::hash($pw), $u['id']]);
        }
        Db::run('UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = ? WHERE id = ?', [Db::now(), $u['id']]);
        Auth::loginAs($u);
        Audit::log((int) $u['id'], 'login', 'user', (string) $u['id']);
        return ['user' => Auth::publicUser(Db::one('SELECT * FROM users WHERE id = ?', [$u['id']])), 'csrf' => Csrf::token()];
    }

    public static function logout(): array
    {
        $u = Auth::user();
        if ($u) Audit::log((int) $u['id'], 'logout', 'user', (string) $u['id']);
        Auth::logout();
        return ['ok' => true];
    }

    public static function me(): array
    {
        return ['user' => Auth::publicUser(Auth::require())];
    }

    public static function forgot(): array
    {
        $email = self::email(Http::str('email', 190));
        RateLimiter::hit('forgot:' . Http::ip(), 10, 3600);
        $u = Db::one("SELECT name FROM users WHERE email = ? AND status != 'suspended'", [$email]);
        if ($u) self::sendCode($email, 'reset', $u['name']);
        return ['ok' => true, 'message' => self::GENERIC_SENT];
    }

    public static function reset(): array
    {
        $email = self::email(Http::str('email', 190));
        $pw = (string) (Http::body()['password'] ?? '');
        Passwords::validate($pw, $email);
        Otp::verify($email, 'reset', Http::str('code', 6));
        Db::run('UPDATE users SET password_hash = ?, must_change_pw = 0, failed_logins = 0, locked_until = NULL, updated_at = ? WHERE email = ?',
            [Passwords::hash($pw), Db::now(), $email]);
        $id = Db::value('SELECT id FROM users WHERE email = ?', [$email]);
        Audit::log($id ? (int) $id : null, 'password.reset', 'user', $id ? (string) $id : null);
        return ['ok' => true, 'message' => 'تم تغيير كلمة المرور، سجّل الدخول.'];
    }

    public static function changePassword(): array
    {
        $u = Auth::require();
        $cur = (string) (Http::body()['current_password'] ?? '');
        $new = (string) (Http::body()['password'] ?? '');
        if (!password_verify($cur, $u['password_hash'])) {
            throw new HttpError(422, 'كلمة المرور الحالية غير صحيحة.', ['field' => 'current_password']);
        }
        Passwords::validate($new, $u['email']);
        Db::run('UPDATE users SET password_hash = ?, must_change_pw = 0, updated_at = ? WHERE id = ?', [Passwords::hash($new), Db::now(), $u['id']]);
        Audit::log((int) $u['id'], 'password.change', 'user', (string) $u['id']);
        Auth::loginAs($u);
        return ['ok' => true, 'csrf' => Csrf::token(), 'message' => 'تم تغيير كلمة المرور.'];
    }

    private static function email(string $e): string
    {
        $e = strtolower($e);
        if (!filter_var($e, FILTER_VALIDATE_EMAIL)) {
            throw new HttpError(422, 'البريد الإلكتروني غير صحيح.', ['field' => 'email']);
        }
        return $e;
    }

    private static function sendCode(string $email, string $purpose, string $name): void
    {
        $code = Otp::issue($email, $purpose);
        $min = (int) Config::get('security.otp_minutes', 10);
        $why = $purpose === 'reset' ? 'استعادة كلمة المرور' : 'تفعيل حسابك';
        Mailer::send(
            $email,
            "رمز {$why} — منصة وارث للاعتماد المؤسسي",
            "السلام عليكم {$name}،\n\nرمز {$why}: {$code}\nصالح لمدة {$min} دقائق. لا تشاركه مع أحد.\n\nقسم ضمان الجودة والأداء الجامعي\nجامعة وارث الأنبياء (عليه السلام)"
        );
    }
}
