-- SUPABASE SCHEMA FOR SINGING JUDGMENT SYSTEM
-- Copy and run this in your Supabase SQL Editor

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'singer',
  "registerDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "isBanned" BOOLEAN DEFAULT FALSE,
  country TEXT,
  "redeemedCoins" INTEGER DEFAULT 0,
  "paymentDetails" TEXT,
  "profilePic" TEXT,
  gender TEXT,
  "deviceId" TEXT,
  "isOnline" BOOLEAN DEFAULT FALSE,
  "isOfficial" BOOLEAN DEFAULT FALSE,
  "markingHistory" JSONB DEFAULT '[]'::JSONB
);

-- 2. Events Table
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  "limit" INTEGER DEFAULT 100,
  date TIMESTAMP WITH TIME ZONE,
  "durationDays" INTEGER DEFAULT 1,
  category TEXT,
  status TEXT DEFAULT 'upcoming',
  participants JSONB DEFAULT '[]'::JSONB,
  "pendingParticipants" JSONB DEFAULT '[]'::JSONB,
  "dailyStartTime" TEXT,
  "currentRound" TEXT
);

-- 3. Assignments Table
CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  "singerId" TEXT,
  "judgeId" TEXT,
  status TEXT DEFAULT 'pending',
  score FLOAT,
  comment TEXT,
  "assignDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "gradeDate" TIMESTAMP WITH TIME ZONE,
  round TEXT
);

-- 4. Payout Requests Table
CREATE TABLE IF NOT EXISTS payout_requests (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  amount INTEGER,
  status TEXT DEFAULT 'pending',
  "requestDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "processedDate" TIMESTAMP WITH TIME ZONE,
  method TEXT
);

-- 5. Help Requests Table
CREATE TABLE IF NOT EXISTS help_requests (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  subject TEXT,
  message TEXT,
  status TEXT DEFAULT 'open',
  "requestDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "replyMessage" TEXT
);

-- 6. Reports Table
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  "reporterId" TEXT,
  "reportedId" TEXT,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  "reportDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Allow all (Development)
CREATE POLICY "Public Access" ON users FOR ALL USING (true);
CREATE POLICY "Public Access" ON events FOR ALL USING (true);
CREATE POLICY "Public Access" ON assignments FOR ALL USING (true);
CREATE POLICY "Public Access" ON payout_requests FOR ALL USING (true);
CREATE POLICY "Public Access" ON help_requests FOR ALL USING (true);
CREATE POLICY "Public Access" ON reports FOR ALL USING (true);

-- Insert Initial Admin (if not exists)
INSERT INTO users (id, name, password, role, "isBanned")
VALUES ('ADMIN001', 'Admin', 'admin123', 'admin', false)
ON CONFLICT (id) DO NOTHING;
