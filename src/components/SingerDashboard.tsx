import React, { useState, useEffect } from 'react';
import { useStore } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Clock, CheckCircle2, AlertTriangle, User as UserIcon, Hash, X, ChevronDown, Search, Users, Trophy, Crown, Info, Calendar, ArrowRight, CheckCircle, ShieldAlert } from 'lucide-react';
import { User, Event, Banner, Report, RankingHistoryEntry } from '../types';
import OfficialDashboard from './OfficialDashboard';
import BannerCarousel from './BannerCarousel';
import ReportModal from './ReportModal';

export default function SingerDashboard() {
  const { currentUser, assignments, users, profileBackground, helpRequests, setHelpRequests, events, setEvents, banners, reports, setReports, rankingHistory } = useStore();
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [showFullUsersModal, setShowFullUsersModal] = useState(false);
  const [showRankingModal, setShowRankingModal] = useState(false);
  const [modalSearch, setModalSearch] = useState('');
  const [modalFilter, setModalFilter] = useState<'all' | 'singer' | 'judge'>('all');
  const [isOfficialMode, setIsOfficialMode] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showEventList, setShowEventList] = useState(false);
  const [eventFilter, setEventFilter] = useState<'all' | 'upcoming' | 'live' | 'ended'>('all');
  
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');
  const [joiningEventId, setJoiningEventId] = useState<string | null>(null);
  const [joiningSongTitle, setJoiningSongTitle] = useState('');
  const [userOtpInputs, setUserOtpInputs] = useState<{[key: string]: string}>({});
  const [otpErrors, setOtpErrors] = useState<{[key: string]: string}>({});
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [viewingParticipantsEventId, setViewingParticipantsEventId] = useState<string | null>(null);
  const [showEventRankingId, setShowEventRankingId] = useState<string | null>(null);
  const [selectedHistoryEventId, setSelectedHistoryEventId] = useState<string | null>(null);
  const [showRankingHistoryModal, setShowRankingHistoryModal] = useState(false);
  const [selectedRankingHistoryId, setSelectedRankingHistoryId] = useState<string | null>(null);
  
  const [reportConfig, setReportConfig] = useState<{
    isOpen: boolean;
    targetType: string;
    targetId: string;
    reportedUserId: string;
  }>({
    isOpen: false,
    targetType: '',
    targetId: '',
    reportedUserId: ''
  });

  const openReport = (targetType: string, targetId: string, reportedUserId: string) => {
    setReportConfig({
      isOpen: true,
      targetType,
      targetId,
      reportedUserId
    });
  };
  
  const pendingEventRequest = events.find(e => e.pendingParticipants?.some(p => p.userId === currentUser.id));
  const myPendingRequest = pendingEventRequest?.pendingParticipants?.find(p => p.userId === currentUser?.id);

  useEffect(() => {
    if (!myPendingRequest?.expiresAt) {
      setTimeLeft('');
      return;
    }

    const timer = setInterval(() => {
      const now = new Date().getTime();
      const expiry = new Date(myPendingRequest.expiresAt).getTime();
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeLeft('Expired');
        clearInterval(timer);
      } else {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [myPendingRequest?.expiresAt]);

  if (!currentUser) return null;

  const handleHelpRequest = () => {
    if (!helpMessage.trim()) {
      setAlertMessage('कृपया अपना संदेश लिखें।');
      return;
    }
    if (currentUser) {
      const newRequest = {
        id: `HR${Date.now()}`,
        userId: currentUser.id,
        message: helpMessage,
        date: new Date().toISOString(),
        status: 'pending' as const
      };
      setHelpRequests([...helpRequests, newRequest]);
      setHelpMessage('');
      setShowHelpModal(false);
      setAlertMessage('आपकी रिक्वेस्ट एडमिन को भेज दी गई है।');
    }
  };

  const handleJoinEvent = (eventId: string) => {
    if (!currentUser) return;
    
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    if (event.participants.some(p => p.userId === currentUser.id)) {
      setAlertMessage('आप पहले ही इस इवेंट में शामिल हो चुके हैं। (You have already joined this event.)');
      return;
    }

    if (event.participants.length >= event.limit) {
      setAlertMessage('यह इवेंट फुल हो चुका है। (This event is full.)');
      return;
    }

    setJoiningEventId(eventId);
    setJoiningSongTitle('');
  };

  const confirmJoinEvent = () => {
    if (!joiningEventId || !currentUser) return;
    
    if (!joiningSongTitle.trim()) {
      setAlertMessage('गाना टाइटल जरूरी है! (Song title is required!)');
      return;
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes from now

    const pendingRequest = {
      userId: currentUser.id,
      otp,
      expiresAt,
      songTitle: joiningSongTitle.trim()
    };

    const updatedEvents = events.map(e => 
      e.id === joiningEventId ? { 
        ...e, 
        pendingParticipants: [...(e.pendingParticipants || []), pendingRequest] 
      } : e
    );
    
    setEvents(updatedEvents);
    setJoiningEventId(null);
    setJoiningSongTitle('');
  };

  const handleVerifyOtp = (eventId: string, enteredOtp: string) => {
    if (!currentUser) return;
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const request = event.pendingParticipants?.find(p => p.userId === currentUser.id);
    if (!request) {
      setOtpErrors({ ...otpErrors, [eventId]: 'रिक्वेस्ट नहीं मिली! (Request not found!)' });
      return;
    }

    if (request.otp === enteredOtp) {
      const newParticipant = {
        userId: currentUser.id,
        songTitle: request.songTitle,
        joinedAt: new Date().toISOString()
      };

      const updatedEvents = events.map(e => {
        if (e.id === eventId) {
          return {
            ...e,
            participants: [...e.participants, newParticipant],
            pendingParticipants: e.pendingParticipants?.filter(p => p.userId !== currentUser.id)
          };
        }
        return e;
      });

      setEvents(updatedEvents);
      setOtpErrors({ ...otpErrors, [eventId]: '' });
      setUserOtpInputs({ ...userOtpInputs, [eventId]: '' });
      setAlertMessage('बधाई हो! आप इवेंट में शामिल हो गए हैं। (Congratulations! You have joined the event.)');
    } else {
      setOtpErrors({ ...otpErrors, [eventId]: 'गलत OTP! (Incorrect OTP!)' });
    }
  };

  const getEventStatusInfo = (event: Event) => {
    const now = new Date();
    const startDate = new Date(event.date);
    const endDate = new Date(startDate.getTime() + (event.durationDays || 1) * 24 * 60 * 60 * 1000);
    
    // Prioritize manual status from admin
    const status = event.status || 'upcoming';

    // Manual Live Status takes precedence
    if (status === 'live') {
      const diff = endDate.getTime() - now.getTime();
      const days = Math.floor(Math.max(0, diff) / (1000 * 60 * 60 * 24));
      const hours = Math.floor((Math.max(0, diff) % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((Math.max(0, diff) % (1000 * 60 * 60)) / (1000 * 60));
      return { 
        status: 'live' as const, 
        label: `Ends in: ${days > 0 ? `${days}d ` : ''}${hours}h ${minutes}m`,
        color: 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
      };
    }

    // Daily Start Time Logic
    if (event.dailyStartTime && status !== 'ended') {
      const [h, m] = event.dailyStartTime.split(':').map(Number);
      const dailyStart = new Date(now);
      dailyStart.setHours(h, m, 0, 0);
      
      const liveWindowHours = 2; // Event stays "Live Now" for 2 hours
      const dailyEnd = new Date(dailyStart.getTime() + liveWindowHours * 60 * 60 * 1000);

      if (now >= dailyStart && now <= dailyEnd) {
        return {
          status: 'live' as const,
          label: 'Live Now!',
          color: 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]',
          isDaily: true
        };
      }

      let nextStart = new Date(dailyStart);
      if (now > dailyEnd) {
        nextStart.setDate(nextStart.getDate() + 1);
      }
      
      const diff = nextStart.getTime() - now.getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      return {
        status: 'upcoming' as const,
        label: `Start in: ${hours}h ${minutes}m`,
        color: 'bg-red-500',
        isDaily: true
      };
    }

    if (status === 'upcoming') {
      const diff = startDate.getTime() - now.getTime();
      const days = Math.floor(Math.max(0, diff) / (1000 * 60 * 60 * 24));
      const hours = Math.floor((Math.max(0, diff) % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((Math.max(0, diff) % (1000 * 60 * 60)) / (1000 * 60));
      return { 
        status: 'upcoming' as const, 
        label: `Live in: ${days > 0 ? `${days}d ` : ''}${hours}h ${minutes}m`,
        color: 'bg-slate-500'
      };
    } else {
      return { 
        status: 'ended' as const, 
        label: 'Event Ended',
        color: 'bg-slate-500'
      };
    }
  };

  const myAssignments = assignments.filter(a => a.singerId === currentUser.id);
  const pending = myAssignments.filter(a => a.status === 'pending');
  const graded = myAssignments.filter(a => a.status === 'graded').sort((a, b) => new Date(b.gradeDate!).getTime() - new Date(a.gradeDate!).getTime());

  const totalScore = graded.reduce((sum, a) => sum + (a.score || 0), 0);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
    u.id.toLowerCase().includes(userSearch.toLowerCase())
  );

  const getRecentParticipants = (participants: any[]) => {
    return participants.map(p => {
      const user = users.find(u => u.id === p.userId);
      return { ...p, user };
    }).sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime());
  };

  const getRankedParticipants = (participants: any[]) => {
    return participants.map(p => {
      const user = users.find(u => u.id === p.userId);
      const singerAssignments = assignments.filter(a => a.singerId === p.userId && a.status === 'graded');
      const totalScore = singerAssignments.reduce((sum, a) => sum + (a.score || 0), 0);
      return { ...p, user, totalScore };
    }).sort((a, b) => b.totalScore - a.totalScore);
  };

  const modalFilteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(modalSearch.toLowerCase()) || 
                         u.id.toLowerCase().includes(modalSearch.toLowerCase());
    const matchesFilter = modalFilter === 'all' || u.role === modalFilter;
    return matchesSearch && matchesFilter;
  });

  const onlineUsers = users.filter(u => u.isOnline && u.id !== currentUser.id);
  const joinedEvent = events.find(e => e.participants.some(p => p.userId === currentUser.id) && e.status !== 'ended');

  const singerRankings = users
    .filter(u => u.role === 'singer')
    .map(singer => {
      const singerAssignments = assignments.filter(a => a.singerId === singer.id && a.status === 'graded');
      const totalScore = singerAssignments.reduce((sum, a) => sum + (a.score || 0), 0);
      return { ...singer, totalScore };
    })
    .sort((a, b) => b.totalScore - a.totalScore);

  const top3 = singerRankings.slice(0, 3);
  const restRankings = singerRankings.slice(3);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 max-w-5xl mx-auto">
      {currentUser.isOfficial && (
        <div className="flex justify-end mb-2">
          <button
            onClick={() => setIsOfficialMode(!isOfficialMode)}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-full font-black text-sm transition-all shadow-sm border ${
              isOfficialMode 
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-500/30' 
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${isOfficialMode ? 'bg-white' : 'bg-indigo-500'}`} />
            Official Mode
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {isOfficialMode ? (
          <motion.div
            key="official"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <OfficialDashboard />
          </motion.div>
        ) : (
          <motion.div
            key="singer"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            {currentUser.isBanned && (
              <div className="bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 p-5 rounded-3xl font-bold flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <AlertTriangle size={28} className="shrink-0" />
                  <p className="text-sm sm:text-base">आप बैन हो चुके हैं। एडमिन से बात करें। (You are banned. Contact admin.)</p>
                </div>
                <button 
                  onClick={() => setShowHelpModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-500/20 flex items-center gap-2"
                >
                  <Info size={16} /> Help Center
                </button>
              </div>
            )}

            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }} 
              className={`relative p-3 sm:p-6 rounded-[2rem] sm:rounded-[2.5rem] shadow-md border flex items-center justify-between gap-2 sm:gap-6 overflow-hidden ${currentUser.isBanned ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-white dark:bg-slate-900 border dark:border-slate-800'}`}
            >
        {profileBackground && (
          <>
            <div 
              className="absolute inset-0 z-0 pointer-events-none"
              style={{ 
                backgroundImage: `url(${profileBackground})`, 
                backgroundSize: 'cover', 
                backgroundPosition: 'center' 
              }}
            />
            <div className="absolute inset-0 z-0 bg-white/70 dark:bg-slate-900/80 backdrop-blur-[2px] pointer-events-none" />
          </>
        )}
        {/* Left: DP + Name */}
        <div className="relative z-10 flex items-center gap-2 sm:gap-4 min-w-0">
          <div className="w-10 h-10 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden border-2 border-white dark:border-slate-800 shrink-0 shadow-sm">
            {currentUser.profilePic ? (
              <img src={currentUser.profilePic} alt={currentUser.name} className="w-full h-full object-cover" />
            ) : (
              <UserIcon size={20} className="sm:w-8 sm:h-8" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-black text-slate-900 dark:text-white text-sm sm:text-2xl leading-tight">{currentUser.name}</h2>
              {currentUser.isOfficial && (
                <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                  <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                  Official
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[8px] sm:text-[10px] font-mono font-bold text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-1.5 py-0.5 rounded-md">
                #{currentUser.id}
              </span>
              <p className="text-[8px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest">Singer</p>
              {currentUser.gender && (
                <span className="text-[7px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  • {currentUser.gender}
                </span>
              )}
            </div>
          </div>
        </div>
        
        {/* Right: Total Score */}
        <div className="relative z-10 shrink-0 flex items-center gap-3">
          <button 
            onClick={() => openReport('Singer Profile', currentUser.id, currentUser.id)}
            className="p-2 sm:p-3 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-xl sm:rounded-2xl transition-all group"
            title="Report Profile"
          >
            <ShieldAlert size={18} className="text-white opacity-60 group-hover:opacity-100" />
          </button>
          <button 
            onClick={() => setShowHistoryModal(true)}
            className="bg-gradient-to-br from-amber-400 to-orange-500 p-2 sm:p-4 rounded-xl sm:rounded-2xl shadow-lg shadow-orange-500/20 flex flex-col items-center justify-center min-w-[60px] sm:min-w-[120px] hover:scale-105 active:scale-95 transition-all text-left"
          >
            <span className="text-[7px] sm:text-[10px] font-black text-white/80 uppercase tracking-widest leading-none mb-0.5 sm:mb-1 w-full text-center">Total Score</span>
            <div className="flex items-center justify-center gap-0.5 sm:gap-1.5 text-white font-black text-sm sm:text-3xl leading-none w-full">
              {totalScore}
              <Star size={12} fill="white" className="sm:w-6 sm:h-6 text-white drop-shadow-sm" />
            </div>
          </button>
        </div>
      </motion.div>

      {/* Banner Carousel */}
      <div className="max-w-2xl mx-auto w-full px-2">
        <BannerCarousel banners={banners} />
      </div>

      {/* Online Users Horizontal Scroll */}
      {onlineUsers.length > 0 && (
        <div className="max-w-2xl mx-auto w-full px-2 mt-4 mb-4">
          <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x">
            {onlineUsers.map(user => (
              <div key={user.id} className="relative shrink-0 snap-start">
                <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full p-[2px] overflow-hidden group/dp shadow-sm">
                  <div className={`absolute -inset-4 bg-gradient-to-r ${
                    user.isOfficial ? 'from-blue-800 via-blue-600 to-amber-400' :
                    user.role === 'singer' ? 'from-emerald-400 via-green-500 to-amber-400' :
                    user.role === 'judge' ? 'from-blue-400 via-indigo-500 to-purple-500' :
                    'from-slate-400 to-slate-500'
                  } animate-[spin_4s_linear_infinite] opacity-90`} />
                  <div className="relative w-full h-full rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400 overflow-hidden z-10 border-[1.5px] border-white dark:border-slate-900">
                    {user.profilePic ? (
                      <img src={user.profilePic} alt={user.name} className="w-full h-full object-cover object-center" referrerPolicy="no-referrer" />
                    ) : (
                      <UserIcon size={20} className="sm:w-6 sm:h-6" />
                    )}
                  </div>
                </div>
                <div className="absolute bottom-0.5 right-0.5 bg-emerald-500 border-[2px] border-white dark:border-slate-900 rounded-full w-3.5 h-3.5 sm:w-4 sm:h-4 z-20 shadow-[0_0_8px_rgba(16,185,129,0.8)]" title={user.name}></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Prominent Search Bar Trigger & Ranking Button */}
      <div className="max-w-2xl mx-auto w-full px-2 flex flex-col sm:flex-row gap-2">
        <div className="flex-[2] flex gap-2">
          <button 
            onClick={() => setShowFullUsersModal(true)}
            className="flex-1 group relative flex items-center gap-3 p-1 bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800 rounded-2xl shadow-sm hover:border-indigo-500 dark:hover:border-indigo-500 transition-all active:scale-[0.98]"
          >
            <div className="flex-1 flex items-center gap-3 px-4 py-2">
              <Search className="text-slate-400 group-hover:text-indigo-500 transition-colors" size={18} />
              <span className="text-slate-500 dark:text-slate-400 font-bold text-sm uppercase tracking-wider text-left truncate">
                Search User...
              </span>
            </div>
            <div className="mr-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 p-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Users size={18} />
            </div>
          </button>
          <button 
            onClick={() => setShowRankingModal(true)}
            className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-2xl shadow-sm hover:shadow-md transition-all font-bold text-xs sm:text-sm active:scale-[0.98]"
          >
            <Trophy size={18} /> <span className="hidden sm:inline">Top</span> Ranking
          </button>
        </div>
        {joinedEvent ? (() => {
          const myParticipation = joinedEvent.participants.find(p => p.userId === currentUser.id);
          return (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 bg-emerald-600 text-white p-6 rounded-2xl shadow-lg shadow-emerald-500/20 flex flex-col justify-between border border-emerald-500/30 relative overflow-hidden group min-h-[250px] h-auto"
            >
              {/* Background Pattern */}
              <div className="absolute inset-0 opacity-10 pointer-events-none">
                <svg viewBox="0 0 100 100" className="w-full h-full text-white fill-current">
                  <path d="M30,20 L30,80 L70,50 Z" />
                </svg>
              </div>

              <div className="relative z-10 flex flex-col h-full space-y-4">
                {/* Top Section: Status & Badges */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        openReport('Join Card', joinedEvent.id, currentUser.id);
                      }}
                      className="p-1.5 hover:bg-white/10 rounded-lg transition-all"
                    >
                      <ShieldAlert size={14} className="text-emerald-200" />
                    </button>
                    <CheckCircle size={16} className="text-emerald-200" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-100">आपने जॉइन किया है</span>
                  </div>

                  {/* Top-Right Badges */}
                  <div className="flex items-center gap-2">
                    {getEventStatusInfo(joinedEvent).status === 'live' ? (
                      <>
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex items-center gap-1.5 px-3 py-1 bg-emerald-400 text-emerald-950 rounded-full text-[9px] font-black uppercase tracking-widest shadow-[0_0_20px_rgba(52,211,153,0.8)] animate-pulse border border-emerald-300/50"
                        >
                          <div className="w-2 h-2 rounded-full bg-emerald-950 animate-ping" />
                          LIVE
                        </motion.div>

                        {joinedEvent.currentRound && (
                          <div className="px-3 py-1 bg-amber-400 text-amber-950 rounded-full text-[9px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(251,191,36,0.5)] border border-amber-300/50">
                            {joinedEvent.currentRound.toUpperCase()}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="px-3 py-1 bg-slate-500/30 text-slate-200 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/10">
                        UPCOMING
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Middle Section: Event Name & Participants */}
                <div className="space-y-4 flex-1">
                  <h4 className="text-lg font-black text-white drop-shadow-sm leading-tight line-clamp-2 pr-4">{joinedEvent.name}</h4>
                  
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-3 overflow-hidden cursor-pointer shrink-0" onClick={() => setShowEventRankingId(joinedEvent.id)}>
                      {getRankedParticipants(joinedEvent.participants).slice(0, 3).map((p, i) => (
                        <div key={p.userId} className={`w-[35px] h-[35px] rounded-full border-2 border-emerald-500 overflow-hidden bg-slate-800 shadow-[0_0_10px_rgba(255,255,255,0.2)] ${i === 0 ? 'z-30' : i === 1 ? 'z-20' : 'z-10'}`}>
                          {p.user?.profilePic ? (
                            <img src={p.user.profilePic} alt={p.user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <UserIcon size={14} className="m-auto mt-2 text-slate-400" />
                          )}
                        </div>
                      ))}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-emerald-100 truncate opacity-95">
                        {currentUser.name} | ID: {currentUser.id}
                      </p>
                      <p className="text-[10px] font-medium text-emerald-200/80 truncate">
                        Song: {myParticipation?.songTitle || 'N/A'}
                      </p>
                    </div>

                    <button onClick={() => setShowEventRankingId(joinedEvent.id)} className="text-amber-400 hover:text-amber-300 transition-all hover:scale-110 shrink-0">
                      <ArrowRight size={22} />
                    </button>
                  </div>
                </div>

                {/* Bottom Section: Timing & Status */}
                <div className="mt-auto pt-4 border-t border-white/10 space-y-3">
                  {joinedEvent.dailyStartTime && (
                    <div className="text-[10px] font-bold text-emerald-100/90 flex items-center gap-2 bg-white/5 w-fit px-3 py-1.5 rounded-lg border border-white/10">
                      <Clock size={12} className="text-emerald-300" />
                      DAILY: {joinedEvent.dailyStartTime}
                    </div>
                  )}

                  <div className="flex items-center justify-between w-full">
                    <div className={`flex items-center gap-2 font-black text-[10px] uppercase tracking-widest ${getEventStatusInfo(joinedEvent).status === 'live' ? 'text-emerald-400' : 'text-slate-400'}`}>
                      <Clock size={16} className={getEventStatusInfo(joinedEvent).status === 'live' ? 'animate-bounce' : ''} />
                      {getEventStatusInfo(joinedEvent).label}
                    </div>
                    <button 
                      onClick={() => setViewingParticipantsEventId(joinedEvent.id)}
                      className="flex items-center gap-1.5 text-white hover:text-emerald-200 transition-colors text-[10px] font-black bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl border border-white/5"
                    >
                      <Users size={14} />
                      {joinedEvent.participants.length}/{joinedEvent.limit}
                    </button>
                  </div>
                </div>
              </div>

              {/* Subtle Shine Effect */}
              <motion.div 
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 pointer-events-none"
              />
            </motion.div>
          );
        })() : myPendingRequest ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-lg border-2 border-indigo-500/20 flex flex-col justify-between relative overflow-hidden min-h-[250px] h-auto"
          >
            <div className="relative z-10 flex flex-col h-full space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-indigo-500" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">अप्रूवल पेंडिंग (Approval Pending)</span>
                </div>
                <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${timeLeft === 'Expired' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                  {timeLeft === 'Expired' ? 'Expired' : `Time: ${timeLeft}`}
                </div>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center space-y-4 py-2">
                <div className="text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">आपका OTP (Your OTP)</p>
                  <div className="text-4xl font-black text-indigo-600 dark:text-indigo-400 tracking-[0.3em] font-mono">
                    {myPendingRequest.otp}
                  </div>
                </div>
                
                <div className="bg-indigo-50 dark:bg-indigo-900/20 px-4 py-3 rounded-xl border border-indigo-100 dark:border-indigo-800/30 text-center">
                  <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 leading-relaxed">
                    OTP ऑफिशियल/एडमिन को दो, अप्रूवल मिलेगा
                  </p>
                </div>
              </div>

              {timeLeft === 'Expired' && (
                <p className="text-[10px] font-black text-rose-500 text-center uppercase tracking-widest animate-pulse">
                  OTP एक्सपायर हो गया है, कृपया फिर से कोशिश करें।
                </p>
              )}
            </div>
          </motion.div>
        ) : (
          <button 
            onClick={() => setShowEventList(true)}
            className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 px-6 rounded-2xl transition-all shadow-lg shadow-emerald-500/20 text-sm active:scale-[0.98]"
          >
            <Calendar size={20} /> Join Event
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="flex items-center gap-3 pb-3 border-b dark:border-slate-800">
            <div className="bg-orange-100 dark:bg-orange-900/30 p-2.5 rounded-xl text-orange-600 dark:text-orange-400">
              <Clock size={24} />
            </div>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Pending Judgments</h3>
            <span className="ml-auto bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-full text-xs font-black">
              {pending.length}
            </span>
          </div>
          
          {pending.length === 0 && (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-[2rem] border dark:border-slate-800 text-center shadow-sm">
              <CheckCircle2 size={40} className="mx-auto mb-4 text-slate-300 dark:text-slate-700" />
              <p className="text-slate-500 font-bold text-sm">कोई पेंडिंग जजमेंट नहीं है।</p>
            </div>
          )}
          
          <div className="space-y-4">
            {pending.map(assignment => {
              const judge = users.find(u => u.id === assignment.judgeId);
              return (
                <motion.div layout key={assignment.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 flex justify-between items-center group hover:border-orange-300 dark:hover:border-orange-700/50 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 dark:text-slate-600 group-hover:scale-110 transition-transform overflow-hidden">
                      {judge?.profilePic ? (
                        <img src={judge.profilePic} alt={judge.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <UserIcon size={24} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-slate-800 dark:text-white block text-base leading-tight">Judge {judge?.name}</span>
                        {judge?.isOfficial && (
                          <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                            <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                            VJ
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-mono font-bold bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-md mt-1.5 inline-block">ID: {assignment.id}</span>
                    </div>
                  </div>
                  <span className="text-orange-600 dark:text-orange-400 text-[10px] font-black uppercase tracking-widest bg-orange-50 dark:bg-orange-900/20 px-3 py-1.5 rounded-xl flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                    Pending
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-3 pb-3 border-b dark:border-slate-800">
            <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2.5 rounded-xl text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Completed Judgments</h3>
          </div>
          
          <div className="border-2 border-amber-400/30 dark:border-amber-500/20 rounded-[2rem] overflow-hidden bg-white dark:bg-slate-900 shadow-lg shadow-amber-500/5">
            <button 
              onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
              className="w-full p-6 hover:bg-amber-50/30 dark:hover:bg-amber-900/10 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-4">
                <div className="bg-amber-100 dark:bg-amber-900/30 p-3 rounded-2xl text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                  <Star size={24} fill="currentColor" />
                </div>
                <div className="text-left">
                  <h4 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                    कंप्लीट असाइनमेंट्स 
                    <motion.span
                      animate={{ rotate: isHistoryExpanded ? 180 : 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <ChevronDown size={20} />
                    </motion.span>
                  </h4>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{graded.length} Assignments Done</p>
                </div>
              </div>
              <div className="hidden sm:block">
                <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest bg-amber-50 dark:bg-amber-900/20 px-3 py-1 rounded-full">
                  {isHistoryExpanded ? 'Hide History' : 'View History'}
                </span>
              </div>
            </button>

            <motion.div
              initial={false}
              animate={{ height: isHistoryExpanded ? 'auto' : 0, opacity: isHistoryExpanded ? 1 : 0 }}
              transition={{ duration: 0.4, ease: [0.04, 0.62, 0.23, 0.98] }}
              className="overflow-hidden"
            >
              <div className="p-6 pt-0 max-h-[500px] overflow-y-auto no-scrollbar space-y-4 border-t border-amber-100/50 dark:border-amber-900/20">
                <div className="pt-4">
                  {graded.length === 0 ? (
                    <div className="py-12 text-center">
                      <Clock size={40} className="mx-auto mb-4 text-slate-200 dark:text-slate-800" />
                      <p className="text-slate-400 font-bold text-sm">अभी तक कोई जजमेंट पूरा नहीं हुआ है।</p>
                    </div>
                  ) : (
                    graded.map(assignment => {
                      const judge = users.find(u => u.id === assignment.judgeId);
                      return (
                        <div 
                          key={assignment.id} 
                          className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-3xl border dark:border-slate-800 space-y-3 mb-4 last:mb-0 hover:border-amber-200 dark:hover:border-amber-900/50 transition-all group/item"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm group-hover/item:scale-110 transition-transform overflow-hidden">
                                {judge?.profilePic ? (
                                  <img src={judge.profilePic} alt={judge.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <UserIcon size={20} />
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-black text-slate-800 dark:text-white block text-sm leading-tight">Judge {judge?.name}</span>
                                  {judge?.isOfficial && (
                                    <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                                      <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                                      VJ
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-mono font-bold bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-md inline-block">
                                    ID: {assignment.id}
                                  </span>
                                  {assignment.round && (
                                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md leading-none ${
                                      assignment.round.toLowerCase().includes('1') ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                                      assignment.round.toLowerCase().includes('2') ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' :
                                      assignment.round.toLowerCase().includes('3') ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' :
                                      'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400'
                                    }`}>
                                      {assignment.round}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 font-black text-amber-600 dark:text-amber-500 text-lg bg-white dark:bg-slate-900 px-3 py-1 rounded-xl shadow-sm border dark:border-slate-800">
                              {assignment.score} <Star size={16} fill="currentColor" className="drop-shadow-sm" />
                            </div>
                          </div>
                          
                          {assignment.comment && (
                            <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl text-xs text-slate-600 dark:text-slate-400 italic border-l-4 border-amber-400 dark:border-amber-500 shadow-sm">
                              <p className="font-bold leading-relaxed">"{assignment.comment}"</p>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  )}
</AnimatePresence>

      {/* Full Users Modal (True Full Screen) */}
      <AnimatePresence>
        {showFullUsersModal && (
          <div className="fixed inset-0 bg-white dark:bg-slate-950 z-[110] flex flex-col overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="flex flex-col h-full w-full max-w-3xl mx-auto"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-6 flex items-center justify-between shrink-0 border-b dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowFullUsersModal(false)}
                    className="p-2 -ml-2 bg-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all"
                  >
                    <X size={24} />
                  </button>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-widest">All Users</h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{users.length} members</p>
                  </div>
                </div>
              </div>

              {/* Modal Search & Filters */}
              <div className="p-4 sm:p-6 shrink-0 border-b dark:border-slate-800 space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
                <div className="relative">
                  <input 
                    type="text"
                    placeholder="Search by name or ID..."
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all shadow-sm"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>
                
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  <button
                    onClick={() => setModalFilter('all')}
                    className={`px-4 py-2 rounded-lg font-black text-xs uppercase tracking-widest whitespace-nowrap transition-all ${modalFilter === 'all' ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'}`}
                  >
                    All ({users.length})
                  </button>
                  <button
                    onClick={() => setModalFilter('singer')}
                    className={`px-4 py-2 rounded-lg font-black text-xs uppercase tracking-widest whitespace-nowrap transition-all ${modalFilter === 'singer' ? 'bg-emerald-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'}`}
                  >
                    Singers ({users.filter(u => u.role === 'singer').length})
                  </button>
                  <button
                    onClick={() => setModalFilter('judge')}
                    className={`px-4 py-2 rounded-lg font-black text-xs uppercase tracking-widest whitespace-nowrap transition-all ${modalFilter === 'judge' ? 'bg-blue-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'}`}
                  >
                    Judges ({users.filter(u => u.role === 'judge').length})
                  </button>
                </div>
              </div>

              {/* Modal List */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2 bg-slate-50/30 dark:bg-slate-950/50">
                {modalFilteredUsers.length === 0 ? (
                  <div className="py-12 text-center">
                    <UserIcon size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-700" />
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">No users found</p>
                  </div>
                ) : (
                  modalFilteredUsers.map(user => (
                    <motion.div 
                      layout
                      key={user.id}
                      className="flex items-center gap-3 p-2 sm:p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-all"
                    >
                      <div className="relative shrink-0">
                        <div className="relative w-12 h-12 rounded-full p-[2px] overflow-hidden group/dp shadow-sm">
                          <div className={`absolute -inset-4 ${
                            user.isOnline 
                              ? `bg-gradient-to-r ${
                                  user.isOfficial ? 'from-blue-800 via-blue-600 to-amber-400' :
                                  user.role === 'singer' ? 'from-emerald-400 via-green-500 to-amber-400' :
                                  user.role === 'judge' ? 'from-blue-400 via-indigo-500 to-purple-500' :
                                  'from-slate-400 to-slate-500'
                                } animate-[spin_4s_linear_infinite] opacity-90 group-hover/dp:opacity-100`
                              : 'bg-slate-200 dark:bg-slate-700 opacity-50'
                          } transition-opacity`} />
                          <div className="relative w-full h-full rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400 overflow-hidden z-10 border-[1.5px] border-white dark:border-slate-900">
                            {user.profilePic ? (
                              <img src={user.profilePic} alt={user.name} className="w-full h-full object-cover object-center" referrerPolicy="no-referrer" />
                            ) : (
                              <UserIcon size={20} />
                            )}
                          </div>
                        </div>
                        {user.isOnline && (
                          <div className="absolute bottom-0.5 right-0.5 bg-emerald-500 border-[2px] border-white dark:border-slate-900 rounded-full w-3.5 h-3.5 z-20 shadow-[0_0_8px_rgba(16,185,129,0.8)]" title="Online"></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-800 dark:text-white text-sm leading-tight">{user.name}</h4>
                          {user.role === 'singer' ? (
                            <span className="px-1.5 py-0.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase rounded shrink-0">Singer</span>
                          ) : user.role === 'judge' ? (
                            <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0">Judge</span>
                          ) : (
                            <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0 flex items-center gap-1">
                              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                              Official Admin
                            </span>
                          )}
                          {user.isOfficial && (
                            <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                              <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                              {user.role === 'judge' ? 'VJ' : 'Official'}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono font-medium text-slate-400 mt-0.5">ID: {user.id}</p>
                      </div>
                      {user.id !== currentUser.id && (
                        <button 
                          onClick={() => {
                            openReport(user.role === 'judge' ? 'Judge Profile' : 'Singer Profile', user.id, user.id);
                          }}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-all"
                          title="Report User"
                        >
                          <ShieldAlert size={18} />
                        </button>
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Ranking Modal */}
      <AnimatePresence>
        {showRankingModal && (
          <div className="fixed inset-0 bg-white dark:bg-slate-950 z-[110] flex flex-col overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="flex flex-col h-full w-full max-w-3xl mx-auto"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-6 flex items-center justify-between shrink-0 border-b dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowRankingModal(false)}
                    className="p-2 -ml-2 bg-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all"
                  >
                    <X size={24} />
                  </button>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
                      <Trophy size={20} className="text-amber-500" /> Top Ranking
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Singer Leaderboard</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowRankingHistoryModal(true)}
                  className="p-3 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-2xl hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-all shadow-sm"
                  title="Ranking History"
                >
                  <Calendar size={22} />
                </button>
              </div>

              {/* Modal List */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/30 dark:bg-slate-950/50">
                {singerRankings.length === 0 ? (
                  <div className="py-12 text-center">
                    <Trophy size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-700" />
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">No rankings yet</p>
                  </div>
                ) : (
                  <div className="max-w-xl mx-auto">
                    {/* Podium for Top 3 */}
                    {top3.length > 0 && (
                      <div className="flex justify-center items-end gap-2 sm:gap-6 mb-10 mt-8">
                        {/* Rank 2 */}
                        {top3[1] && (
                          <div className="flex flex-col items-center pb-4 w-24 sm:w-28">
                            <div className="relative">
                              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-slate-300 dark:border-slate-400 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-lg">
                                {top3[1].profilePic ? (
                                  <img src={top3[1].profilePic} alt={top3[1].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <UserIcon size={24} className="text-slate-400" />
                                )}
                              </div>
                              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-slate-300 dark:bg-slate-400 text-slate-800 dark:text-slate-900 text-xs font-black px-3 py-0.5 rounded-full shadow-sm">#2</div>
                            </div>
                            <span className="mt-5 font-bold text-sm text-slate-800 dark:text-slate-200 text-center truncate w-full">{top3[1].name}</span>
                            <span className="px-1.5 py-0.5 mt-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase rounded">ID: {top3[1].id}</span>
                            <div className="mt-2 flex items-center gap-1 bg-slate-200/50 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-300/50 dark:border-slate-700">
                              <Star size={12} className="text-slate-500 dark:text-slate-400 fill-slate-500 dark:fill-slate-400" />
                              <span className="font-black text-slate-700 dark:text-slate-300 text-xs">{top3[1].totalScore}</span>
                            </div>
                          </div>
                        )}

                        {/* Rank 1 */}
                        {top3[0] && (
                          <div className="flex flex-col items-center z-10 w-28 sm:w-32">
                            <motion.div 
                              initial={{ y: -10, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              transition={{ type: "spring", stiffness: 300, damping: 15 }}
                            >
                              <Crown className="text-yellow-500 mb-2 drop-shadow-md" size={40} fill="currentColor" />
                            </motion.div>
                            <div className="relative">
                              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-yellow-400 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-xl shadow-yellow-500/20">
                                {top3[0].profilePic ? (
                                  <img src={top3[0].profilePic} alt={top3[0].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <UserIcon size={32} className="text-slate-400" />
                                )}
                              </div>
                              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-yellow-900 text-sm font-black px-4 py-0.5 rounded-full shadow-md">#1</div>
                            </div>
                            <span className="mt-5 font-black text-base text-slate-900 dark:text-white text-center truncate w-full">{top3[0].name}</span>
                            <span className="px-1.5 py-0.5 mt-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase rounded">ID: {top3[0].id}</span>
                            <div className="mt-2.5 flex items-center gap-1.5 bg-gradient-to-r from-yellow-400/20 to-amber-500/20 px-3 py-1 rounded-xl border border-yellow-400/30">
                              <Star size={14} className="text-yellow-600 dark:text-yellow-500 fill-yellow-600 dark:fill-yellow-500" />
                              <span className="font-black text-yellow-700 dark:text-yellow-400 text-sm">{top3[0].totalScore}</span>
                            </div>
                          </div>
                        )}

                        {/* Rank 3 */}
                        {top3[2] && (
                          <div className="flex flex-col items-center pb-4 w-24 sm:w-28">
                            <div className="relative">
                              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-orange-300 dark:border-orange-400/80 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-lg">
                                {top3[2].profilePic ? (
                                  <img src={top3[2].profilePic} alt={top3[2].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <UserIcon size={24} className="text-slate-400" />
                                )}
                              </div>
                              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-orange-300 dark:bg-orange-400/80 text-orange-900 text-xs font-black px-3 py-0.5 rounded-full shadow-sm">#3</div>
                            </div>
                            <span className="mt-5 font-bold text-sm text-slate-800 dark:text-slate-200 text-center truncate w-full">{top3[2].name}</span>
                            <span className="px-1.5 py-0.5 mt-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase rounded">ID: {top3[2].id}</span>
                            <div className="mt-2 flex items-center gap-1 bg-orange-200/30 dark:bg-orange-900/20 px-2.5 py-1 rounded-lg border border-orange-300/50 dark:border-orange-800/50">
                              <Star size={12} className="text-orange-600 dark:text-orange-500 fill-orange-600 dark:fill-orange-500" />
                              <span className="font-black text-orange-700 dark:text-orange-400 text-xs">{top3[2].totalScore}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Rest of the rankings (4th onwards) */}
                    <div className="space-y-3">
                      {restRankings.map((singer, index) => (
                        <motion.div 
                          layout
                          key={singer.id}
                          className="flex items-center gap-3 p-3 sm:p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm"
                        >
                          <div className="w-8 sm:w-10 flex items-center justify-center shrink-0">
                            <span className="font-black text-slate-400 text-lg">#{index + 4}</span>
                          </div>
                          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                            {singer.profilePic ? (
                              <img src={singer.profilePic} alt={singer.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <UserIcon size={16} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-800 dark:text-white text-sm sm:text-base truncate leading-tight">{singer.name}</h4>
                              <span className="px-1.5 py-0.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase rounded shrink-0">ID: {singer.id}</span>
                            </div>
                          </div>
                          <div className="text-right shrink-0 flex flex-col items-end gap-2">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                openReport('Ranking', singer.id, singer.id);
                              }}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all text-slate-400 hover:text-rose-500"
                            >
                              <ShieldAlert size={14} />
                            </button>
                            <div>
                              <div className="font-black text-indigo-600 dark:text-indigo-400 text-lg sm:text-xl">{singer.totalScore}</div>
                              <div className="text-[8px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest">Score</div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full History Modal */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 bg-white dark:bg-slate-950 z-[110] flex flex-col overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="flex flex-col h-full w-full max-w-3xl mx-auto"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-6 flex items-center justify-between shrink-0 border-b dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowHistoryModal(false)}
                    className="p-2 -ml-2 bg-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all"
                  >
                    <X size={24} />
                  </button>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
                      <Star size={20} className="text-amber-500" fill="currentColor" /> Marking History
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Score: {totalScore}</p>
                  </div>
                </div>
              </div>

              {/* Modal List */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/30 dark:bg-slate-950/50 space-y-4">
                {/* Current Active Markings Section */}
                <div className="flex items-center gap-2 mb-3 px-1">
                  <div className="w-1 h-4 bg-amber-500 rounded-full" />
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">वर्तमान मार्किंग (Current Markings)</h3>
                </div>

                {graded.length === 0 ? (
                  <div className="py-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed dark:border-slate-800">
                    <Clock size={32} className="mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                    <p className="text-slate-400 font-bold text-xs">अभी तक कोई जजमेंट पूरा नहीं हुआ है।</p>
                  </div>
                ) : (
                  graded.map(assignment => {
                    const judge = users.find(u => u.id === assignment.judgeId);
                    return (
                      <div 
                        key={assignment.id} 
                        className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-3 shadow-sm hover:border-amber-200 dark:hover:border-amber-900/50 transition-all group/item"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 shrink-0 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm group-hover/item:scale-110 transition-transform overflow-hidden border-2 border-slate-200 dark:border-slate-700">
                              {judge?.profilePic ? (
                                <img src={judge.profilePic} alt={judge?.name || 'Judge'} className="w-full h-full object-cover object-center" referrerPolicy="no-referrer" />
                              ) : (
                                <UserIcon size={24} />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-black text-slate-800 dark:text-white block text-sm leading-tight">Judge {judge?.name || 'Unknown'}</span>
                                {judge?.isOfficial && (
                                  <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                                    <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                                    VJ
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-mono font-bold bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-md inline-block">
                                  Assign ID: {assignment.id}
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md inline-block">
                                  Judge ID: {assignment.judgeId}
                                </span>
                                {assignment.round && (
                                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md leading-none ${
                                    assignment.round.toLowerCase().includes('1') ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                                    assignment.round.toLowerCase().includes('2') ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' :
                                    assignment.round.toLowerCase().includes('3') ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' :
                                    'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400'
                                  }`}>
                                    {assignment.round}
                                  </span>
                                )}
                                {assignment.gradeDate && (
                                  <span className="text-[10px] font-bold text-slate-400">• {new Date(assignment.gradeDate).toLocaleDateString('en-GB')}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                openReport('Performance', assignment.id, assignment.judgeId);
                              }}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all text-slate-300 hover:text-rose-500"
                            >
                              <ShieldAlert size={14} />
                            </button>
                            <div className="flex items-center gap-1 font-black text-amber-600 dark:text-amber-500 text-lg bg-amber-50 dark:bg-amber-900/20 px-3 py-1 rounded-xl shadow-sm border border-amber-100 dark:border-amber-800/30">
                              {assignment.score} <Star size={16} fill="currentColor" className="drop-shadow-sm" />
                            </div>
                          </div>
                        </div>
                        
                        {assignment.comment && (
                          <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl text-xs text-slate-600 dark:text-slate-400 italic border-l-4 border-amber-400 dark:border-amber-500 shadow-sm">
                            <p className="font-bold leading-relaxed">"{assignment.comment}"</p>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {/* Finished Events History Section */}
                <div className="flex items-center gap-2 mt-8 mb-3 px-1">
                  <div className="w-1 h-4 bg-indigo-500 rounded-full" />
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">इवेंट मार्किंग हिस्ट्री (Event History)</h3>
                </div>

                {!currentUser.markingHistory || currentUser.markingHistory.length === 0 ? (
                  <div className="py-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed dark:border-slate-800">
                    <Trophy size={32} className="mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                    <p className="text-slate-400 font-bold text-xs">कोई पिछला इवेंट हिस्ट्री नहीं मिली।</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[...currentUser.markingHistory].reverse().map((entry, index) => (
                      <div key={index} className="space-y-2">
                        <button 
                          onClick={() => setSelectedHistoryEventId(selectedHistoryEventId === entry.eventId ? null : entry.eventId)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all shadow-sm flex justify-between items-center ${selectedHistoryEventId === entry.eventId ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-800/30'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl border ${selectedHistoryEventId === entry.eventId ? 'bg-white/20 border-white/30' : 'bg-white dark:bg-slate-900 dark:border-slate-800'}`}>
                              <Trophy className={selectedHistoryEventId === entry.eventId ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'} size={18} />
                            </div>
                            <div>
                              <span className="font-black text-xs uppercase tracking-tight block">{entry.eventName}</span>
                              <span className={`text-[9px] font-bold ${selectedHistoryEventId === entry.eventId ? 'text-indigo-100' : 'text-slate-500'}`}>{new Date(entry.date).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-black text-sm">{entry.totalScore} pts</div>
                            <div className={`text-[8px] font-bold uppercase ${selectedHistoryEventId === entry.eventId ? 'text-indigo-200' : 'text-indigo-600'}`}>
                              {selectedHistoryEventId === entry.eventId ? 'Hide Details' : 'View Details'}
                            </div>
                          </div>
                        </button>

                        <AnimatePresence>
                          {selectedHistoryEventId === entry.eventId && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl shadow-inner mx-2"
                            >
                              <div className="p-4 space-y-3">
                                <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest border-b dark:border-slate-800 pb-1">Judge Breakdown (किसने क्या दिया)</h4>
                                {entry.breakdown.map((item, idx) => (
                                  <div key={idx} className="flex justify-between items-start gap-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                    <div className="space-y-1">
                                      <div className="flex flex-col gap-0.5">
                                        <div className="flex items-center gap-2">
                                          <UserIcon size={12} className="text-slate-400" />
                                          <span className="font-black text-[10px] uppercase text-slate-700 dark:text-slate-300">{item.judgeName}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                          {item.assignmentId && (
                                            <span className="text-[8px] font-mono font-bold text-indigo-500 uppercase tracking-tighter">ID: {item.assignmentId}</span>
                                          )}
                                          {item.round && (
                                            <span className={`text-[7px] font-black uppercase px-1 rounded-sm leading-none ${
                                              item.round.toLowerCase().includes('1') ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                                              item.round.toLowerCase().includes('2') ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' :
                                              item.round.toLowerCase().includes('3') ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' :
                                              'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400'
                                            }`}>
                                              {item.round}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      {item.comment && (
                                        <p className="text-[10px] text-slate-500 italic leading-relaxed">"{item.comment}"</p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1 font-black text-amber-600 dark:text-amber-50 text-xs bg-amber-50 dark:bg-amber-900/40 px-2 py-1 rounded-lg">
                                      {item.score} <Star size={10} fill="currentColor" />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full Screen Event List */}
      <AnimatePresence>
        {showEventList && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 bg-slate-50 dark:bg-slate-950 z-[150] flex flex-col"
          >
            <div className="p-6 flex items-center justify-between bg-slate-900/50 backdrop-blur-md border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-500/40">
                  <Calendar size={24} className="text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white tracking-tight">Exclusive Events</h2>
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em]">Premium Stage Access</p>
                </div>
              </div>
              <button 
                onClick={() => setShowEventList(false)}
                className="p-3 bg-white/10 text-white rounded-2xl hover:bg-white/20 transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-hidden relative bg-slate-950 flex flex-col">
              {/* Filter Tabs */}
              <div className="relative z-20 px-6 py-4 bg-slate-900/40 backdrop-blur-sm border-b border-white/5 flex gap-2 overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'live', label: 'Live' },
                  { id: 'upcoming', label: 'Upcoming' },
                  { id: 'ended', label: 'Ended' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setEventFilter(tab.id as any)}
                    className={`px-5 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all whitespace-nowrap ${
                      eventFilter === tab.id 
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                        : 'bg-white/5 text-white/40 hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Musical Background Elements */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/30 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-amber-500/20 rounded-full blur-[120px]" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-10">
                  <svg viewBox="0 0 100 100" className="w-full h-full text-white fill-current">
                    <path d="M30,20 L30,80 L70,50 Z" />
                  </svg>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 scrollbar-hide relative z-10">
                {events.filter(e => eventFilter === 'all' || (e.status || 'upcoming') === eventFilter).length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center h-full text-slate-500 space-y-4 py-20">
                    <Calendar size={64} className="opacity-20" />
                    <p className="font-bold text-xl text-white/50">कोई इवेंट नहीं मिला।</p>
                  </div>
                ) : (
                  events
                    .filter(e => eventFilter === 'all' || (e.status || 'upcoming') === eventFilter)
                    .map((event, index) => {
                      const isJoined = currentUser && event.participants.some(p => p.userId === currentUser.id);
                      const isFull = event.participants.length >= event.limit;
                      const statusInfo = getEventStatusInfo(event);
                      const progress = (event.participants.length / event.limit) * 100;
                      const isEnded = statusInfo.status === 'ended';

                      return (
                        <motion.div 
                          key={event.id}
                          initial={{ opacity: 0, y: 30, scale: 0.95 }}
                          whileInView={{ opacity: 1, y: 0, scale: 1 }}
                          viewport={{ once: false, margin: "-50px" }}
                          transition={{ duration: 0.4, delay: index * 0.05 }}
                          whileHover={isEnded ? {} : { scale: 1.02 }}
                          className={`relative w-full h-auto min-h-[240px] max-h-[280px] rounded-[20px] overflow-hidden group shrink-0 border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-200/50 dark:shadow-black/20 ${
                            statusInfo.status === 'upcoming' && !isJoined ? 'opacity-80' : ''
                          } ${
                            isEnded ? 'opacity-50 grayscale' : ''
                          } ${
                            isJoined ? 'ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-slate-950' : ''
                          }`}
                        >
                          {/* Light Gradient Background */}
                          <div className={`absolute inset-0 ${
                            isEnded 
                              ? 'bg-slate-100 dark:bg-slate-900' 
                              : 'bg-gradient-to-br from-white via-slate-50 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-900/10'
                          }`} />
                          
                          <div className="relative h-full p-4 flex flex-col">
                            {/* Top: Category & Status Badge */}
                            <div className="flex justify-between items-start mb-3">
                              <span className={`px-2.5 py-1 text-[8px] font-black uppercase tracking-widest rounded-lg border ${
                                isEnded 
                                  ? 'bg-slate-200 text-slate-500 border-slate-300 dark:bg-slate-800 dark:border-slate-700' 
                                  : 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800/30'
                              }`}>
                                {event.category}
                              </span>
                              <div className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest text-white shadow-sm ${statusInfo.color} ${statusInfo.status === 'live' ? 'animate-pulse' : ''}`}>
                                {statusInfo.status}
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openReport('Event', event.id, 'ADMIN001');
                                }}
                                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all text-slate-400 hover:text-rose-500 ml-2"
                              >
                                <ShieldAlert size={14} />
                              </button>
                            </div>

                            {/* Middle: Title with line-clamp */}
                            <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight mb-3 line-clamp-2 min-h-[2.5rem]">
                              {event.name}
                            </h3>

                            {/* Info: Participants & Date */}
                            <div className="space-y-2 mb-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                  <Users size={14} />
                                  <span className="text-[10px] font-bold">{event.participants.length}/{event.limit}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                  <Calendar size={14} />
                                  <span className="text-[10px] font-bold">
                                    {new Date(event.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                  </span>
                                </div>
                              </div>

                              {/* Recent Participants Mini DPs */}
                              <div className="flex items-center gap-2">
                                <div className="flex -space-x-2 overflow-hidden">
                                  {getRecentParticipants(event.participants).slice(0, 3).map((p, i) => (
                                    <div key={p.userId} className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 overflow-hidden bg-slate-100 dark:bg-slate-800">
                                      {p.user?.profilePic ? (
                                        <img src={p.user.profilePic} alt={p.user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                      ) : (
                                        <UserIcon size={12} className="m-auto mt-1 text-slate-400" />
                                      )}
                                    </div>
                                  ))}
                                </div>
                                {event.participants.length > 0 && (
                                  <span className="text-[9px] font-bold text-slate-400 truncate">
                                    {getRecentParticipants(event.participants)[0].user?.name} joined
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Bottom: Join Button / OTP Input */}
                            <div className="mt-auto flex flex-col gap-2">
                              {isEnded ? (
                                <div className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-xl text-center font-black text-[10px] uppercase tracking-widest border border-slate-200 dark:border-slate-700">
                                  इवेंट खत्म हो गया
                                </div>
                              ) : isJoined ? (
                                <div className="w-full space-y-2">
                                  <div className="flex items-center justify-center gap-2 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/30">
                                    <CheckCircle size={14} />
                                    <span className="text-[10px] font-black uppercase tracking-widest">जॉइन किया है</span>
                                  </div>
                                  <div className="flex justify-center">
                                    {statusInfo.status === 'live' ? (
                                      <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest animate-pulse flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                        Live Now!
                                      </span>
                                    ) : (
                                      <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-1">
                                        <Clock size={10} /> {statusInfo.label}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (() => {
                                const pendingRequest = event.pendingParticipants?.find(p => p.userId === currentUser.id);
                                if (pendingRequest) {
                                  const isExpired = timeLeft === 'Expired';
                                  return (
                                    <div className="space-y-3 p-3 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100 dark:border-indigo-800/30">
                                      <div className="text-center">
                                        <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Your OTP</p>
                                        <p className={`text-xl font-black tracking-widest ${isExpired ? 'text-slate-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                                          {pendingRequest.otp}
                                        </p>
                                      </div>
                                      <div className="text-center space-y-1">
                                        <p className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 leading-tight">
                                          OTP ऑफिशियल/एडमिन को दो, अप्रूवल मिलेगा
                                        </p>
                                        <div className={`flex items-center justify-center gap-1 text-[8px] font-black uppercase tracking-widest ${isExpired ? 'text-rose-500' : 'text-amber-500'}`}>
                                          <Clock size={10} />
                                          {isExpired ? 'Expired' : `Expires in: ${timeLeft}`}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }

                                if (joiningEventId === event.id) {
                                  return (
                                    <div className="space-y-2">
                                      <input 
                                        type="text" 
                                        placeholder="Song Title..."
                                        value={joiningSongTitle}
                                        onChange={(e) => setJoiningSongTitle(e.target.value)}
                                        className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                        autoFocus
                                      />
                                      <div className="flex gap-2">
                                        <button 
                                          onClick={() => setJoiningEventId(null)}
                                          className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-xl font-black text-[10px] uppercase tracking-widest"
                                        >
                                          Cancel
                                        </button>
                                        <button 
                                          onClick={confirmJoinEvent}
                                          className="flex-[2] py-2.5 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-500/20"
                                        >
                                          Get OTP
                                        </button>
                                      </div>
                                    </div>
                                  );
                                }

                                return (
                                  <button 
                                    disabled={isFull || (statusInfo.status !== 'live' && statusInfo.status !== 'upcoming')}
                                    onClick={() => handleJoinEvent(event.id)}
                                    className={`w-full py-3 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 relative overflow-hidden group/btn ${
                                      (isFull || (statusInfo.status !== 'live' && statusInfo.status !== 'upcoming'))
                                        ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed dark:bg-slate-800 dark:border-slate-700'
                                        : 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:bg-indigo-700 active:scale-95'
                                    }`}
                                  >
                                    {isFull ? 'Full' : statusInfo.status === 'upcoming' ? 'Join Upcoming' : 'Join Now'}
                                    {!isFull && (statusInfo.status === 'live' || statusInfo.status === 'upcoming') && (
                                      <motion.div 
                                        animate={{ x: ['-100%', '200%'] }}
                                        transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"
                                      />
                                    )}
                                  </button>
                                );
                              })()}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Participants List Modal Test */}
      <AnimatePresence>
        {viewingParticipantsEventId && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-[250] p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-gradient-to-b from-slate-900 to-slate-950 border border-white/10 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                <div>
                  <h3 className="text-xl font-black text-white flex items-center gap-2">
                    <Users size={20} className="text-emerald-400" />
                    Joined Participants
                  </h3>
                  <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mt-1">
                    {events.find(e => e.id === viewingParticipantsEventId)?.name}
                  </p>
                </div>
                <button 
                  onClick={() => setViewingParticipantsEventId(null)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/60"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide smooth-scroll">
                {getRecentParticipants(events.find(e => e.id === viewingParticipantsEventId)?.participants || []).map((p) => (
                  <div key={p.userId} className="flex items-center gap-4 p-4 bg-white/5 rounded-3xl border border-white/5 hover:border-white/10 transition-all group">
                    <div className="shrink-0">
                      <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-white/10 overflow-hidden shadow-lg group-hover:border-amber-500/50 transition-all">
                        {p.user?.profilePic ? (
                          <img src={p.user.profilePic} alt={p.user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <UserIcon size={24} className="m-auto mt-3 text-slate-600" />
                        )}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-start">
                        <p className="text-base font-black text-white truncate group-hover:text-amber-400 transition-colors">{p.user?.name || 'Unknown'}</p>
                        <div className="flex flex-col items-end">
                          <span className="text-[8px] font-black text-white/30 uppercase tracking-widest">Joined</span>
                          <p className="text-[10px] font-black text-amber-500/80">
                            {new Date(p.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider">ID: {p.userId}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <div className="bg-indigo-500/20 px-2 py-0.5 rounded-lg border border-indigo-500/20">
                          <p className="text-[10px] font-black text-indigo-400 truncate">Song: {p.songTitle}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-white/5 border-t border-white/10">
                <button 
                  onClick={() => setViewingParticipantsEventId(null)}
                  className="w-full py-3 bg-white/10 hover:bg-white/20 text-white font-black rounded-2xl transition-all text-xs uppercase tracking-widest"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showEventRankingId && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-[250] p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-gradient-to-b from-slate-900 to-slate-950 border border-white/10 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                <div>
                  <h3 className="text-xl font-black text-white flex items-center gap-2">
                    <Trophy size={20} className="text-amber-400" />
                    Event Rankings
                  </h3>
                  <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mt-1">
                    {events.find(e => e.id === showEventRankingId)?.name}
                  </p>
                </div>
                <button 
                  onClick={() => setShowEventRankingId(null)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/60"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide smooth-scroll">
                {getRankedParticipants(events.find(e => e.id === showEventRankingId)?.participants || []).map((p, index) => (
                  <div key={p.userId} className="flex items-center gap-4 p-4 bg-white/5 rounded-3xl border border-white/5 hover:border-white/10 transition-all group">
                    <div className="shrink-0 relative">
                      <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-white/10 overflow-hidden shadow-lg group-hover:border-amber-500/50 transition-all">
                        {p.user?.profilePic ? (
                          <img src={p.user.profilePic} alt={p.user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <UserIcon size={24} className="m-auto mt-3 text-slate-600" />
                        )}
                      </div>
                      <div className={`absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shadow-lg border-2 border-slate-900 ${
                        index === 0 ? 'bg-gradient-to-br from-amber-300 to-amber-600 text-white' :
                        index === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-500 text-white' :
                        index === 2 ? 'bg-gradient-to-br from-orange-400 to-orange-700 text-white' :
                        'bg-slate-700 text-slate-300'
                      }`}>
                        {index + 1}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-start">
                        <p className="text-base font-black text-white truncate group-hover:text-amber-400 transition-colors">{p.user?.name || 'Unknown'}</p>
                        <div className="flex flex-col items-end">
                          <span className="text-[8px] font-black text-white/30 uppercase tracking-widest">Score</span>
                          <p className="text-sm font-black text-amber-500">{p.totalScore}</p>
                        </div>
                      </div>
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider">ID: {p.userId}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <div className="bg-indigo-500/20 px-2 py-0.5 rounded-lg border border-indigo-500/20">
                          <p className="text-[10px] font-black text-indigo-400 truncate">Song: {p.songTitle}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 bg-white/5 border-t border-white/10">
                <button 
                  onClick={() => setShowEventRankingId(null)}
                  className="w-full py-3 bg-white/10 hover:bg-white/20 text-white font-black rounded-2xl transition-all text-xs uppercase tracking-widest"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {joiningEventId && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl max-w-md w-full border dark:border-slate-800"
            >
              <h3 className="text-2xl font-black text-slate-800 dark:text-white mb-2">इवेंट जॉइन करें (Join Event)</h3>
              <p className="text-sm font-bold text-slate-500 mb-6">कृपया अपने गाने का टाइटल लिखें जिसे आप इस इवेंट में गाना चाहते हैं।</p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Song Title</label>
                  <input 
                    type="text" 
                    value={joiningSongTitle}
                    onChange={e => setJoiningSongTitle(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Enter your song title"
                    autoFocus
                  />
                </div>
                
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setJoiningEventId(null)}
                    className="flex-1 py-4 rounded-2xl font-black text-slate-500 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={confirmJoinEvent}
                    className="flex-1 py-4 rounded-2xl font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    Join Now
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Modal */}
      <ReportModal 
        isOpen={reportConfig.isOpen}
        onClose={() => setReportConfig(prev => ({ ...prev, isOpen: false }))}
        targetType={reportConfig.targetType}
        targetId={reportConfig.targetId}
        reportedUserId={reportConfig.reportedUserId}
      />

      {/* Alert Message Modal */}
      {alertMessage && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl max-w-sm w-full text-center border dark:border-slate-800"
          >
            <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto mb-6">
              <Star size={32} fill="currentColor" />
            </div>
            <p className="mb-6 text-slate-600 dark:text-slate-400 font-bold text-sm leading-relaxed">{alertMessage}</p>
            <button onClick={() => setAlertMessage(null)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-indigo-500/20 transition-all">OK</button>
          </motion.div>
        </div>
      )}

      {/* Help Center Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-2xl border dark:border-slate-800"
            >
              <div className="p-6 sm:p-8">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-2xl text-red-600 dark:text-red-400">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-2xl text-red-600 dark:text-red-400">
                          <Info size={24} />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">Help Center</h3>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Send Request to Admin</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowHelpModal(false)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Your Message</label>
                    <textarea
                      value={helpMessage}
                      onChange={(e) => setHelpMessage(e.target.value)}
                      placeholder="Type your message here..."
                      className="w-full h-40 px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-3xl font-bold text-sm focus:ring-2 focus:ring-red-500 outline-none transition-all resize-none shadow-inner"
                    />
                  </div>

                  <button 
                    onClick={handleHelpRequest}
                    className="w-full bg-red-600 hover:bg-red-700 text-white py-5 rounded-[1.5rem] font-black text-sm uppercase tracking-widest transition-all shadow-lg shadow-red-500/25 flex items-center justify-center gap-3"
                  >
                    Send Request
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Ranking History Modal */}
      <AnimatePresence>
        {showRankingHistoryModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl h-[80vh] rounded-[2.5rem] overflow-hidden shadow-2xl border dark:border-slate-800 flex flex-col"
            >
              <div className="p-6 sm:p-8 border-b dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900 z-10 shrink-0">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-2xl text-amber-600 dark:text-amber-400">
                    <Trophy size={28} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Ranking History</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">Past Event Winners</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowRankingHistoryModal(false);
                    setSelectedRankingHistoryId(null);
                  }}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50/50 dark:bg-slate-950/30">
                {!selectedRankingHistoryId ? (
                  <div className="space-y-4">
                    {rankingHistory.length === 0 ? (
                      <div className="py-20 text-center">
                        <Calendar size={48} className="mx-auto mb-4 text-slate-300 dark:text-slate-800" />
                        <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">No history available yet</p>
                      </div>
                    ) : (
                      [...rankingHistory].reverse().map((entry) => (
                        <button
                          key={entry.eventId}
                          onClick={() => setSelectedRankingHistoryId(entry.eventId)}
                          className="w-full text-left p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-amber-400/50 transition-all group flex justify-between items-center"
                        >
                          <div className="flex-1 min-w-0">
                            <h4 className="font-black text-slate-900 dark:text-white text-base group-hover:text-amber-600 transition-colors truncate">{entry.eventName}</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                              {new Date(entry.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <div className="text-right">
                              <div className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Winners</div>
                              <div className="flex -space-x-2 mt-1">
                                {entry.topSingers.slice(0, 3).map((s, i) => (
                                  <div key={i} className="w-7 h-7 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-800 overflow-hidden shadow-sm">
                                    {s.profilePic ? <img src={s.profilePic} className="w-full h-full object-cover" /> : <UserIcon size={12} className="w-full h-full p-1.5" />}
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 group-hover:text-amber-500 group-hover:bg-amber-50 dark:group-hover:bg-amber-900/20 transition-all">
                              <ArrowRight size={20} />
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <button 
                      onClick={() => setSelectedRankingHistoryId(null)}
                      className="flex items-center gap-2 text-[10px] font-black text-indigo-500 uppercase tracking-widest hover:text-indigo-600 transition-all mb-2"
                    >
                      <ArrowRight size={14} className="rotate-180" /> Back to History
                    </button>
                    
                    {rankingHistory.find(h => h.eventId === selectedRankingHistoryId)?.topSingers.map((singer) => (
                      <div key={singer.userId} className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                        {singer.rank <= 3 && (
                          <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                            singer.rank === 1 ? 'bg-yellow-400' :
                            singer.rank === 2 ? 'bg-slate-300' : 'bg-orange-300'
                          }`} />
                        )}
                        <div className={`w-10 h-10 shrink-0 font-black text-sm flex items-center justify-center rounded-2xl ${
                          singer.rank === 1 ? 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400' :
                          singer.rank === 2 ? 'bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-400' :
                          singer.rank === 3 ? 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400' :
                          'bg-slate-50 dark:bg-slate-800 text-slate-400'
                        }`}>
                          #{singer.rank}
                        </div>
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden border-2 border-white dark:border-slate-800 shadow-sm shrink-0">
                          {singer.profilePic ? (
                            <img src={singer.profilePic} alt={singer.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <UserIcon size={20} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h5 className="font-black text-slate-900 dark:text-white text-sm truncate">{singer.name}</h5>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ID: {singer.userId}</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1.5 font-black text-slate-900 dark:text-white text-base">
                            {singer.score} <Star size={14} className="text-amber-500 fill-amber-500" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
