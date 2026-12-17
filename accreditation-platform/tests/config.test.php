<?php
return [
  'app' => ['name' => 'test', 'base_url' => 'http://127.0.0.1:8090', 'env' => 'development', 'timezone' => 'Asia/Baghdad'],
  'db' => ['dsn' => 'sqlite:' . __DIR__ . '/../storage/test.sqlite', 'user' => '', 'password' => ''],
  'security' => ['allowed_email_domains' => ['uowa.edu.iq'], 'session_name' => 'uowa_acc_sid', 'session_idle_minutes' => 30,
    'login_max_attempts' => 5, 'login_lock_minutes' => 15, 'otp_minutes' => 10, 'otp_max_attempts' => 5, 'password_min_length' => 10],
  'mail' => ['driver' => 'log', 'from' => 'qa@uowa.edu.iq', 'from_name' => 'QA'],
];
