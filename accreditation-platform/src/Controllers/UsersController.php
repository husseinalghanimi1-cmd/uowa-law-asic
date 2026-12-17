<?php
declare(strict_types=1);

namespace Uowa\Controllers;

use Uowa\{Audit, Auth, Config, Db, Http, HttpError, Mailer, Passwords, Roles};

/** إدارة الحسابات (أدمن قسم ضمان الجودة فقط). */
final class UsersController
{
    public static function list(): array
    {
        Auth::require(Roles::ADMIN);
        $rows = Db::all('SELECT * FROM users ORDER BY CASE status WHEN \'pending\' THEN 0 ELSE 1 END, created_at DESC');
        $counts = [];
        foreach (Db::all("SELECT e.submitted_by AS uid, COUNT(*) AS n,
                                 SUM(CASE WHEN e.status='approved' THEN 1 ELSE 0 END) AS ok
                          FROM evidence e GROUP BY e.submitted_by") as $c) {
            $counts[(int) $c['uid']] = ['submitted' => (int) $c['n'], 'approved' => (int) $c['ok']];
        }
        return ['users' => array_map(function ($u) use ($counts) {
            $p = Auth::publicUser($u);
            $p['failed_logins'] = (int) $u['failed_logins'];
            $p['locked'] = $u['locked_until'] && strtotime($u['locked_until']) > time();
            $p['stats'] = $counts[(int) $u['id']] ?? ['submitted' => 0, 'approved' => 0];
            return $p;
        }, $rows), 'roles' => Roles::LABELS];
    }

    /** إنشاء حساب مباشرة من الأدمن: كلمة مرور مؤقتة تُغيَّر عند أول دخول. */
    public static function create(): array
    {
        $admin = Auth::require(Roles::ADMIN);
        $name  = Http::str('name', 120);
        $email = strtolower(Http::str('email', 190));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new HttpError(422, 'البريد غير صحيح.', ['field' => 'email']);
        if (Db::value('SELECT 1 FROM users WHERE email = ?', [$email])) throw new HttpError(409, 'البريد مسجل مسبقاً.', ['field' => 'email']);
        [$role, $unit] = self::roleUnit();
        $temp = self::tempPassword();
        $id = Db::insert('users', [
            'name'              => $name,
            'email'             => $email,
            'password_hash'     => Passwords::hash($temp),
            'role'              => $role,
            'unit_code'         => $unit,
            'title'             => Http::str('title', 120, false) ?: null,
            'status'            => 'active',
            'email_verified_at' => Db::now(),
            'must_change_pw'    => 1,
            'created_at'        => Db::now(),
            'updated_at'        => Db::now(),
        ]);
        Audit::log((int) $admin['id'], 'user.create', 'user', (string) $id, ['role' => $role, 'unit' => $unit]);
        $mailed = self::mailTemp($email, $name, $temp, 'أُنشئ لك حساب');
        return ['ok' => true, 'id' => $id, 'temp_password' => $temp, 'mailed' => $mailed];
    }

    public static function update(int $id): array
    {
        $admin = Auth::require(Roles::ADMIN);
        $u = Db::one('SELECT * FROM users WHERE id = ?', [$id]);
        if (!$u) throw new HttpError(404, 'الحساب غير موجود.');
        [$role, $unit] = self::roleUnit();
        $status = Http::str('status', 16, false) ?: $u['status'];
        if (!in_array($status, ['pending', 'active', 'suspended'], true)) throw new HttpError(422, 'الحالة غير صالحة.');
        if ((int) $u['id'] === (int) $admin['id'] && ($role !== Roles::ADMIN || $status !== 'active')) {
            throw new HttpError(422, 'لا يمكنك سحب صلاحية الأدمن من حسابك أو إيقافه.');
        }
        if ($status === 'active' && $u['email_verified_at'] === null) {
            throw new HttpError(422, 'لم يتحقق صاحب الحساب من بريده بعد.');
        }
        Db::run('UPDATE users SET role = ?, unit_code = ?, title = ?, status = ?, updated_at = ? WHERE id = ?',
            [$role, $unit, Http::str('title', 120, false) ?: $u['title'], $status, Db::now(), $id]);
        $action = $u['status'] === 'pending' && $status === 'active' ? 'user.approve' : 'user.update';
        Audit::log((int) $admin['id'], $action, 'user', (string) $id,
            ['from' => ['role' => $u['role'], 'unit' => $u['unit_code'], 'status' => $u['status']], 'to' => compact('role', 'unit', 'status')]);
        if ($action === 'user.approve') {
            Mailer::send($u['email'], 'تم تفعيل حسابك — منصة وارث للاعتماد المؤسسي',
                "السلام عليكم {$u['name']}،\n\nوافق قسم ضمان الجودة على حسابك بصفة: " . (Roles::LABELS[$role] ?? $role)
                . "\nيمكنك الدخول الآن: " . Config::get('app.base_url') . "\n\nقسم ضمان الجودة والأداء الجامعي");
        }
        return ['ok' => true];
    }

    public static function resetPassword(int $id): array
    {
        $admin = Auth::require(Roles::ADMIN);
        $u = Db::one('SELECT * FROM users WHERE id = ?', [$id]);
        if (!$u) throw new HttpError(404, 'الحساب غير موجود.');
        $temp = self::tempPassword();
        Db::run('UPDATE users SET password_hash = ?, must_change_pw = 1, failed_logins = 0, locked_until = NULL, updated_at = ? WHERE id = ?',
            [Passwords::hash($temp), Db::now(), $id]);
        Audit::log((int) $admin['id'], 'user.reset_password', 'user', (string) $id);
        $mailed = self::mailTemp($u['email'], $u['name'], $temp, 'أُعيد تعيين كلمة مرورك');
        return ['ok' => true, 'temp_password' => $temp, 'mailed' => $mailed];
    }

    public static function audit(): array
    {
        Auth::require(Roles::ADMIN);
        return ['items' => Db::all(
            'SELECT a.id, a.action, a.entity, a.entity_id, a.details, a.ip, a.created_at, u.name AS user_name, u.email AS user_email
             FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 300'
        )];
    }

    private static function roleUnit(): array
    {
        $role = Http::str('role', 16);
        if (!in_array($role, Roles::ALL, true)) throw new HttpError(422, 'الدور غير صالح.', ['field' => 'role']);
        $unit = Http::str('unit_code', 8, false) ?: null;
        if ($role === Roles::UNIT && !$unit) throw new HttpError(422, 'حساب الجهة يحتاج تحديد الجهة.', ['field' => 'unit_code']);
        if ($unit && !Db::value('SELECT 1 FROM units WHERE code = ?', [$unit])) throw new HttpError(422, 'الجهة غير موجودة.', ['field' => 'unit_code']);
        return [$role, $unit];
    }

    /** كلمة مرور مؤقتة قوية (14 حرفاً) تحقق السياسة. */
    private static function tempPassword(): string
    {
        $sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&*!?'];
        $chars = [];
        foreach ($sets as $s) $chars[] = $s[random_int(0, strlen($s) - 1)];
        $all = implode('', $sets);
        while (count($chars) < 14) $chars[] = $all[random_int(0, strlen($all) - 1)];
        for ($i = count($chars) - 1; $i > 0; $i--) { $j = random_int(0, $i); [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]]; }
        return implode('', $chars);
    }

    private static function mailTemp(string $email, string $name, string $temp, string $why): bool
    {
        try {
            Mailer::send($email, "{$why} — منصة وارث للاعتماد المؤسسي",
                "السلام عليكم {$name}،\n\n{$why} في منصة وارث للاعتماد المؤسسي.\nالرابط: " . Config::get('app.base_url')
                . "\nالبريد: {$email}\nكلمة المرور المؤقتة: {$temp}\nسيُطلب منك تغييرها عند أول دخول.\n\nقسم ضمان الجودة والأداء الجامعي");
            return true;
        } catch (\Throwable) {
            return false;
        }
    }
}
