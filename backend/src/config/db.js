import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "db_pkbm",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function closeDbPool() {
  await pool.end();
}

export async function checkDbConnection() {
  const connection = await pool.getConnection();
  connection.release();
}

export async function ensureRegistrationSchema() {
  const [tableRows] = await pool.query("SHOW TABLES LIKE 'registrations'");
  if (!tableRows.length) {
    return;
  }

  const [emailColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'email'"
  );

  if (!emailColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN email VARCHAR(190) NULL AFTER full_name"
    );
  }

  const [phoneColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'phone'"
  );
  if (!phoneColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN phone VARCHAR(30) NULL AFTER email"
    );
  } else if (phoneColumnRows[0].Null === "NO") {
    await pool.query("ALTER TABLE registrations MODIFY phone VARCHAR(30) NULL");
  }

  const [statusColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'status'"
  );
  if (!statusColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending' AFTER program"
    );
  }

  const [notesColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'notes'"
  );
  if (!notesColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN notes TEXT NULL AFTER status"
    );
  }

  const [lastEducationColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'last_education'"
  );
  if (!lastEducationColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN last_education VARCHAR(80) NULL AFTER program"
    );
  }

  const [birthDateColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'birth_date'"
  );
  if (!birthDateColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN birth_date DATE NULL AFTER last_education"
    );
  }

  const [addressColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'address'"
  );
  if (!addressColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN address TEXT NULL AFTER birth_date"
    );
  }

  const [supportingDataColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'supporting_data'"
  );
  if (!supportingDataColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN supporting_data TEXT NULL AFTER address"
    );
  }

  const [accountEmailColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'account_email'"
  );
  if (!accountEmailColumnRows.length) {
    await pool.query(
      "ALTER TABLE registrations ADD COLUMN account_email VARCHAR(190) NULL AFTER supporting_data"
    );
  }

  const [messageColumnRows] = await pool.query(
    "SHOW COLUMNS FROM registrations LIKE 'message'"
  );
  if (messageColumnRows.length) {
    await pool.query("ALTER TABLE registrations DROP COLUMN message");
  }

  const [uniqueEmailIndexRows] = await pool.query(
    "SHOW INDEX FROM registrations WHERE Column_name = 'email' AND Non_unique = 0 AND Key_name <> 'PRIMARY'"
  );

  const uniqueEmailIndexNames = [
    ...new Set(uniqueEmailIndexRows.map((row) => row.Key_name))
  ];

  for (const indexName of uniqueEmailIndexNames) {
    if (!/^[A-Za-z0-9_]+$/.test(indexName)) {
      console.warn(
        `Lewati penghapusan index email karena nama index tidak aman: ${indexName}`
      );
      continue;
    }

    try {
      await pool.query(`ALTER TABLE registrations DROP INDEX \`${indexName}\``);
    } catch (error) {
      console.warn(
        `Gagal menghapus unique index email (${indexName}):`,
        error.message
      );
    }
  }

  await pool.query(
    `UPDATE registrations
     SET
       last_education = COALESCE(last_education, '-'),
       birth_date = COALESCE(birth_date, CURDATE()),
       address = COALESCE(address, '-')
     WHERE
       last_education IS NULL
       OR birth_date IS NULL
       OR address IS NULL`
  );

  await pool.query(
    `ALTER TABLE registrations
      MODIFY last_education VARCHAR(80) NOT NULL,
      MODIFY birth_date DATE NOT NULL,
      MODIFY address TEXT NOT NULL`
  );
}

export async function ensureUserSchema() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(150) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      email VARCHAR(190) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_users_email (email)
    )`
  );

  const [fullNameColumnRows] = await pool.query(
    "SHOW COLUMNS FROM users LIKE 'full_name'"
  );
  if (!fullNameColumnRows.length) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN full_name VARCHAR(150) NOT NULL AFTER id"
    );
  }

  const [phoneColumnRows] = await pool.query("SHOW COLUMNS FROM users LIKE 'phone'");
  if (!phoneColumnRows.length) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN phone VARCHAR(30) NOT NULL AFTER full_name"
    );
  }

  const [emailColumnRows] = await pool.query("SHOW COLUMNS FROM users LIKE 'email'");
  if (!emailColumnRows.length) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN email VARCHAR(190) NOT NULL AFTER phone"
    );
  }

  const [passwordHashColumnRows] = await pool.query(
    "SHOW COLUMNS FROM users LIKE 'password_hash'"
  );
  if (!passwordHashColumnRows.length) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL AFTER email"
    );
  }

  const [createdAtColumnRows] = await pool.query(
    "SHOW COLUMNS FROM users LIKE 'created_at'"
  );
  if (!createdAtColumnRows.length) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
    );
  }

  const [updatedAtColumnRows] = await pool.query(
    "SHOW COLUMNS FROM users LIKE 'updated_at'"
  );
  if (!updatedAtColumnRows.length) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
    );
  }

  const [emailUniqueIndexRows] = await pool.query(
    "SHOW INDEX FROM users WHERE Column_name = 'email' AND Non_unique = 0 AND Key_name <> 'PRIMARY'"
  );
  const hasEmailUniqueIndex = emailUniqueIndexRows.length > 0;
  if (!hasEmailUniqueIndex) {
    await pool.query("ALTER TABLE users ADD UNIQUE KEY uq_users_email (email)");
  }
}

export default pool;
