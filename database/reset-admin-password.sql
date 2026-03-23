
USE skillhub;
UPDATE users SET password_hash = '$2a$10$q8c9he/2alrmeLNVYKVPvO.lak.vLTaQuuN/Wlo/A5exfUpee2qb2' WHERE username = 'admin';
SELECT id, username FROM users WHERE username = 'admin';
