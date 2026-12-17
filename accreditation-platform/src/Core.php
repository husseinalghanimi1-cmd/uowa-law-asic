<?php
declare(strict_types=1);

namespace Uowa;

use PDO;

/** خطأ يُعاد للمستخدم برسالة آمنة ورمز HTTP. */
final class HttpError extends \RuntimeException
{
    public function __construct(public int $status, string $message, public array $extra = [])
    {
        parent::__construct($message);
    }
}

/** الإعدادات العامة. */
final class Config
{
    private static array $c = [];

    public static function load(array $config): void
    {
        self::$c = $config;
    }

    /** Config::get('security.login_max_attempts') */
    public static function get(string $path, mixed $default = null): mixed
    {
        $v = self::$c;
        foreach (explode('.', $path) as $k) {
            if (!is_array($v) || !array_key_exists($k, $v)) {
                return $default;
            }
            $v = $v[$k];
        }
        return $v;
    }
}

/** طبقة قاعدة البيانات: استعلامات مُهيّأة فقط (prepared statements) لمنع حقن SQL. */
final class Db
{
    private static ?PDO $pdo = null;

    public static function pdo(): PDO
    {
        if (self::$pdo === null) {
            self::$pdo = new PDO(
                (string) Config::get('db.dsn'),
                (string) Config::get('db.user', ''),
                (string) Config::get('db.password', ''),
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
            if (str_starts_with((string) Config::get('db.dsn'), 'sqlite')) {
                self::$pdo->exec('PRAGMA foreign_keys = ON');
            }
        }
        return self::$pdo;
    }

    public static function all(string $sql, array $p = []): array
    {
        $s = self::pdo()->prepare($sql);
        $s->execute($p);
        return $s->fetchAll();
    }

    public static function one(string $sql, array $p = []): ?array
    {
        $s = self::pdo()->prepare($sql);
        $s->execute($p);
        $r = $s->fetch();
        return $r === false ? null : $r;
    }

    public static function value(string $sql, array $p = []): mixed
    {
        $s = self::pdo()->prepare($sql);
        $s->execute($p);
        $v = $s->fetchColumn();
        return $v === false ? null : $v;
    }

    public static function run(string $sql, array $p = []): int
    {
        $s = self::pdo()->prepare($sql);
        $s->execute($p);
        return $s->rowCount();
    }

    public static function insert(string $table, array $row): int
    {
        $cols = array_keys($row);
        $sql = sprintf(
            'INSERT INTO %s (%s) VALUES (%s)',
            $table,
            implode(',', $cols),
            implode(',', array_map(fn ($c) => ':' . $c, $cols))
        );
        $s = self::pdo()->prepare($sql);
        $s->execute(array_combine(array_map(fn ($c) => ':' . $c, $cols), array_values($row)));
        return (int) self::pdo()->lastInsertId();
    }

    public static function now(): string
    {
        return date('Y-m-d H:i:s');
    }
}

/** الطلب والاستجابة. */
final class Http
{
    private static ?array $body = null;

    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    public static function body(): array
    {
        if (self::$body === null) {
            $raw = file_get_contents('php://input') ?: '';
            if (strlen($raw) > 200_000) {
                throw new HttpError(413, 'حجم الطلب أكبر من المسموح.');
            }
            $data = $raw === '' ? [] : json_decode($raw, true);
            if (!is_array($data)) {
                throw new HttpError(400, 'صيغة الطلب غير صحيحة.');
            }
            self::$body = $data;
        }
        return self::$body;
    }

    /** يقرأ حقلاً نصياً منظّفاً من جسم الطلب. */
    public static function str(string $key, int $max = 500, bool $required = true): string
    {
        $v = self::body()[$key] ?? '';
        if (!is_string($v)) {
            throw new HttpError(422, "الحقل {$key} غير صالح.");
        }
        $v = trim($v);
        if ($required && $v === '') {
            throw new HttpError(422, 'يرجى إكمال الحقول المطلوبة.', ['field' => $key]);
        }
        if (mb_strlen($v) > $max) {
            throw new HttpError(422, 'النص أطول من المسموح.', ['field' => $key]);
        }
        return $v;
    }

    public static function ip(): string
    {
        return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 64);
    }

    public static function json(mixed $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    /** رؤوس أمان لكل استجابة من الواجهة البرمجية. */
    public static function securityHeaders(): void
    {
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: DENY');
        header('Referrer-Policy: same-origin');
        header('Cache-Control: no-store');
        header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    }
}

/** حماية CSRF: رمز في الجلسة يُرسل في الرأس X-CSRF-Token مع كل طلب يغيّر البيانات. */
final class Csrf
{
    public static function token(): string
    {
        if (empty($_SESSION['csrf'])) {
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf'];
    }

    public static function check(): void
    {
        if (in_array(Http::method(), ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        $sent = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
        if ($sent === '' || !hash_equals(self::token(), $sent)) {
            throw new HttpError(419, 'انتهت صلاحية الصفحة، أعد تحميلها وحاول مجدداً.');
        }
    }
}

/** تحديد عدد المحاولات لكل مفتاح خلال نافذة زمنية. */
final class RateLimiter
{
    public static function hit(string $bucket, int $max, int $windowSeconds): void
    {
        $since = date('Y-m-d H:i:s', time() - $windowSeconds);
        Db::run('DELETE FROM rate_limits WHERE hit_at < ?', [date('Y-m-d H:i:s', time() - 86400)]);
        $n = (int) Db::value('SELECT COUNT(*) FROM rate_limits WHERE bucket = ? AND hit_at >= ?', [$bucket, $since]);
        if ($n >= $max) {
            throw new HttpError(429, 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.');
        }
        Db::insert('rate_limits', ['bucket' => $bucket, 'hit_at' => Db::now()]);
    }
}

/** سجل التدقيق: كل عملية مهمة تُسجّل بمن نفّذها ومتى ومن أي عنوان. */
final class Audit
{
    public static function log(?int $userId, string $action, ?string $entity = null, ?string $entityId = null, array $details = []): void
    {
        Db::insert('audit_log', [
            'user_id'    => $userId,
            'action'     => $action,
            'entity'     => $entity,
            'entity_id'  => $entityId,
            'details'    => $details ? json_encode($details, JSON_UNESCAPED_UNICODE) : null,
            'ip'         => Http::ip(),
            'created_at' => Db::now(),
        ]);
    }
}
