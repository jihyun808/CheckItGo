import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(__dirname, "../../data.db");
const db = new Database(DB_PATH);

// WAL mode for better concurrent read performance
db.pragma("journal_mode = WAL");

// ── Schema ──
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    email       TEXT UNIQUE NOT NULL,
    password    TEXT NOT NULL,
    created_at  TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT NOT NULL,
    book_isbn   TEXT NOT NULL,
    comment     TEXT NOT NULL,
    created_at  TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// ── Users ──

export interface UserRow {
  id: string;
  email: string;
  password: string;
}

const insertUser = db.prepare(
  "INSERT INTO users (id, email, password) VALUES (?, ?, ?)"
);

const findUserByEmail = db.prepare(
  "SELECT id, email, password FROM users WHERE email = ?"
);

const countUsers = db.prepare("SELECT COUNT(*) as cnt FROM users");

export function createUser(email: string, passwordHash: string): UserRow {
  const count = (countUsers.get() as { cnt: number }).cnt;
  const id = `u-${String(count + 1).padStart(3, "0")}`;
  insertUser.run(id, email, passwordHash);
  return { id, email, password: passwordHash };
}

export function getUserByEmail(email: string): UserRow | undefined {
  return findUserByEmail.get(email) as UserRow | undefined;
}

// ── Reviews ──

export interface ReviewRow {
  id: number;
  user_id: string;
  book_isbn: string;
  comment: string;
  created_at: string;
}

const insertReview = db.prepare(
  "INSERT INTO reviews (user_id, book_isbn, comment) VALUES (?, ?, ?)"
);

const getReviewsByUser = db.prepare(
  "SELECT * FROM reviews WHERE user_id = ? ORDER BY created_at DESC LIMIT 10"
);

export function createReview(
  userId: string,
  bookIsbn: string,
  comment: string
): void {
  insertReview.run(userId, bookIsbn, comment);
}

export function getRecentReviews(userId: string): ReviewRow[] {
  return getReviewsByUser.all(userId) as ReviewRow[];
}

export default db;
