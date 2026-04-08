CREATE DATABASE IF NOT EXISTS db_pkbm;
USE db_pkbm;

CREATE TABLE IF NOT EXISTS registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  program ENUM('A', 'B', 'C') NOT NULL,
  last_education VARCHAR(80) NOT NULL,
  birth_date DATE NOT NULL,
  address TEXT NOT NULL,
  supporting_data TEXT NULL,
  account_email VARCHAR(190) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
