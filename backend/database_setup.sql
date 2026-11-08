CREATE DATABASE fetchback
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'fetchback_user'@'localhost'
  IDENTIFIED BY 'change_this_password';

GRANT ALL PRIVILEGES ON fetchback.*
  TO 'fetchback_user'@'localhost';

FLUSH PRIVILEGES;