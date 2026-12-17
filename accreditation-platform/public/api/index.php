<?php
declare(strict_types=1);

/**
 * الواجهة البرمجية (JSON) — كل الطلبات تمر من هنا.
 * المسار: /api/<route>  (عبر .htaccess)  أو  /api/index.php?r=<route>
 */

use Uowa\{Auth, Config, Csrf, Http, HttpError, Session};
use Uowa\Controllers\{AuthController, DataController, UsersController};

require dirname(__DIR__, 2) . '/src/bootstrap.php';

Http::securityHeaders();

$route  = trim((string) ($_GET['r'] ?? ''), '/');
$method = Http::method();

// جدول المسارات: [طريقة, نمط, معالج]
$routes = [
    ['GET',    'auth/csrf',             fn () => AuthController::csrf()],
    ['POST',   'auth/register',         fn () => AuthController::register()],
    ['POST',   'auth/verify',           fn () => AuthController::verify()],
    ['POST',   'auth/resend',           fn () => AuthController::resend()],
    ['POST',   'auth/login',            fn () => AuthController::login()],
    ['POST',   'auth/logout',           fn () => AuthController::logout()],
    ['GET',    'auth/me',               fn () => AuthController::me()],
    ['POST',   'auth/forgot',           fn () => AuthController::forgot()],
    ['POST',   'auth/reset',            fn () => AuthController::reset()],
    ['POST',   'auth/change-password',  fn () => AuthController::changePassword()],

    ['GET',    'units',                 fn () => DataController::units()],
    ['GET',    'stats',                 fn () => DataController::stats()],
    ['GET',    'activity',              fn () => DataController::activity()],
    ['GET',    'indicators',            fn () => DataController::indicators()],
    ['GET',    'indicators/{code}',     fn ($code) => DataController::indicator($code)],
    ['POST',   'evidence',              fn () => DataController::submitEvidence()],
    ['POST',   'evidence/{id}/review',  fn ($id) => DataController::reviewEvidence((int) $id)],
    ['DELETE', 'evidence/{id}',         fn ($id) => DataController::deleteEvidence((int) $id)],
    ['GET',    'review-queue',          fn () => DataController::queue()],

    ['GET',    'users',                 fn () => UsersController::list()],
    ['POST',   'users',                 fn () => UsersController::create()],
    ['PATCH',  'users/{id}',            fn ($id) => UsersController::update((int) $id)],
    ['POST',   'users/{id}/reset',      fn ($id) => UsersController::resetPassword((int) $id)],
    ['GET',    'audit',                 fn () => UsersController::audit()],
];

// مسارات مسموحة لمن عليه تغيير كلمة المرور المؤقتة
$allowedWhileMustChange = ['auth/csrf', 'auth/me', 'auth/change-password', 'auth/logout'];

try {
    Session::start();
    Csrf::check();

    foreach ($routes as [$m, $pattern, $handler]) {
        $regex = '#^' . preg_replace('#\{(\w+)\}#', '([A-Za-z0-9\-]+)', $pattern) . '$#';
        if ($m === $method && preg_match($regex, $route, $args)) {
            array_shift($args);
            $u = Auth::user();
            if ($u && $u['must_change_pw'] && !in_array($pattern, $allowedWhileMustChange, true)) {
                throw new HttpError(428, 'غيّر كلمة المرور المؤقتة أولاً.', ['next' => 'change_password']);
            }
            Http::json($handler(...$args));
        }
    }
    throw new HttpError(404, 'المسار غير موجود.');
} catch (HttpError $e) {
    Http::json(['error' => $e->getMessage()] + $e->extra, $e->status);
} catch (Throwable $e) {
    error_log('[uowa-acc] ' . $e);
    $msg = Config::get('app.env') === 'development' ? $e->getMessage() : 'حدث خطأ غير متوقع. أُبلغ قسم ضمان الجودة.';
    Http::json(['error' => $msg], 500);
}
