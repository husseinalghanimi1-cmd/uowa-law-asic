<?php
declare(strict_types=1);

// تحميل الأصناف من src/ (بلا Composer لتسهيل الاستضافة)
spl_autoload_register(static function (string $class): void {
    if (!str_starts_with($class, 'Uowa\\')) return;
    $rel = substr($class, 5);
    $file = __DIR__ . '/' . str_replace('\\', '/', $rel) . '.php';
    if (is_file($file)) {
        require $file;
        return;
    }
    // الأصناف الصغيرة مجمّعة في Core.php و Auth.php
    require_once __DIR__ . '/Core.php';
    require_once __DIR__ . '/Auth.php';
});
require_once __DIR__ . '/Core.php';
require_once __DIR__ . '/Auth.php';

$configFile = getenv('UOWA_CONFIG') ?: dirname(__DIR__) . '/config/config.php';
if (!is_file($configFile)) {
    http_response_code(500);
    exit('Missing config/config.php — copy config/config.example.php');
}
Uowa\Config::load(require $configFile);
date_default_timezone_set((string) Uowa\Config::get('app.timezone', 'Asia/Baghdad'));
