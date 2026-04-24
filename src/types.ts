export type Role = 'admin' | 'singer' | 'judge';

export interface BannedDevice {
  deviceId: string;
  userId?: string;
  userName?: string;
  timestamp: string;
}

export interface MarkingHistoryEntry {
  eventId: string;
  eventName: string;
  date: string;
  totalScore: number;
  breakdown: {
    judgeId: string;
    judgeName: string;
    score: number;
    comment: string | null;
    round?: string;
    singerName?: string;
    assignmentId?: string;
  }[];
}

export interface RankingHistoryEntry {
  eventId: string;
  eventName: string;
  date: string;
  topSingers: {
    userId: string;
    name: string;
    score: number;
    profilePic?: string;
    rank: number;
  }[];
}

export interface User {
  id: string;
  name: string;
  password: string;
  role: Role;
  registerDate: string;
  isBanned: boolean;
  country?: string;
  redeemedCoins?: number;
  paymentDetails?: string;
  profilePic?: string;
  gender?: 'male' | 'female';
  deviceId?: string;
  isOnline?: boolean;
  isOfficial?: boolean;
  markingHistory?: MarkingHistoryEntry[];
}

export interface PayoutRequest {
  id: string;
  judgeId: string;
  amount: number;
  paymentDetails: string;
  requestDate: string;
  status: 'pending' | 'paid';
  paidDate?: string;
}

export interface Assignment {
  id: string;
  singerId: string;
  judgeId: string;
  status: 'pending' | 'graded';
  score: number | null;
  comment: string | null;
  assignDate: string;
  gradeDate: string | null;
  round?: string;
}

export interface HelpRequest {
  id: string;
  userId: string;
  message: string;
  date: string;
  status: 'pending' | 'resolved';
}

export interface Report {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
  targetType: string;
  targetId: string;
}

export interface EventParticipant {
  userId: string;
  songTitle: string;
  joinedAt: string;
}

export interface PendingJoinRequest {
  userId: string;
  otp: string;
  expiresAt: string; // ISO string
  songTitle: string;
}

export interface Event {
  id: string;
  name: string;
  description: string;
  limit: number;
  date: string;
  durationDays: number;
  category: string;
  status: 'upcoming' | 'live' | 'ended';
  participants: EventParticipant[];
  pendingParticipants?: PendingJoinRequest[];
  dailyStartTime?: string; // HH:mm format
  currentRound?: string;
}

export interface Banner {
  id: string;
  imageUrl: string;
  title: string;
  link?: string;
  createdAt: string;
}
