CREATE DATABASE IF NOT EXISTS fetchback
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fetchback;

CREATE TABLE IF NOT EXISTS notices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(80) NOT NULL,
    status VARCHAR(10) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description VARCHAR(500) NOT NULL,
    location VARCHAR(100) NOT NULL,
    incidentDate DATE NOT NULL,
    contactPhone VARCHAR(10) NOT NULL,
    image MEDIUMTEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS notice_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(80) NOT NULL,
    status VARCHAR(10) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description VARCHAR(500) NOT NULL,
    location VARCHAR(100) NOT NULL,
    incidentDate DATE NOT NULL,
    contactPhone VARCHAR(10) NOT NULL,
    image MEDIUMTEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
