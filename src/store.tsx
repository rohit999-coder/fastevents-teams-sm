import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { get, set } from 'idb-keyval';
import { User, Assignment, PayoutRequest, HelpRequest, Event, BannedDevice, Banner, Report, MarkingHistoryEntry, RankingHistoryEntry } from './types';
import { supabase } from './lib/supabase';

interface StoreContextType {
  users: User[];
  assignments: Assignment[];
  payoutRequests: PayoutRequest[];
  helpRequests: HelpRequest[];
  events: Event[];
  banners: Banner[];
  reports: Report[];
  rankingHistory: RankingHistoryEntry[];
  bannedCountries: string[];
  bannedWithdrawalCountries: string[];
  bannedDevices: BannedDevice[];
  currentUser: User | null;
  theme: 'light' | 'dark';
  profileBackground: string | null;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>;
  setPayoutRequests: React.Dispatch<React.SetStateAction<PayoutRequest[]>>;
  setHelpRequests: React.Dispatch<React.SetStateAction<HelpRequest[]>>;
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>;
  setBanners: React.Dispatch<React.SetStateAction<Banner[]>>;
  setReports: React.Dispatch<React.SetStateAction<Report[]>>;
  setRankingHistory: React.Dispatch<React.SetStateAction<RankingHistoryEntry[]>>;
  setBannedCountries: React.Dispatch<React.SetStateAction<string[]>>;
  setBannedWithdrawalCountries: React.Dispatch<React.SetStateAction<string[]>>;
  setBannedDevices: React.Dispatch<React.SetStateAction<BannedDevice[]>>;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  setProfileBackground: React.Dispatch<React.SetStateAction<string | null>>;
  toggleTheme: () => void;
  logout: () => void;
  getDeviceId: () => string;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const INITIAL_ADMIN: User = {
  id: 'ADMIN001',
  name: 'Admin',
  password: 'admin123',
  role: 'admin',
  registerDate: new Date().toISOString(),
  isBanned: false,
};

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([]);
  const [helpRequests, setHelpRequests] = useState<HelpRequest[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [rankingHistory, setRankingHistory] = useState<RankingHistoryEntry[]>([]);
  const [bannedCountries, setBannedCountries] = useState<string[]>([]);
  const [bannedWithdrawalCountries, setBannedWithdrawalCountries] = useState<string[]>([]);
  const [bannedDevices, setBannedDevices] = useState<BannedDevice[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('sjs_currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('sjs_theme');
    return (saved as 'light' | 'dark') || 'light';
  });

  const [profileBackground, setProfileBackground] = useState<string | null>(null);

  // Load data from Supabase or fallback to LocalStorage
  useEffect(() => {
    const loadData = async () => {
      // 1. Load from Supabase (if tables exist)
      try {
        const { data: userData } = await supabase.from('users').select('*');
        if (userData && userData.length > 0) setUsers(userData);
        else {
          const savedUsers = localStorage.getItem('sjs_users');
          setUsers(savedUsers ? JSON.parse(savedUsers) : [INITIAL_ADMIN]);
        }

        const { data: eventData } = await supabase.from('events').select('*');
        if (eventData) setEvents(eventData);
        else {
          const savedEvents = localStorage.getItem('sjs_events');
          setEvents(savedEvents ? JSON.parse(savedEvents) : []);
        }

        const { data: assignmentData } = await supabase.from('assignments').select('*');
        if (assignmentData) setAssignments(assignmentData);

        const { data: payoutData } = await supabase.from('payout_requests').select('*');
        if (payoutData) setPayoutRequests(payoutData);

        const { data: helpData } = await supabase.from('help_requests').select('*');
        if (helpData) setHelpRequests(helpData);

        const { data: reportData } = await supabase.from('reports').select('*');
        if (reportData) setReports(reportData);

        // Fallback checks for LocalStorage if Supabase returned nothing for core entities
        if (!userData || userData.length === 0) {
          const savedUsers = localStorage.getItem('sjs_users');
          setUsers(savedUsers ? JSON.parse(savedUsers) : [INITIAL_ADMIN]);
        }

        if (!eventData || eventData.length === 0) {
          const savedEvents = localStorage.getItem('sjs_events');
          setEvents(savedEvents ? JSON.parse(savedEvents) : []);
        }

        // Add other non-SQL entities from LocalStorage/IndexedDB
        const savedBanners = await get('sjs_banners');
        if (savedBanners) setBanners(savedBanners);

        const savedBannedDevices = localStorage.getItem('sjs_banned_devices');
        if (savedBannedDevices) setBannedDevices(JSON.parse(savedBannedDevices));

        const savedStats = localStorage.getItem('sjs_ranking_history');
        if (savedStats) setRankingHistory(JSON.parse(savedStats));

        const savedBannedCountries = localStorage.getItem('sjs_banned_countries');
        if (savedBannedCountries) setBannedCountries(JSON.parse(savedBannedCountries));

        const savedBannedWithdrawalCountries = localStorage.getItem('sjs_banned_withdrawal_countries');
        if (savedBannedWithdrawalCountries) setBannedWithdrawalCountries(JSON.parse(savedBannedWithdrawalCountries));
        
      } catch (error) {
        console.warn('Supabase fetch failed, using local storage fallback', error);
        const savedUsers = localStorage.getItem('sjs_users');
        setUsers(savedUsers ? JSON.parse(savedUsers) : [INITIAL_ADMIN]);
        const savedEvents = localStorage.getItem('sjs_events');
        setEvents(savedEvents ? JSON.parse(savedEvents) : []);
      }
    };

    loadData();

    // Subscribe to real-time changes
    const userChannel = supabase.channel('users_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, (payload) => {
        if (payload.eventType === 'INSERT') setUsers(prev => [...prev.filter(u => u.id !== payload.new.id), payload.new as User]);
        if (payload.eventType === 'UPDATE') setUsers(prev => prev.map(u => u.id === payload.new.id ? payload.new as User : u));
        if (payload.eventType === 'DELETE') setUsers(prev => prev.filter(u => u.id !== payload.old.id));
      }).subscribe();

    const eventChannel = supabase.channel('events_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, (payload) => {
        if (payload.eventType === 'INSERT') setEvents(prev => [...prev.filter(e => e.id !== payload.new.id), payload.new as Event]);
        if (payload.eventType === 'UPDATE') setEvents(prev => prev.map(e => e.id === payload.new.id ? payload.new as Event : e));
        if (payload.eventType === 'DELETE') setEvents(prev => prev.filter(e => e.id !== payload.old.id));
      }).subscribe();

    const assignmentChannel = supabase.channel('assignments_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, (payload) => {
        if (payload.eventType === 'INSERT') setAssignments(prev => [...prev.filter(a => a.id !== payload.new.id), payload.new as Assignment]);
        if (payload.eventType === 'UPDATE') setAssignments(prev => prev.map(a => a.id === payload.new.id ? payload.new as Assignment : a));
        if (payload.eventType === 'DELETE') setAssignments(prev => prev.filter(a => a.id !== payload.old.id));
      }).subscribe();

    return () => {
      supabase.removeChannel(userChannel);
      supabase.removeChannel(eventChannel);
      supabase.removeChannel(assignmentChannel);
    };
  }, []);

  // Sync to Supabase helper
  const syncToSupabase = async (table: string, data: any) => {
    try {
      if (Array.isArray(data)) {
        if (data.length === 0) return;
        await supabase.from(table).upsert(data);
      } else {
        await supabase.from(table).upsert(data);
      }
    } catch (error) {
      console.error(`Sync to ${table} failed`, error);
    }
  };

  // Persist state to LocalStorage and Sync to Supabase
  useEffect(() => {
    localStorage.setItem('sjs_users', JSON.stringify(users));
    if (users.length > 0) syncToSupabase('users', users);
  }, [users]);

  useEffect(() => {
    localStorage.setItem('sjs_events', JSON.stringify(events));
    if (events.length > 0) syncToSupabase('events', events);
  }, [events]);

  useEffect(() => {
    localStorage.setItem('sjs_assignments', JSON.stringify(assignments));
    if (assignments.length > 0) syncToSupabase('assignments', assignments);
  }, [assignments]);

  useEffect(() => {
    localStorage.setItem('sjs_payout_requests', JSON.stringify(payoutRequests));
    if (payoutRequests.length > 0) syncToSupabase('payout_requests', payoutRequests);
  }, [payoutRequests]);

  useEffect(() => {
    localStorage.setItem('sjs_help_requests', JSON.stringify(helpRequests));
    if (helpRequests.length > 0) syncToSupabase('help_requests', helpRequests);
  }, [helpRequests]);

  useEffect(() => {
    localStorage.setItem('sjs_reports', JSON.stringify(reports));
    if (reports.length > 0) syncToSupabase('reports', reports);
  }, [reports]);

  useEffect(() => {
    localStorage.setItem('sjs_currentUser', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('sjs_theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');
  const logout = () => setCurrentUser(null);

  const getDeviceId = () => {
    let id = localStorage.getItem('sjs_deviceId');
    if (!id) {
      id = 'DEV-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now();
      localStorage.setItem('sjs_deviceId', id);
    }
    return id;
  };

  return (
    <StoreContext.Provider value={{ 
      users, 
      assignments, 
      payoutRequests, 
      helpRequests,
      events,
      banners,
      reports,
      rankingHistory,
      bannedCountries, 
      bannedWithdrawalCountries,
      bannedDevices,
      currentUser, 
      theme, 
      profileBackground,
      setUsers, 
      setAssignments, 
      setPayoutRequests, 
      setHelpRequests,
      setEvents,
      setBanners,
      setReports,
      setRankingHistory,
      setBannedCountries, 
      setBannedWithdrawalCountries,
      setBannedDevices,
      setCurrentUser, 
      setProfileBackground,
      toggleTheme, 
      logout,
      getDeviceId
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
