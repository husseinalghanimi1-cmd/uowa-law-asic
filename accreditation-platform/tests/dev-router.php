<?php
// خادم تطوير محلي: php -S 127.0.0.1:8090 -t public tests/dev-router.php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/api/(.*)$#', $path, $m)) { $_GET['r'] = $m[1]; require __DIR__ . '/../public/api/index.php'; return true; }
$file = __DIR__ . '/../public' . $path;
if ($path !== '/' && is_file($file)) return false;
readfile(__DIR__ . '/../public/index.html'); return true;
