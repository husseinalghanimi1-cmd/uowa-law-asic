<?php
declare(strict_types=1);
/**
 * إنشاء الجداول وتحميل البيانات الأولية وإنشاء حساب الأدمن الأول.
 * php database/seed.php --admin-email=qa@uowa.edu.iq --admin-name="م.د. علي عبدالزهرة هادي"
 * يُشغَّل مرة واحدة من سطر الأوامر فقط.
 */
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
require dirname(__DIR__) . '/src/bootstrap.php';

use Uowa\{Config, Db, Passwords};

$opt = getopt('', ['admin-email:', 'admin-name:', 'demo']);
$pdo = Db::pdo();
$sqlite = str_starts_with((string) Config::get('db.dsn'), 'sqlite');

// 1) الجداول
$sql = file_get_contents(__DIR__ . '/schema.sql');
if ($sqlite) {   // تحويل بسيط لتجربة المنصة محلياً على SQLite
    $sql = preg_replace(['/SET NAMES[^;]*;/', '/ENGINE=InnoDB[^;]*/', '/\b(BIG)?INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY/',
                         '/UNIQUE KEY (\w+) \(([^)]+)\)/', '/,\s*KEY \w+ \([^)]+\)/', '/ UNSIGNED/'],
                        ['', '', 'INTEGER PRIMARY KEY AUTOINCREMENT', 'UNIQUE ($2)', '', ''], $sql);
}
foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) {
    if (!preg_match('/^\s*(--.*\n\s*)*$/', $stmt)) $pdo->exec($stmt);
}

// 2) البيانات الأولية (الجهات، المؤشرات الـ51، المتطلبات)
$data = json_decode(file_get_contents(__DIR__ . '/seed-data.json'), true);
$pdo->beginTransaction();
foreach ($data['units'] as $u) {
    if (!Db::value('SELECT 1 FROM units WHERE code = ?', [$u['code']])) Db::insert('units', $u);
}
foreach ($data['indicators'] as $i) {
    if (!Db::value('SELECT 1 FROM indicators WHERE code = ?', [$i['code']])) Db::insert('indicators', $i);
}
foreach ($data['requirements'] as $r) {
    if (!Db::value('SELECT 1 FROM requirements WHERE indicator_code = ? AND unit_code = ?', [$r['indicator_code'], $r['unit_code']])) Db::insert('requirements', $r);
}
$pdo->commit();
printf("Units: %d, indicators: %d, requirements: %d\n", Db::value('SELECT COUNT(*) FROM units'), Db::value('SELECT COUNT(*) FROM indicators'), Db::value('SELECT COUNT(*) FROM requirements'));

// 3) حساب الأدمن الأول بكلمة مرور مؤقتة تُطبع مرة واحدة
if (!empty($opt['admin-email'])) {
    $email = strtolower($opt['admin-email']);
    if (!Db::value('SELECT 1 FROM users WHERE email = ?', [$email])) {
        $temp = rtrim(strtr(base64_encode(random_bytes(12)), '+/', 'Aa'), '=') . '#7';
        Db::insert('users', ['name' => $opt['admin-name'] ?? 'أدمن ضمان الجودة', 'email' => $email, 'password_hash' => Passwords::hash($temp),
            'role' => 'admin', 'unit_code' => 'QA', 'status' => 'active', 'email_verified_at' => Db::now(), 'must_change_pw' => 1,
            'created_at' => Db::now(), 'updated_at' => Db::now()]);
        echo "Admin created: {$email}\nTemporary password (change at first login): {$temp}\n";
    }
}
