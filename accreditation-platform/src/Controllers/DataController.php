<?php
declare(strict_types=1);

namespace Uowa\Controllers;

use Uowa\{Audit, Auth, Db, Http, HttpError, Roles};

/**
 * المؤشرات والمتطلبات والأدلة والإحصاءات.
 *
 * قاعدة المطابقة: لكل مؤشر عدد من المتطلبات (متطلب لكل جهة مسؤولة).
 * المتطلب مكتمل حين يكون له دليل معتمد واحد على الأقل.
 *   مطابق كلياً  (full)    = كل المتطلبات مكتملة
 *   مطابق جزئياً (partial) = بعضها مكتمل، أو فيها أدلة بانتظار المراجعة
 *   غير مطابق    (none)    = لا شيء
 */
final class DataController
{
    public static function units(): array
    {
        return ['units' => Db::all('SELECT code, name, kind, parent_code FROM units ORDER BY sort_order, code')];
    }

    /** نطاق رؤية المستخدم: الجهة تقتصر على متطلباتها. */
    private static function scope(array $u): array
    {
        if ($u['role'] !== Roles::UNIT) return ['', []];
        // القسم العلمي يرى متطلبات كليته أيضاً
        $parent = Db::value('SELECT parent_code FROM units WHERE code = ?', [$u['unit_code']]) ?: $u['unit_code'];
        return [' AND r.unit_code IN (?, ?) ', [$u['unit_code'], $parent]];
    }

    private static function evidenceFilter(array $u): string
    {
        return $u['role'] === Roles::AUDITOR ? " AND e.status = 'approved' " : '';
    }

    public static function indicators(): array
    {
        $u = Auth::require();
        [$w, $p] = self::scope($u);
        $rows = Db::all(
            "SELECT i.code, i.standard_no, i.standard_name, i.element_no, i.text, i.visit_verdict,
                    COUNT(DISTINCT r.id) AS req_total,
                    COUNT(DISTINCT CASE WHEN e.status = 'approved' THEN r.id END) AS req_done,
                    SUM(CASE WHEN e.status = 'pending' THEN 1 ELSE 0 END) AS ev_pending,
                    SUM(CASE WHEN e.status = 'returned' THEN 1 ELSE 0 END) AS ev_returned
             FROM indicators i
             JOIN requirements r ON r.indicator_code = i.code {$w}
             LEFT JOIN evidence e ON e.requirement_id = r.id
             GROUP BY i.code, i.standard_no, i.standard_name, i.element_no, i.text, i.visit_verdict
             ORDER BY i.standard_no, i.element_no, i.code",
            $p
        );
        return ['indicators' => array_map([self::class, 'withConformity'], $rows)];
    }

    public static function indicator(string $code): array
    {
        $u = Auth::require();
        $ind = Db::one('SELECT * FROM indicators WHERE code = ?', [$code]);
        if (!$ind) throw new HttpError(404, 'المؤشر غير موجود.');
        [$w, $p] = self::scope($u);
        $reqs = Db::all(
            "SELECT r.*, un.name AS unit_name FROM requirements r JOIN units un ON un.code = r.unit_code
             WHERE r.indicator_code = ? {$w} ORDER BY un.sort_order, un.code",
            array_merge([$code], $p)
        );
        $ef = self::evidenceFilter($u);
        foreach ($reqs as &$r) {
            $r['evidence'] = Db::all(
                "SELECT e.id, e.title, e.url, e.evidence_type, e.note, e.status, e.review_note, e.submitted_at, e.reviewed_at,
                        s.name AS submitted_by_name, v.name AS reviewed_by_name
                 FROM evidence e JOIN users s ON s.id = e.submitted_by LEFT JOIN users v ON v.id = e.reviewed_by
                 WHERE e.requirement_id = ? {$ef} ORDER BY e.submitted_at DESC",
                [$r['id']]
            );
            $r['done'] = (bool) array_filter($r['evidence'], fn ($e) => $e['status'] === 'approved');
            if ($u['role'] === Roles::AUDITOR) unset($r['note']);
        }
        if ($u['role'] === Roles::AUDITOR) unset($ind['gap']);
        return ['indicator' => $ind, 'requirements' => $reqs];
    }

    public static function submitEvidence(): array
    {
        $u = Auth::require(Roles::UNIT, Roles::ADMIN, Roles::QA);
        $reqId = (int) (Http::body()['requirement_id'] ?? 0);
        $req = Db::one('SELECT * FROM requirements WHERE id = ?', [$reqId]);
        if (!$req) throw new HttpError(404, 'المتطلب غير موجود.');
        $parent = $u['unit_code'] ? Db::value('SELECT parent_code FROM units WHERE code = ?', [$u['unit_code']]) : null;
        if ($u['role'] === Roles::UNIT && !in_array($req['unit_code'], array_filter([$u['unit_code'], $parent]), true)) {
            throw new HttpError(403, 'هذا المتطلب ليس من مسؤولية جهتك.');
        }
        $url = Http::str('url', 500);
        if (!filter_var($url, FILTER_VALIDATE_URL) || !preg_match('#^https://#i', $url)) {
            throw new HttpError(422, 'ضع رابطاً يبدأ بـ https (مثل رابط Google Drive).', ['field' => 'url']);
        }
        $type = Http::str('evidence_type', 16, false) ?: 'document';
        if (!in_array($type, ['document', 'link', 'supporting'], true)) $type = 'document';
        $id = Db::insert('evidence', [
            'requirement_id' => $reqId,
            'title'          => Http::str('title', 200),
            'url'            => $url,
            'evidence_type'  => $type,
            'note'           => Http::str('note', 1000, false) ?: null,
            'status'         => 'pending',
            'submitted_by'   => $u['id'],
            'submitted_at'   => Db::now(),
        ]);
        Audit::log((int) $u['id'], 'evidence.submit', 'evidence', (string) $id, ['indicator' => $req['indicator_code'], 'unit' => $req['unit_code']]);
        return ['ok' => true, 'id' => $id, 'message' => 'رُفع الدليل وهو بانتظار مراجعة قسم ضمان الجودة.'];
    }

    public static function reviewEvidence(int $id): array
    {
        $u = Auth::require(Roles::ADMIN, Roles::QA);
        $ev = Db::one('SELECT e.*, r.indicator_code, r.unit_code FROM evidence e JOIN requirements r ON r.id = e.requirement_id WHERE e.id = ?', [$id]);
        if (!$ev) throw new HttpError(404, 'الدليل غير موجود.');
        $decision = Http::str('decision', 16);
        if (!in_array($decision, ['approved', 'returned'], true)) throw new HttpError(422, 'القرار غير صالح.');
        $note = Http::str('review_note', 1000, $decision === 'returned');
        Db::run('UPDATE evidence SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?',
            [$decision, $note ?: null, $u['id'], Db::now(), $id]);
        Audit::log((int) $u['id'], 'evidence.' . $decision, 'evidence', (string) $id, ['indicator' => $ev['indicator_code'], 'unit' => $ev['unit_code']]);
        return ['ok' => true];
    }

    public static function deleteEvidence(int $id): array
    {
        $u = Auth::require(Roles::UNIT, Roles::ADMIN, Roles::QA);
        $ev = Db::one('SELECT * FROM evidence WHERE id = ?', [$id]);
        if (!$ev) throw new HttpError(404, 'الدليل غير موجود.');
        if ($ev['status'] === 'approved' && $u['role'] !== Roles::ADMIN) throw new HttpError(403, 'لا يُحذف دليل معتمد إلا من الأدمن.');
        if ($u['role'] === Roles::UNIT && (int) $ev['submitted_by'] !== (int) $u['id']) throw new HttpError(403, 'تحذف الأدلة التي رفعتها فقط.');
        Db::run('DELETE FROM evidence WHERE id = ?', [$id]);
        Audit::log((int) $u['id'], 'evidence.delete', 'evidence', (string) $id);
        return ['ok' => true];
    }

    /** طابور المراجعة لفريق الجودة. */
    public static function queue(): array
    {
        Auth::require(Roles::ADMIN, Roles::QA);
        return ['items' => Db::all(
            "SELECT e.id, e.title, e.url, e.evidence_type, e.note, e.submitted_at, r.indicator_code, r.required_text, r.criterion,
                    un.name AS unit_name, r.unit_code, s.name AS submitted_by_name
             FROM evidence e JOIN requirements r ON r.id = e.requirement_id JOIN units un ON un.code = r.unit_code
             JOIN users s ON s.id = e.submitted_by
             WHERE e.status = 'pending' ORDER BY e.submitted_at"
        )];
    }

    public static function stats(): array
    {
        $u = Auth::require();
        [$w, $p] = self::scope($u);
        $inds = array_map([self::class, 'withConformity'], Db::all(
            "SELECT i.code, i.standard_no, i.standard_name,
                    COUNT(DISTINCT r.id) AS req_total,
                    COUNT(DISTINCT CASE WHEN e.status = 'approved' THEN r.id END) AS req_done,
                    SUM(CASE WHEN e.status = 'pending' THEN 1 ELSE 0 END) AS ev_pending,
                    SUM(CASE WHEN e.status = 'returned' THEN 1 ELSE 0 END) AS ev_returned
             FROM indicators i JOIN requirements r ON r.indicator_code = i.code {$w}
             LEFT JOIN evidence e ON e.requirement_id = r.id
             GROUP BY i.code, i.standard_no, i.standard_name",
            $p
        ));
        $conf = ['full' => 0, 'partial' => 0, 'none' => 0];
        $std = [];
        $reqT = 0; $reqD = 0;
        foreach ($inds as $i) {
            $conf[$i['conformity']]++;
            $k = (int) $i['standard_no'];
            $std[$k] ??= ['no' => $k, 'name' => $i['standard_name'], 'total' => 0, 'done' => 0, 'indicators' => 0];
            $std[$k]['total'] += (int) $i['req_total'];
            $std[$k]['done']  += (int) $i['req_done'];
            $std[$k]['indicators']++;
            $reqT += (int) $i['req_total']; $reqD += (int) $i['req_done'];
        }
        ksort($std);

        $ev = Db::one(
            "SELECT COUNT(*) AS total,
                    SUM(CASE WHEN e.status='approved' THEN 1 ELSE 0 END) AS approved,
                    SUM(CASE WHEN e.status='pending' THEN 1 ELSE 0 END) AS pending,
                    SUM(CASE WHEN e.status='returned' THEN 1 ELSE 0 END) AS returned
             FROM evidence e JOIN requirements r ON r.id = e.requirement_id WHERE 1=1 {$w}",
            $p
        );
        // الأدلة المرفوعة يومياً خلال 30 يوماً
        $days = [];
        for ($d = 29; $d >= 0; $d--) $days[date('Y-m-d', strtotime("-{$d} day"))] = 0;
        foreach (Db::all("SELECT e.submitted_at FROM evidence e JOIN requirements r ON r.id = e.requirement_id
                          WHERE e.submitted_at >= ? {$w}", array_merge([date('Y-m-d', strtotime('-29 day'))], $p)) as $r) {
            $k = substr($r['submitted_at'], 0, 10);
            if (isset($days[$k])) $days[$k]++;
        }
        $units = Db::all(
            "SELECT un.code, un.name, un.kind, COUNT(DISTINCT r.id) AS total,
                    COUNT(DISTINCT CASE WHEN e.status='approved' THEN r.id END) AS done,
                    SUM(CASE WHEN e.status='pending' THEN 1 ELSE 0 END) AS pending
             FROM units un JOIN requirements r ON r.unit_code = un.code {$w}
             LEFT JOIN evidence e ON e.requirement_id = r.id
             GROUP BY un.code, un.name, un.kind ORDER BY un.code",
            $p
        );
        $users = Roles::seesAll($u['role']) ? Db::one(
            "SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active,
                    SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending FROM users"
        ) : null;

        return [
            'conformity'   => $conf,
            'overall_pct'  => $reqT ? round(100 * $reqD / $reqT, 1) : 0,
            'requirements' => ['total' => $reqT, 'done' => $reqD],
            'evidence'     => array_map('intval', $ev ?: []),
            'standards'    => array_values($std),
            'timeline'     => array_map(fn ($k, $v) => ['date' => $k, 'count' => $v], array_keys($days), $days),
            'units'        => $units,
            'users'        => $users ? array_map('intval', $users) : null,
            'indicators'   => count($inds),
        ];
    }

    /** آخر النشاطات (بلا عناوين IP). الجهة ترى نشاط جهتها فقط. */
    public static function activity(): array
    {
        $u = Auth::require();
        if ($u['role'] === Roles::AUDITOR) return ['items' => []];
        $parent = $u['unit_code'] ? (Db::value('SELECT parent_code FROM units WHERE code = ?', [$u['unit_code']]) ?: $u['unit_code']) : null;
        $rows = Db::all(
            "SELECT a.id, a.action, a.entity, a.entity_id, a.details, a.created_at, us.name AS user_name, us.unit_code
             FROM audit_log a LEFT JOIN users us ON us.id = a.user_id
             WHERE a.action LIKE 'evidence.%' OR a.action IN ('user.register','user.approve')
             ORDER BY a.id DESC LIMIT 60"
        );
        $out = [];
        foreach ($rows as $r) {
            $d = $r['details'] ? json_decode($r['details'], true) : [];
            if ($u['role'] === Roles::UNIT && !in_array($d['unit'] ?? null, [$u['unit_code'], $parent], true)) continue;
            $out[] = ['action' => $r['action'], 'user' => $r['user_name'], 'indicator' => $d['indicator'] ?? null,
                      'unit' => $d['unit'] ?? null, 'at' => $r['created_at']];
            if (count($out) >= 20) break;
        }
        return ['items' => $out];
    }

    public static function withConformity(array $r): array
    {
        $t = (int) $r['req_total']; $d = (int) $r['req_done'];
        $r['pct'] = $t ? round(100 * $d / $t) : 0;
        $r['conformity'] = $t && $d === $t ? 'full' : (($d > 0 || (int) ($r['ev_pending'] ?? 0) > 0) ? 'partial' : 'none');
        return $r;
    }
}
