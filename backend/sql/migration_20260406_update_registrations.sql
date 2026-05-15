USE db_pkbm;

SET @db_name = DATABASE();

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE registrations ADD COLUMN last_education VARCHAR(80) NULL AFTER program',
    'SELECT ''skip last_education'''
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'registrations'
    AND COLUMN_NAME = 'last_education'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE registrations ADD COLUMN birth_date DATE NULL AFTER last_education',
    'SELECT ''skip birth_date'''
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'registrations'
    AND COLUMN_NAME = 'birth_date'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE registrations ADD COLUMN address TEXT NULL AFTER birth_date',
    'SELECT ''skip address'''
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'registrations'
    AND COLUMN_NAME = 'address'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE registrations ADD COLUMN supporting_data TEXT NULL AFTER address',
    'SELECT ''skip supporting_data'''
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'registrations'
    AND COLUMN_NAME = 'supporting_data'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE registrations ADD COLUMN account_email VARCHAR(190) NULL AFTER supporting_data',
    'SELECT ''skip account_email'''
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'registrations'
    AND COLUMN_NAME = 'account_email'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE registrations
SET
  last_education = COALESCE(last_education, '-'),
  birth_date = COALESCE(birth_date, CURDATE()),
  address = COALESCE(address, '-')
WHERE
  last_education IS NULL
  OR birth_date IS NULL
  OR address IS NULL;

ALTER TABLE registrations
  MODIFY COLUMN last_education VARCHAR(80) NOT NULL,
  MODIFY COLUMN birth_date DATE NOT NULL,
  MODIFY COLUMN address TEXT NOT NULL;
