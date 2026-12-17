<?php
/**
 * انسخ هذا الملف إلى config/config.php وعدّل القيم.
 * Copy to config/config.php and edit. Never commit config.php.
 */
return [
    'app' => [
        'name'        => 'منصة وارث للاعتماد المؤسسي',
        'base_url'    => 'https://accreditation.uowa.edu.iq',   // الرابط النهائي على دومين الجامعة
        'env'         => 'production',                           // production | development
        'timezone'    => 'Asia/Baghdad',
    ],
    'db' => [
        'dsn'      => 'mysql:host=localhost;dbname=uowa_accreditation;charset=utf8mb4',
        'user'     => 'uowa_acc',
        'password' => 'CHANGE_ME',
    ],
    'security' => [
        // التسجيل الذاتي مسموح لهذه النطاقات فقط
        'allowed_email_domains' => ['uowa.edu.iq'],
        'session_name'          => 'uowa_acc_sid',
        'session_idle_minutes'  => 30,
        'login_max_attempts'    => 5,     // محاولات فاشلة قبل القفل المؤقت
        'login_lock_minutes'    => 15,
        'otp_minutes'           => 10,    // صلاحية رمز التحقق
        'otp_max_attempts'      => 5,
        'password_min_length'   => 10,
    ],
    'mail' => [
        // smtp: يرسل عبر خادم البريد | log: يكتب الرسائل في storage/mail.log (للتجربة فقط)
        'driver'     => 'smtp',
        'host'       => 'smtp.gmail.com',
        'port'       => 587,
        'encryption' => 'tls',
        'username'   => 'qa@uowa.edu.iq',
        'password'   => 'APP_PASSWORD',
        'from'       => 'qa@uowa.edu.iq',
        'from_name'  => 'قسم ضمان الجودة والأداء الجامعي',
    ],
];
