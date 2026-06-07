'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bug, Trophy, Star, Shield, Zap, Mail, CheckCircle, XCircle,
  Camera, Video, LogOut, Lock, Award, TrendingUp, Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase';
import { cn, calculatePoints } from '@/lib/utils';
import type { Profile, BugReport, LeaderboardEntry } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

// ─── Shared UI ────────────────────────────────────────────────────────────────
const Btn = ({ className, variant = 'primary', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) => (
  <button className={cn(
    'px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed',
    variant === 'primary' && 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
    variant === 'secondary' && 'bg-white text-gray-900 hover:bg-gray-50 border border-gray-200 shadow-sm',
    variant === 'ghost' && 'hover:bg-gray-100 text-gray-600',
    className
  )} {...props} />
);

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden', className)}>{children}</div>
);

const Pill = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', className)}>{children}</span>
);

const BADGES_META = [
  { id: 'first_bug', name: 'First Bug', icon: <Bug className="w-4 h-4" />, color: 'bg-blue-100 text-blue-600' },
  { id: '10_bugs', name: '10 Approved', icon: <CheckCircle className="w-4 h-4" />, color: 'bg-green-100 text-green-600' },
  { id: '50_bugs', name: '50 Approved', icon: <Trophy className="w-4 h-4" />, color: 'bg-yellow-100 text-yellow-600' },
  { id: 'critical_hunter', name: 'Critical Hunter', icon: <Zap className="w-4 h-4" />, color: 'bg-red-100 text-red-600' },
  { id: 'beta_tester', name: 'Beta Tester', icon: <Shield className="w-4 h-4" />, color: 'bg-purple-100 text-purple-600' },
];

// ─── Dashboard ────────────────────────────────────────────────────────────────
function DashboardView({ profile, reports }: { profile: Profile; reports: BugReport[] }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Points', value: profile.points, icon: <Star className="w-6 h-6 text-indigo-600" />, bg: 'bg-indigo-100' },
          { label: 'Approved Bugs', value: profile.approved_bugs, icon: <CheckCircle className="w-6 h-6 text-green-600" />, bg: 'bg-green-100' },
          { label: 'Badges Earned', value: profile.badges.length, icon: <Award className="w-6 h-6 text-purple-600" />, bg: 'bg-purple-100' },
        ].map((s) => (
          <Card key={s.label} className="p-6 flex items-center gap-4">
            <div className={cn('p-3 rounded-xl', s.bg)}>{s.icon}</div>
            <div><p className="text-sm text-gray-500">{s.label}</p><p className="text-2xl font-bold">{s.value}</p></div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4">Recent Activity</h3>
          {reports.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Bug className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No bug reports yet. Start hunting!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={cn('w-2 h-2 rounded-full flex-shrink-0', r.status === 'approved' ? 'bg-green-500' : r.status === 'rejected' ? 'bg-red-500' : 'bg-yellow-500')} />
                    <span className="text-sm font-medium truncate max-w-[160px]">{r.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">+{r.points_earned} pts</span>
                    <Pill className={cn(r.status === 'approved' ? 'bg-green-100 text-green-700' : r.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700')}>
                      {r.status}
                    </Pill>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4">Achievements</h3>
          <div className="grid grid-cols-2 gap-3">
            {BADGES_META.map((b) => {
              const has = profile.badges.includes(b.id);
              return (
                <div key={b.id} className={cn('flex items-center gap-3 p-3 rounded-lg border transition-all', has ? 'bg-white border-gray-200 shadow-sm' : 'bg-gray-50 border-transparent opacity-40 grayscale')}>
                  <div className={cn('p-2 rounded-lg', b.color)}>{b.icon}</div>
                  <span className="text-xs font-medium">{b.name}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}

// ─── Report Bug ───────────────────────────────────────────────────────────────
function ReportBugView({ profile, onReported }: { profile: Profile; onReported: () => void }) {
  const [severity, setSeverity] = useState<'valid' | 'high' | 'critical'>('valid');
  const [hasScreenshot, setHasScreenshot] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [hasClearSteps, setHasClearSteps] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const points = calculatePoints(severity, hasScreenshot, hasVideo, hasClearSteps);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setLoading(true); setError('');
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-bug`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title, description, severity, hasScreenshot, hasVideo, hasClearSteps }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Submit failed'); }

      setSuccess(true);
      setTitle(''); setDescription(''); setSeverity('valid');
      setHasScreenshot(false); setHasVideo(false); setHasClearSteps(false);
      onReported();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <Card className="p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-2">Submit Bug Report</h2>
          <p className="text-gray-500">Found something broken? Report it and earn points.</p>
        </div>

        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 text-green-700">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span className="font-medium">Report submitted! It will be reviewed shortly.</span>
          </div>
        )}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bug Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="e.g., Login button not responding" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all h-32 resize-none"
              placeholder="Describe the issue in detail..." required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Severity Level</label>
            <div className="grid grid-cols-3 gap-4">
              {[
                { id: 'valid', label: 'Valid Bug', pts: '+10', color: 'bg-blue-50 border-blue-200 text-blue-700' },
                { id: 'high', label: 'High Severity', pts: '+20', color: 'bg-orange-50 border-orange-200 text-orange-700' },
                { id: 'critical', label: 'Critical', pts: '+50', color: 'bg-red-50 border-red-200 text-red-700' },
              ].map((lv) => (
                <button key={lv.id} type="button" onClick={() => setSeverity(lv.id as 'valid' | 'high' | 'critical')}
                  className={cn('p-4 rounded-xl border-2 text-center transition-all',
                    severity === lv.id ? lv.color + ' ring-2 ring-offset-2 ring-indigo-500' : 'border-gray-200 hover:border-gray-300')}>
                  <div className="font-bold text-sm">{lv.label}</div>
                  <div className="text-sm opacity-80">{lv.pts}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Attachments & Details</label>
            <div className="space-y-3">
              {[
                { label: 'Attach Screenshot', icon: <Camera className="w-5 h-5" />, state: hasScreenshot, set: setHasScreenshot, pts: '+5' },
                { label: 'Attach Video', icon: <Video className="w-5 h-5" />, state: hasVideo, set: setHasVideo, pts: '+10' },
                { label: 'Clear Reproduction Steps', icon: <CheckCircle className="w-5 h-5" />, state: hasClearSteps, set: setHasClearSteps, pts: '+5' },
              ].map((item) => (
                <button key={item.label} type="button" onClick={() => item.set(!item.state)}
                  className={cn('w-full flex items-center justify-between p-4 rounded-xl border transition-all',
                    item.state ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'border-gray-200 hover:bg-gray-50')}>
                  <div className="flex items-center gap-3">{item.icon}<span className="font-medium">{item.label}</span></div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold">{item.pts}</span>
                    <div className={cn('w-6 h-6 rounded-full border-2 flex items-center justify-center', item.state ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300')}>
                      {item.state && <CheckCircle className="w-4 h-4 text-white" />}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Potential Reward: <span className="text-indigo-600 font-bold text-lg">{points} Points</span>
            </div>
            <Btn type="submit" disabled={loading} className="px-8">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : 'Submit Report'}
            </Btn>
          </div>
        </form>
      </Card>
    </motion.div>
  );
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────
function LeaderboardView({ data, userId }: { data: LeaderboardEntry[]; userId: string }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
          <div><h2 className="text-xl font-bold">Leaderboard</h2><p className="text-sm text-gray-500">Top bug hunters</p></div>
          <Trophy className="w-8 h-8 text-yellow-500" />
        </div>
        <div className="divide-y divide-gray-100">
          {data.length === 0 && (
            <div className="p-12 text-center text-gray-400">
              <Trophy className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No hunters yet — be the first!</p>
            </div>
          )}
          {data.map((entry) => (
            <div key={entry.id} className={cn('flex items-center p-4 transition-colors', entry.id === userId ? 'bg-indigo-50/50' : 'hover:bg-gray-50')}>
              <div className={cn('w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm mr-4',
                entry.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                entry.rank === 2 ? 'bg-gray-200 text-gray-700' :
                entry.rank === 3 ? 'bg-orange-100 text-orange-700' : 'text-gray-400')}>
                {entry.rank}
              </div>
              <div className="flex-1">
                <div className="font-medium flex items-center gap-2">
                  {entry.name}
                  {entry.id === userId && <Pill className="bg-indigo-100 text-indigo-700">You</Pill>}
                </div>
                <div className="text-xs text-gray-500">{entry.approved_bugs} bugs</div>
              </div>
              <div className="font-bold text-indigo-600">{entry.points} pts</div>
            </div>
          ))}
        </div>
      </Card>
    </motion.div>
  );
}

// ─── Beta Application ─────────────────────────────────────────────────────────
function BetaView({ profile, onUpgraded }: { profile: Profile; onUpgraded: () => void }) {
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState('');
  const isBeta = profile.role === 'beta_tester';
  const isEligible = profile.approved_bugs >= 10;

  const handleApply = async () => {
    setLoading(true); setError('');
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');
      const res = await fetch(`${SUPABASE_URL}/functions/v1/apply-beta`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Apply failed'); }
      setApplied(true);
      setTimeout(() => onUpgraded(), 1500);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-2xl mx-auto">
      <Card className="p-8 text-center">
        <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Shield className="w-10 h-10 text-purple-600" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Beta Tester Program</h2>
        <p className="text-gray-500 mb-8">
          {isBeta ? 'You are an official Beta Tester! Enjoy your exclusive privileges.' : 'Unlock access to internal builds and early features.'}
        </p>

        {!isBeta && (
          <div className="bg-gray-50 rounded-xl p-6 mb-8 text-left">
            <h3 className="font-bold mb-4 flex items-center gap-2"><CheckCircle className="w-5 h-5 text-indigo-600" /> Eligibility</h3>
            {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
            <ul className="space-y-3">
              {[
                { label: '10 Approved Bug Reports', met: profile.approved_bugs >= 10, current: `${profile.approved_bugs}/10` },
                { label: 'Positive Contribution History', met: true, current: 'Met' },
                { label: 'No Spam Reports', met: true, current: 'Met' },
              ].map((req, i) => (
                <li key={i} className="flex items-center justify-between text-sm">
                  <span className={req.met ? 'text-gray-900' : 'text-gray-400'}>{req.label}</span>
                  <span className={cn('font-medium', req.met ? 'text-green-600' : 'text-gray-400')}>{req.current}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isBeta ? (
          <div className="space-y-4">
            <div className="p-4 bg-purple-50 text-purple-700 rounded-lg flex items-center justify-center gap-2">
              <Star className="w-5 h-5 fill-current" /><span className="font-bold">Beta Tester Status Active</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-left">
              {['Internal Build Access', 'Priority Support', 'Special Recognition', 'Early Feature Access'].map((perk, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />{perk}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Btn onClick={handleApply} disabled={!isEligible || loading || applied} className="w-full py-4 text-lg">
            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Applying...</> :
             applied ? <><CheckCircle className="w-5 h-5" /> Application Submitted!</> :
             !isEligible ? <><Lock className="w-5 h-5" /> Locked — Need {10 - profile.approved_bugs} More Bugs</> :
             'Apply for Beta Tester'}
          </Btn>
        )}
      </Card>
    </motion.div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function FindsBugApp() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reports, setReports] = useState<BugReport[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'report' | 'leaderboard' | 'apply'>('dashboard');
  const [showWelcome, setShowWelcome] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const supabase = createClient();

  const fetchProfile = useCallback(async (userId: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) setProfile(data);
  }, [supabase]);

  const fetchReports = useCallback(async (userId: string) => {
    const { data } = await supabase.from('bug_reports').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (data) setReports(data);
  }, [supabase]);

  const fetchLeaderboard = useCallback(async () => {
    const { data } = await supabase.from('leaderboard').select('*').limit(20);
    if (data) setLeaderboard(data);
  }, [supabase]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (session?.user) {
        fetchProfile(session.user.id);
        fetchReports(session.user.id);
        fetchLeaderboard();
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        if (event === 'SIGNED_IN') setShowWelcome(true);
        fetchProfile(session.user.id);
        fetchReports(session.user.id);
        fetchLeaderboard();
      } else {
        setProfile(null); setReports([]); setLeaderboard([]);
      }
    });
    return () => subscription.unsubscribe();
  }, [fetchProfile, fetchReports, fetchLeaderboard, supabase.auth]);

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined },
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setActiveTab('dashboard');
    setTimeout(() => setShowWelcome(false), 0);
  };

  const refreshData = () => {
    if (user) { fetchProfile(user.id); fetchReports(user.id); fetchLeaderboard(); }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Nav */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-2 rounded-lg"><Bug className="w-6 h-6 text-white" /></div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                FindsBug
              </span>
            </div>
            <div className="flex items-center gap-4">
              {user && profile ? (
                <>
                  <div className="hidden md:flex items-center gap-2 bg-gray-100 rounded-full pl-1 pr-3 py-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.id}`} alt="avatar" className="w-8 h-8 rounded-full bg-white" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold leading-none">{profile.name}</span>
                      <span className="text-[10px] text-gray-500 leading-none mt-0.5">{profile.points} pts</span>
                    </div>
                  </div>
                  <Btn variant="ghost" onClick={handleLogout} className="text-gray-500"><LogOut className="w-5 h-5" /></Btn>
                </>
              ) : (
                <Btn onClick={handleLogin}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-4 h-4" alt="Google" />
                  Continue with Google
                </Btn>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user || !profile ? (
          // Landing
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-8">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4">
              <h1 className="text-5xl font-extrabold tracking-tight">
                Hunt Bugs. <span className="text-indigo-600">Earn Rewards.</span>
              </h1>
              <p className="text-xl text-gray-500 max-w-2xl mx-auto">
                Join the community-driven testing platform. Report bugs, unlock achievements, and become a Beta Tester.
              </p>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <Btn onClick={handleLogin} className="mt-4 px-8 py-3 text-base">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
                  Get Started with Google
                </Btn>
              </motion.div>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl mt-12">
              {[
                { icon: <Bug className="w-8 h-8 text-indigo-600" />, title: 'Report Bugs', desc: 'Submit detailed reports and earn points for quality findings.' },
                { icon: <Trophy className="w-8 h-8 text-yellow-500" />, title: 'Climb the Ranks', desc: 'Compete with testers and rise through the monthly leaderboard.' },
                { icon: <Shield className="w-8 h-8 text-purple-600" />, title: 'Become Beta', desc: 'Unlock early access and exclusive tester privileges.' },
              ].map((f, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 + 0.4 }}>
                  <Card className="p-6 hover:shadow-md transition-shadow">
                    <div className="bg-gray-50 w-16 h-16 rounded-2xl flex items-center justify-center mb-4">{f.icon}</div>
                    <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                    <p className="text-gray-500">{f.desc}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-3 space-y-6">
              <Card className="p-4">
                <div className="flex items-center gap-4 mb-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.id}`} alt="avatar" className="w-16 h-16 rounded-full bg-gray-100" />
                  <div>
                    <h2 className="font-bold text-lg leading-tight">{profile.name}</h2>
                    <Pill className={profile.role === 'beta_tester' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}>
                      {profile.role === 'beta_tester' ? 'Beta Tester' : 'Tester'}
                    </Pill>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-500">Points</span>
                      <span className="font-bold text-indigo-600">{profile.points}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-indigo-600 h-2 rounded-full transition-all duration-500" style={{ width: `${Math.min((profile.points / 500) * 100, 100)}%` }} />
                    </div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-500">Approved Bugs</span>
                      <span className="font-bold text-green-600">{profile.approved_bugs}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-green-500 h-2 rounded-full transition-all duration-500" style={{ width: `${Math.min((profile.approved_bugs / 10) * 100, 100)}%` }} />
                    </div>
                    {profile.approved_bugs < 10 && (
                      <p className="text-xs text-gray-400 mt-2">{10 - profile.approved_bugs} more to unlock Beta</p>
                    )}
                  </div>
                </div>
              </Card>

              <div className="space-y-1">
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: <TrendingUp className="w-4 h-4" /> },
                  { id: 'report', label: 'Report Bug', icon: <Bug className="w-4 h-4" /> },
                  { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
                  { id: 'apply', label: 'Beta Program', icon: <Shield className="w-4 h-4" /> },
                ].map((item) => (
                  <button key={item.id} onClick={() => setActiveTab(item.id as typeof activeTab)}
                    className={cn('w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                      activeTab === item.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100')}>
                    {item.icon}{item.label}
                    {item.id === 'apply' && profile.approved_bugs >= 10 && profile.role !== 'beta_tester' && (
                      <span className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Panel */}
            <div className="lg:col-span-9">
              <AnimatePresence mode="wait">
                {activeTab === 'dashboard' && <DashboardView key="d" profile={profile} reports={reports} />}
                {activeTab === 'report' && <ReportBugView key="r" profile={profile} onReported={refreshData} />}
                {activeTab === 'leaderboard' && <LeaderboardView key="l" data={leaderboard} userId={user.id} />}
                {activeTab === 'apply' && <BetaView key="a" profile={profile} onUpgraded={refreshData} />}
              </AnimatePresence>
            </div>
          </div>
        )}
      </main>

      {/* Welcome Toast */}
      <AnimatePresence>
        {showWelcome && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }} className="fixed bottom-8 left-1/2 w-full max-w-md z-50">
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-gray-500" /><span className="font-semibold text-gray-700">Welcome Message</span>
                </div>
                <button onClick={() => setShowWelcome(false)} className="text-gray-400 hover:text-gray-600"><XCircle className="w-5 h-5" /></button>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                    <Bug className="w-6 h-6 text-indigo-600" />
                  </div>
                  <div><h4 className="font-bold text-gray-900">FindsBug Team</h4><p className="text-xs text-gray-500">hello@findsbug.com</p></div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Welcome to FindsBug! 🎉</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Your journey as a bug hunter officially starts today. Submit quality reports, climb the leaderboard, and unlock your Beta Tester badge.
                </p>
                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                  <Btn variant="ghost" className="text-xs" onClick={() => setShowWelcome(false)}>Dismiss</Btn>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
