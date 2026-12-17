#!/usr/bin/env bash
# اختبار شامل سريع للواجهة البرمجية على SQLite محلياً
set -u
cd "$(dirname "$0")/.."
export UOWA_CONFIG="$PWD/tests/config.test.php"
rm -f storage/test.sqlite storage/mail.log
TEMP=$(php database/seed.php --admin-email=qa@uowa.edu.iq --admin-name="أدمن" | sed -n 's/^Temporary password[^:]*: //p')
php -S 127.0.0.1:8090 tests/dev-router.php >/tmp/php-dev.log 2>&1 & SRV=$!; trap 'kill $SRV' EXIT; sleep 1
B=http://127.0.0.1:8090/api; PASS=0; FAIL=0
ok(){ if [ "$1" = "$2" ]; then PASS=$((PASS+1)); echo "  ✓ $3"; else FAIL=$((FAIL+1)); echo "  ✗ $3 (got $1, want $2) ${4:-}"; fi; }
req(){ # jar method path body -> sets CODE, OUT
  local jar=$1 m=$2 p=$3 d=${4:-}; local tok; tok=$(cat "$jar.tok" 2>/dev/null)
  OUT=$(curl -s -b "$jar" -c "$jar" -X "$m" -H 'Content-Type: application/json' -H "X-CSRF-Token: $tok" ${d:+--data "$d"} -w '\n%{http_code}' "$B/$p")
  CODE=${OUT##*$'\n'}; OUT=${OUT%$'\n'*}; }
csrf(){ req "$1" GET auth/csrf; echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["csrf"];' > "$1.tok"; }
J=$(mktemp -d)
otp(){ awk -v e="$1" '/^\[.*To: /{cur=index($0,"To: " e " ")>0} cur && match($0,/: [0-9]{6}$/){c=substr($0,RSTART+2,6)} END{print c}' storage/mail.log; }

echo "— الأمان الأساسي"
req $J/a POST auth/login '{"email":"qa@uowa.edu.iq","password":"x"}'; ok $CODE 419 "طلب بلا رمز CSRF يُرفض"
csrf $J/a
req $J/a POST auth/login '{"email":"qa@uowa.edu.iq","password":"Wrong#Pass12"}'; ok $CODE 401 "كلمة مرور خاطئة"
req $J/a GET stats; ok $CODE 401 "الإحصاءات تحتاج دخولاً"

echo "— الأدمن: الدخول وتغيير كلمة المرور المؤقتة"
req $J/a POST auth/login "{\"email\":\"qa@uowa.edu.iq\",\"password\":\"$TEMP\"}"; ok $CODE 200 "دخول الأدمن"
echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["csrf"];' > $J/a.tok
req $J/a GET stats; ok $CODE 428 "يُطلب تغيير كلمة المرور المؤقتة أولاً"
req $J/a POST auth/change-password "{\"current_password\":\"$TEMP\",\"password\":\"weak\"}"; ok $CODE 422 "رفض كلمة مرور ضعيفة"
req $J/a POST auth/change-password "{\"current_password\":\"$TEMP\",\"password\":\"Qa-Warith#2026x\"}"; ok $CODE 200 "تغيير كلمة المرور" "$OUT"
echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["csrf"];' > $J/a.tok
req $J/a GET stats; ok $CODE 200 "الإحصاءات بعد التغيير"

echo "— التسجيل الذاتي والتحقق والموافقة"
csrf $J/u
req $J/u POST auth/register '{"name":"د. سارة","email":"sara@gmail.com","password":"Strong#Pass99","unit_code":"ME"}'; ok $CODE 422 "رفض بريد خارج الجامعة"
req $J/u POST auth/register '{"name":"د. سارة علي","email":"sara.ali@uowa.edu.iq","password":"Strong#Pass99","unit_code":"ME","title":"مسؤولة شعبة الجودة"}'; ok $CODE 200 "تسجيل ذاتي"
req $J/u POST auth/login '{"email":"sara.ali@uowa.edu.iq","password":"Strong#Pass99"}'; ok $CODE 403 "لا دخول قبل التحقق"
req $J/u POST auth/verify '{"email":"sara.ali@uowa.edu.iq","code":"000000"}'; ok $CODE 422 "رمز تحقق خاطئ"
CODEOTP=$(otp sara.ali@uowa.edu.iq)
req $J/u POST auth/verify "{\"email\":\"sara.ali@uowa.edu.iq\",\"code\":\"$CODEOTP\"}"; ok $CODE 200 "تحقق بالرمز"
req $J/u POST auth/login '{"email":"sara.ali@uowa.edu.iq","password":"Strong#Pass99"}'; ok $CODE 403 "بانتظار موافقة الأدمن"
req $J/a GET users; ok $CODE 200 "قائمة المستخدمين"
UID2=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); foreach($j["users"] as $u) if($u["email"]==="sara.ali@uowa.edu.iq") echo $u["id"];')
req $J/a PATCH users/$UID2 '{"role":"unit","unit_code":"ME","status":"active"}'; ok $CODE 200 "موافقة الأدمن"
req $J/u POST auth/login '{"email":"sara.ali@uowa.edu.iq","password":"Strong#Pass99"}'; ok $CODE 200 "دخول الجهة"
echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["csrf"];' > $J/u.tok

echo "— الأدلة وصلاحيات الجهة"
req $J/u GET indicators; ok $CODE 200 "مؤشرات الجهة"
N=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo count($j["indicators"]);'); echo "    (ترى $N مؤشراً)"
req $J/u GET indicators/1-1-3; RID=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["requirements"][0]["id"]." ".count($j["requirements"]);'); ok "${RID#* }" 1 "الجهة ترى متطلبها فقط"
RID=${RID% *}
OTHER=$(UOWA_CONFIG=$UOWA_CONFIG php -r 'require "src/bootstrap.php"; echo Uowa\Db::value("SELECT id FROM requirements WHERE unit_code=\"DE\" LIMIT 1");')
req $J/u POST evidence "{\"requirement_id\":$OTHER,\"title\":\"x\",\"url\":\"https://drive.google.com/x\"}"; ok $CODE 403 "منع الرفع لجهة أخرى"
req $J/u POST evidence "{\"requirement_id\":$RID,\"title\":\"x\",\"url\":\"javascript:alert(1)\"}"; ok $CODE 422 "رفض رابط غير https"
req $J/u POST evidence "{\"requirement_id\":$RID,\"title\":\"استمارات سوق العمل (3 جهات)\",\"url\":\"https://drive.google.com/drive/folders/abc\"}"; ok $CODE 200 "رفع دليل"
EID=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["id"];')
req $J/u POST evidence/$EID/review '{"decision":"approved"}'; ok $CODE 403 "الجهة لا تعتمد أدلتها"
req $J/u GET users; ok $CODE 403 "الجهة لا ترى إدارة الحسابات"
req $J/a GET review-queue; ok $CODE 200 "طابور المراجعة"
req $J/a POST evidence/$EID/review '{"decision":"returned"}'; ok $CODE 422 "الإعادة تحتاج سبباً"
req $J/a POST evidence/$EID/review '{"decision":"approved"}'; ok $CODE 200 "اعتماد الدليل"

echo "— المدقق: اطلاع فقط"
req $J/a POST users '{"name":"مدقق خارجي","email":"auditor@uowa.edu.iq","role":"auditor"}'; ok $CODE 200 "إنشاء حساب مدقق"
AT=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["temp_password"];')
csrf $J/d; req $J/d POST auth/login "{\"email\":\"auditor@uowa.edu.iq\",\"password\":\"$AT\"}"; echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["csrf"];' > $J/d.tok
req $J/d POST auth/change-password "{\"current_password\":\"$AT\",\"password\":\"Audit-Check#77\"}"; echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo $j["csrf"];' > $J/d.tok
req $J/d GET indicators/1-1-3; ok $CODE 200 "المدقق يقرأ المؤشر"
G=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo isset($j["indicator"]["gap"])?"leak":"hidden";'); ok $G hidden "الملاحظات الداخلية مخفية عن المدقق"
req $J/d POST evidence "{\"requirement_id\":$RID,\"title\":\"x\",\"url\":\"https://a.b\"}"; ok $CODE 403 "المدقق لا يرفع"

echo "— قفل الحساب بعد محاولات خاطئة"
csrf $J/x; for i in 1 2 3 4 5; do req $J/x POST auth/login '{"email":"sara.ali@uowa.edu.iq","password":"Bad#Guess123"}'; done
req $J/x POST auth/login '{"email":"sara.ali@uowa.edu.iq","password":"Strong#Pass99"}'; ok $CODE 423 "الحساب يُقفل مؤقتاً"
req $J/a GET audit; C=$(echo "$OUT" | php -r '$j=json_decode(stream_get_contents(STDIN),true); echo count($j["items"])>10?"yes":"no";'); ok $C yes "سجل التدقيق يعمل"
echo; echo "النتيجة: $PASS نجح، $FAIL فشل"; [ $FAIL -eq 0 ]
