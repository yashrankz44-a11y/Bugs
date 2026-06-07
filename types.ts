export type UserRole = 'tester' | 'beta_tester';

export interface Profile {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: UserRole;
  points: number;
  approved_bugs: number;
  badges: string[];
  created_at: string;
}

export interface BugReport {
  id: string;
  user_id: string;
  title: string;
  description: string;
  severity: 'valid' | 'high' | 'critical';
  has_screenshot: boolean;
  has_video: boolean;
  has_clear_steps: boolean;
  status: 'pending' | 'approved' | 'rejected';
  points_earned: number;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  points: number;
  approved_bugs: number;
  avatar_url: string | null;
  rank: number;
  isUser?: boolean;
}
