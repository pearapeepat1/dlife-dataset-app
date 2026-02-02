DROP TABLE IF EXISTS submissions;
DROP TABLE IF EXISTS words;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone_number TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user', -- 'user' or 'admin'
  created_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, -- English internal name
  title_th TEXT NOT NULL, -- Thai Display Name
  icon TEXT,
  total_words INTEGER DEFAULT 0,
  created_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  word_text TEXT NOT NULL, -- English/Internal key
  word_th TEXT NOT NULL, -- Thai Display Name
  example_video_url TEXT,
  target_quota INTEGER DEFAULT 10,
  created_at INTEGER DEFAULT (unixepoch()),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL, -- Changed from TEXT to INTEGER to reference users table
  r2_object_key TEXT NOT NULL,
  r2_video_url TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  duration REAL,
  feedback TEXT, -- Admin feedback in Thai
  created_at INTEGER DEFAULT (unixepoch()),
  FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed Data (Thai Localization)
INSERT INTO users (phone_number, name, role) VALUES 
('0000000000', 'Admin', 'admin'),
('0812345678', 'ผู้ใช้ทดสอบ', 'user');

INSERT INTO categories (name, title_th, icon) VALUES 
('Daily Life', 'หมวดชีวิตประจำวัน', 'sun'), 
('Hospital', 'หมวดโรงพยาบาล', 'activity'),
('Emergency', 'หมวดฉุกเฉิน', 'alert-circle');

INSERT INTO words (category_id, word_text, word_th, target_quota) VALUES 
(1, 'Hello', 'สวัสดี', 50), 
(1, 'Thank you', 'ขอบคุณ', 50),
(1, 'Sorry', 'ขอโทษ', 50),
(1, 'Eat', 'กินข้าว', 50),
(2, 'Doctor', 'หมอ', 30), 
(2, 'Nurse', 'พยาบาล', 30),
(2, 'Pain', 'เจ็บ/ปวด', 30),
(3, 'Help', 'ช่วยด้วย', 20),
(3, 'Ambulance', 'รถพยาบาล', 20);

INSERT INTO categories (name, title_th, icon) VALUES 
('Food', 'หมวดอาหาร', 'utensils');

INSERT INTO words (category_id, word_text, word_th, target_quota) VALUES 
(4, 'Rice', 'ข้าว', 50);

