# دليل النشر لمركز الحاسبة

الهدف: تشغيل المنصة على نطاق فرعي للجامعة، مثل `accreditation.uowa.edu.iq`.

## المتطلبات

- PHP 8.1 أو أحدث مع الإضافات: `pdo_mysql`، `mbstring`، `openssl`، `json` (و`sodium` أو دعم Argon2 في PHP لتشفير كلمات المرور).
- MySQL 8 أو MariaDB 10.6+.
- Apache مع `mod_rewrite` و`mod_headers`، أو Nginx مع PHP-FPM (المثال في `deploy/nginx.conf`).
- شهادة HTTPS للنطاق (إلزامية: كعكة الجلسة لا تُرسل إلا عبر HTTPS في الإنتاج).

## الخطوات

1. **ارفع المجلد كاملاً** خارج جذر الويب، مثلاً `/var/www/uowa-accreditation-platform`.
2. **اجعل جذر الموقع (DocumentRoot) هو `public/` فقط.** بقية المجلدات يجب ألا تكون قابلة للوصول من الويب؛ في كل منها `.htaccess` يمنع الوصول احتياطاً.
3. **أنشئ قاعدة البيانات والمستخدم:**
   ```sql
   CREATE DATABASE uowa_accreditation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'uowa_acc'@'localhost' IDENTIFIED BY 'كلمة-مرور-قوية';
   GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX ON uowa_accreditation.* TO 'uowa_acc'@'localhost';
   ```
4. **الإعدادات:** انسخ `config/config.example.php` إلى `config/config.php` وعدّل:
   - `app.base_url` إلى الرابط النهائي.
   - `db` ببيانات القاعدة.
   - `mail`: بريد `qa@uowa.edu.iq` عبر SMTP. إذا كان البريد على Google Workspace فاستعمل **كلمة مرور تطبيق** (App Password) لا كلمة مرور الحساب.
   - اجعل صلاحية الملف `640` ومالكه مستخدم خادم الويب.
5. **التهيئة (مرة واحدة):**
   ```bash
   php database/seed.php --admin-email=qa@uowa.edu.iq --admin-name="م.د. علي عبدالزهرة هادي"
   ```
   يُنشئ الجداول ويحمّل المؤشرات والمتطلبات والجهات، ثم ينشئ حساب الأدمن ويطبع كلمة مرور مؤقتة **مرة واحدة**. تُسلَّم لصاحب الحساب، ويغيّرها عند أول دخول. إعادة التشغيل آمنة ولا تكرر البيانات.
6. **الصلاحيات:** مجلد `storage/` قابل للكتابة لمستخدم خادم الويب، وبقية الملفات للقراءة فقط.
7. **الفحص بعد النشر:**
   - `https://النطاق/` تظهر شاشة الدخول.
   - `https://النطاق/api/auth/csrf` يعيد JSON.
   - `https://النطاق/config/config.php` و`/src/` و`/database/` تعيد 403 أو 404.
   - سجّل حساباً تجريبياً ببريد جامعي وتأكد من وصول رمز التحقق.

## النسخ الاحتياطي

نسخة يومية من قاعدة البيانات تكفي (الأدلة نفسها روابط Google Drive وليست ملفات على الخادم):
```bash
mysqldump --single-transaction uowa_accreditation | gzip > /backup/uowa_acc_$(date +%F).sql.gz
```

## التحديث

استبدل الملفات عدا `config/config.php` و`storage/`، ثم شغّل `php database/seed.php` لتحميل أي مؤشرات أو متطلبات جديدة.
