import React, { useState } from 'react';
import { useStore } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Clock, CheckCircle2, AlertCircle, Coins, X, ArrowRight, User, Hash, Calendar, Wallet, Power, Info, Landmark, ClipboardList, Search, Users as UsersIcon, Trophy, Crown, ShieldAlert } from 'lucide-react';
import OfficialDashboard from './OfficialDashboard';
import ReportModal from './ReportModal';

export default function JudgeDashboard() {
  const { currentUser, assignments, setAssignments, users, setUsers, payoutRequests, setPayoutRequests, helpRequests, setHelpRequests, setCurrentUser, profileBackground, bannedWithdrawalCountries, events } = useStore();
  const [activeTab, setActiveTab] = useState<'pending' | 'history' | 'payouts'>('pending');
  const [showCoinModal, setShowCoinModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');
  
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

  const [showSettings, setShowSettings] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [showFullUsersModal, setShowFullUsersModal] = useState(false);
  const [showRankingModal, setShowRankingModal] = useState(false);
  const [modalSearch, setModalSearch] = useState('');
  const [modalFilter, setModalFilter] = useState<'all' | 'singer' | 'judge'>('all');

  const myAssignments = assignments.filter(a => a.judgeId === currentUser?.id);
  const pending = myAssignments.filter(a => a.status === 'pending');
  const history = myAssignments.filter(a => a.status === 'graded').sort((a, b) => new Date(b.gradeDate!).getTime() - new Date(a.gradeDate!).getTime());
  const myPayouts = payoutRequests.filter(pr => pr.judgeId === currentUser?.id).sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());

  const redeemed = currentUser?.redeemedCoins || 0;
  const currentCoins = history.length - redeemed;

  const allTransactions = [
    ...history.map(h => ({
      id: h.id,
      type: 'earning' as const,
      amount: 1,
      date: h.gradeDate!,
      singerId: h.singerId
    })),
    ...myPayouts.map(p => ({
      id: p.id,
      type: 'payout' as const,
      amount: p.amount,
      date: p.requestDate,
      status: p.status
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const [isOfficialMode, setIsOfficialMode] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [paymentInput, setPaymentInput] = useState(currentUser?.paymentDetails || '');

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
    u.id.toLowerCase().includes(userSearch.toLowerCase())
  );

  const modalFilteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(modalSearch.toLowerCase()) || 
                         u.id.toLowerCase().includes(modalSearch.toLowerCase());
    const matchesFilter = modalFilter === 'all' || u.role === modalFilter;
    return matchesSearch && matchesFilter;
  });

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

  const handleToggleOnline = () => {
    if (!currentUser) return;
    const newStatus = !currentUser.isOnline;
    const updatedUser = { ...currentUser, isOnline: newStatus };
    
    // Update global users list
    setUsers(users.map(u => u.id === currentUser.id ? updatedUser : u));
    // Update local currentUser
    setCurrentUser(updatedUser);
    
    setAlertMessage(newStatus ? 'अब आप ऑनलाइन हैं और असाइनमेंट पा सकते हैं।' : 'अब आप ऑफलाइन हैं।');
  };

  const handleSavePayment = () => {
    if (currentUser) {
      const updatedUser = { ...currentUser, paymentDetails: paymentInput };
      const updatedUsers = users.map(u => 
        u.id === currentUser.id ? updatedUser : u
      );
      setUsers(updatedUsers);
      setCurrentUser(updatedUser);
      setAlertMessage('मेरा अकाउंट सेव हो गया है! (My account has been saved!)');
    }
  };

  const handleSubmit = (assignmentId: string) => {
    if (currentUser?.isBanned) {
      setAlertMessage('आप बैन हो चुके हैं, मार्किंग नहीं दे सकते!');
      return;
    }

    const score = scores[assignmentId];
    const comment = comments[assignmentId];
    
    if (!score || score < 1 || score > 10) {
      setAlertMessage('कृपया 1 से 10 के बीच स्कोर दें। (Please give a score between 1 and 10)');
      return;
    }

    const assignment = assignments.find(a => a.id === assignmentId);
    const singerEvent = events.find(e => e.status === 'live' && e.participants.some(p => p.userId === assignment?.singerId));
    const currentRound = singerEvent?.currentRound;

    setAssignments(prev => {
      // Update the current assignment
      const updated = prev.map(a => {
        if (a.id === assignmentId) {
          return {
            ...a,
            status: 'graded',
            score,
            comment: comment || '',
            gradeDate: new Date().toISOString(),
            round: currentRound
          };
        }
        return a;
      });
      
      // Remove other pending assignments for this singer (so they are removed from other judges)
      if (assignment) {
        return updated.filter(a => !(a.singerId === assignment.singerId && a.status === 'pending' && a.id !== assignmentId));
      }
      return updated;
    });
  };

  const handlePayout = () => {
    if (!currentUser?.paymentDetails && !paymentInput) {
      setAlertMessage('कृपया पहले अपनी पेमेंट डिटेल्स (UPI/Bank) सेव करें!');
      return;
    }
    if (currentCoins >= 50 && currentUser) {
      const paymentInfo = paymentInput || currentUser.paymentDetails || '';
      
      const newRequest = {
        id: `PR${Date.now()}${Math.random().toString(36).substring(2, 5)}`,
        judgeId: currentUser.id,
        amount: currentCoins,
        paymentDetails: paymentInfo,
        requestDate: new Date().toISOString(),
        status: 'pending' as const
      };
      
      setPayoutRequests(prev => [...prev, newRequest]);

      const updatedUser = { ...currentUser, redeemedCoins: (currentUser.redeemedCoins || 0) + currentCoins, paymentDetails: paymentInfo };
      const updatedUsers = users.map(u => u.id === currentUser.id ? updatedUser : u);
      setUsers(updatedUsers);
      setCurrentUser(updatedUser);
      setShowCoinModal(false);
      setAlertMessage(`बधाई हो! आपने ${currentCoins} गोल्ड कॉइन्स (₹${currentCoins}) का पे-आउट रिक्वेस्ट कर दिया है। एडमिन जल्द ही इसे प्रोसेस करेंगे।`);
    } else {
      setAlertMessage('पे-आउट के लिए कम से कम 50 गोल्ड कॉइन्स (₹50) होने चाहिए!');
    }
  };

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

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 max-w-5xl mx-auto">
      {currentUser?.isOfficial && (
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
            key="judge"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
        animate={{ opacity: 1, y: 0 }} 
        className={`relative p-4 sm:p-6 rounded-[2.5rem] shadow-md border flex flex-col gap-4 sm:gap-6 overflow-hidden ${currentUser?.isBanned ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-white dark:bg-slate-900 border dark:border-slate-800'}`}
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
        {/* Top Row: Profile Info + Coins + Bank */}
        <div className="relative z-10 flex items-center justify-between gap-2 sm:gap-4">
          {/* 1. Left: DP + Name */}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-16 sm:h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 overflow-hidden border-2 border-white dark:border-slate-800 shrink-0 shadow-sm">
              {currentUser?.profilePic ? (
                <img src={currentUser.profilePic} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                <User size={20} className="sm:w-8 sm:h-8" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-black text-slate-900 dark:text-white text-xs sm:text-xl leading-tight">{currentUser?.name}</h2>
                {currentUser?.isOfficial && (
                  <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                    <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                    VJ
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[8px] sm:text-[10px] font-mono font-bold text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-1.5 py-0.5 rounded-md">
                  #{currentUser?.id}
                </span>
                <p className="text-[8px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest">Judge</p>
                {currentUser?.gender && (
                  <span className="text-[7px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    • {currentUser.gender}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 2. Right: Gold Coins (Large) */}
          <div className="flex flex-col items-center shrink-0">
            <button 
              onClick={() => setShowCoinModal(true)}
              className="group"
            >
              <div className="bg-gradient-to-br from-amber-400 to-orange-500 px-3 sm:px-6 py-1.5 sm:py-3 rounded-xl sm:rounded-2xl shadow-lg shadow-orange-500/20 flex items-center gap-1.5 sm:gap-3 transition-transform active:scale-95">
                <span className="text-base sm:text-3xl font-black text-white leading-none">₹{currentCoins}</span>
                <Coins size={14} fill="white" className="sm:w-6 sm:h-6 text-white group-hover:rotate-12 transition-transform" />
              </div>
            </button>
          </div>
          
          {/* 4. Far Right: Bank Option */}
          <div className="shrink-0 flex items-center gap-2">
            <button 
              onClick={() => openReport('Judge Profile', currentUser?.id || '', currentUser?.id || '')}
              className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
              title="Report Profile"
            >
              <ShieldAlert size={18} className="sm:w-6 sm:h-6" />
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all shadow-sm flex flex-col items-center gap-1 ${showSettings ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50'}`}
            >
              <Landmark size={18} className="sm:w-6 sm:h-6" />
              <span className="hidden sm:block text-[9px] font-black uppercase tracking-widest">Bank/UPI</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Large Online/Offline Toggle */}
        <div className="relative z-10 pt-2 border-t dark:border-slate-800/50">
          <button
            onClick={handleToggleOnline}
            className={`w-full py-3 sm:py-4 rounded-2xl border transition-all shadow-md flex items-center justify-center gap-3 group ${
              currentUser?.isOnline === true 
                ? 'bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/20' 
                : 'bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500'
            }`}
          >
            <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${currentUser?.isOnline === true ? 'bg-white animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-slate-300 dark:bg-slate-600'}`} />
            <span className="text-xs sm:text-sm font-black uppercase tracking-[0.2em]">{currentUser?.isOnline === true ? 'You are Online' : 'You are Offline'}</span>
            <Power size={16} className={`sm:w-5 sm:h-5 transition-transform group-hover:scale-110 ${currentUser?.isOnline === true ? 'opacity-100' : 'opacity-40'}`} />
          </button>
        </div>

        {/* Bottom Thin Gold Line */}
        <div className="absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-30" />
      </motion.div>

      {/* Profile Settings Section */}
      {showSettings && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border dark:border-slate-800 shadow-sm overflow-hidden"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400">
              <Wallet size={18} />
            </div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Profile & Payment Settings</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">UPI / Bank Details</label>
              <div className="relative">
                <input
                  type="text"
                  value={paymentInput}
                  onChange={(e) => setPaymentInput(e.target.value)}
                  placeholder="Enter UPI ID (e.g. name@upi)"
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-inner"
                />
                {currentUser?.paymentDetails && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500 flex items-center gap-1">
                    <span className="text-[8px] font-black uppercase tracking-tighter">Saved</span>
                    <CheckCircle2 size={16} />
                  </div>
                )}
              </div>
              {currentUser?.paymentDetails && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 p-3 rounded-2xl">
                  <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-1">मेरा अकाउंट सेव हो गया है!</p>
                  <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 break-all">{currentUser.paymentDetails}</p>
                </div>
              )}
              <button 
                onClick={handleSavePayment}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-indigo-500/20"
              >
                {currentUser?.paymentDetails ? 'Update Payment Details' : 'Save Payment Details'}
              </button>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-3xl border dark:border-slate-800">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Account Info</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-500">Judge ID:</span>
                  <span className="text-slate-800 dark:text-slate-200">{currentUser?.id}</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-500">Total Graded:</span>
                  <span className="text-slate-800 dark:text-slate-200">{history.length}</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-500">Total Redeemed:</span>
                  <span className="text-slate-800 dark:text-slate-200">₹{currentUser?.redeemedCoins || 0}</span>
                </div>
                <div className="pt-2 border-t dark:border-slate-800 mt-2">
                  <p className="text-[10px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest">Rate: 1 Coin = ₹1</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {currentUser?.isBanned && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 p-5 rounded-3xl font-bold flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <AlertCircle size={28} className="shrink-0" />
            <p className="text-sm sm:text-base">आप बैन हो चुके हैं, असाइनमेंट नहीं मिलेगा। एडमिन से बात करें। (You are banned, will not receive assignments. Contact admin.)</p>
          </div>
          <button 
            onClick={() => setShowHelpModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-500/20 flex items-center gap-2"
          >
            <Info size={16} /> Help Center
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Prominent Search Bar Trigger & Ranking Button */}
          <div className="max-w-2xl mx-auto w-full px-2 mb-4 flex gap-2">
            <button 
              onClick={() => setShowFullUsersModal(true)}
              className="flex-[2] group relative flex items-center gap-3 p-1 bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800 rounded-2xl shadow-sm hover:border-indigo-500 dark:hover:border-indigo-500 transition-all active:scale-[0.98]"
            >
              <div className="flex-1 flex items-center gap-3 px-4 py-2">
                <Search className="text-slate-400 group-hover:text-indigo-500 transition-colors" size={18} />
                <span className="text-slate-500 dark:text-slate-400 font-bold text-sm uppercase tracking-wider text-left truncate">
                  Search User...
                </span>
              </div>
              <div className="mr-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 p-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <UsersIcon size={18} />
              </div>
            </button>
            <button 
              onClick={() => setShowRankingModal(true)}
              className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-2xl shadow-sm hover:shadow-md transition-all font-bold text-xs sm:text-sm active:scale-[0.98]"
            >
              <Trophy size={18} /> <span className="hidden sm:inline">Top</span> Ranking
            </button>
          </div>
          <div className="flex flex-wrap justify-start items-center gap-2 border-b dark:border-slate-800 pb-0 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('pending')}
              className={`flex items-center gap-2 px-4 py-3 font-black text-xs uppercase tracking-widest transition-all border-b-2 ${activeTab === 'pending' ? 'text-indigo-600 border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/20' : 'text-slate-400 border-transparent hover:text-slate-600 dark:hover:text-slate-200'}`}
            >
              <Clock size={16} /> Pending ({pending.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-4 py-3 font-black text-xs uppercase tracking-widest transition-all border-b-2 ${activeTab === 'history' ? 'text-indigo-600 border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/20' : 'text-slate-400 border-transparent hover:text-slate-600 dark:hover:text-slate-200'}`}
            >
              <CheckCircle2 size={16} /> Complete ({history.length})
            </button>
            <button
              onClick={() => setActiveTab('payouts')}
              className={`flex items-center gap-2 px-4 py-3 font-black text-xs uppercase tracking-widest transition-all border-b-2 ${activeTab === 'payouts' ? 'text-indigo-600 border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/20' : 'text-slate-400 border-transparent hover:text-slate-600 dark:hover:text-slate-200'}`}
            >
              <Wallet size={16} /> Payouts
            </button>
          </div>

          {activeTab === 'pending' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pending.length === 0 && (
                <div className="col-span-full bg-white dark:bg-slate-900 p-12 rounded-3xl text-center border dark:border-slate-800">
                  <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-5 rounded-full mb-4 text-slate-400">
                    <CheckCircle2 size={40} />
                  </div>
                  <h3 className="text-xl font-black text-slate-800 dark:text-white">All Caught Up!</h3>
                  <p className="text-slate-500 font-bold mt-2 text-sm">कोई पेंडिंग असाइनमेंट नहीं है।</p>
                </div>
              )}
              {pending.map(assignment => {
                const singer = users.find(u => u.id === assignment.singerId);
                if (!singer) return null;

                return (
                  <motion.div key={assignment.id} layout className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 flex flex-col">
                    <div className="flex justify-between items-start mb-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 overflow-hidden border dark:border-slate-800 shrink-0">
                          {singer.profilePic ? (
                            <img src={singer.profilePic} alt={singer.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User size={20} />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-black text-slate-800 dark:text-white leading-tight">{singer.name}</h3>
                            {singer.isOfficial && (
                              <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0 flex items-center gap-1">
                                <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                                VJ
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 mt-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-lg">Singer: {singer.id}</span>
                            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-lg">Assign: {assignment.id}</span>
                          </div>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            openReport('Live Streaming/Marking', assignment.id, singer.id);
                          }}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all text-slate-400 hover:text-rose-500"
                        >
                          <ShieldAlert size={16} />
                        </button>
                      </div>
                      {singer.isBanned && (
                        <span className="flex items-center gap-1 bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 text-[10px] px-2 py-0.5 rounded-lg font-black uppercase tracking-wider">
                          <AlertCircle size={12} /> Banned
                        </span>
                      )}
                    </div>

                    <div className="space-y-5 flex-grow">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Score (1-10)</label>
                        <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-2xl border dark:border-slate-800 justify-between">
                          {[1,2,3,4,5,6,7,8,9,10].map(num => (
                            <button
                              key={num}
                              onClick={() => setScores({...scores, [assignment.id]: num})}
                              className={`p-1 rounded-lg transition-all transform hover:scale-110 ${scores[assignment.id] >= num ? 'text-amber-500 drop-shadow-sm' : 'text-slate-300 dark:text-slate-700 hover:text-amber-200'}`}
                            >
                              <Star size={20} fill={scores[assignment.id] >= num ? 'currentColor' : 'none'} />
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Comment</label>
                        <textarea 
                          value={comments[assignment.id] || ''}
                          onChange={e => setComments({...comments, [assignment.id]: e.target.value})}
                          className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none transition-all"
                          rows={3}
                          placeholder="Write your feedback here..."
                        />
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t dark:border-slate-800">
                      <button 
                        onClick={() => handleSubmit(assignment.id)}
                        disabled={singer.isBanned || currentUser?.isBanned}
                        className="w-full flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:dark:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-black py-3.5 px-4 rounded-2xl transition-all shadow-lg shadow-indigo-500/20"
                      >
                        <CheckCircle2 size={18} /> Submit Score
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-8">
              {/* Current Event History */}
              <div>
                <div className="flex items-center gap-2 mb-4 px-1">
                  <div className="w-1 h-3.5 bg-emerald-500 rounded-full" />
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">वर्तमान स्कोरिंग (Live Results)</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {history.length === 0 && (
                    <div className="col-span-full py-10 text-center bg-white/50 dark:bg-slate-900/50 rounded-3xl border border-dashed dark:border-slate-800">
                      <Clock size={32} className="mx-auto mb-2 opacity-10" />
                      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">कोई डेटा उपलब्ध नहीं</p>
                    </div>
                  )}
                  {history.map(assignment => {
                    const singer = users.find(u => u.id === assignment.singerId);
                    return (
                      <div key={assignment.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 space-y-4 hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden border dark:border-slate-800 shrink-0">
                              {singer?.profilePic ? (
                                <img src={singer.profilePic} alt={singer.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <span className="font-black text-xs">{singer?.name?.charAt(0) || 'S'}</span>
                              )}
                            </div>
                            <div className="flex flex-col items-start gap-1">
                              <div className="flex items-center gap-2">
                                <div className="font-black text-slate-900 dark:text-white text-sm leading-tight">{singer?.name}</div>
                                {singer?.isOfficial && (
                                  <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0 flex items-center gap-1">
                                    <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                                    VJ
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Singer: {singer?.id}</div>
                                <div className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest leading-none">ID: {assignment.id}</div>
                                {assignment.round && (
                                  <div className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md leading-none ${
                                    assignment.round.toLowerCase().includes('1') ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                                    assignment.round.toLowerCase().includes('2') ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' :
                                    assignment.round.toLowerCase().includes('3') ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' :
                                    'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400'
                                  }`}>
                                    {assignment.round}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-1.5 font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2.5 py-1 rounded-xl text-xs">
                              {assignment.score} <Star size={14} fill="currentColor" />
                            </div>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                openReport('Performance', assignment.id, singer?.id || '');
                              }}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all text-slate-400 hover:text-rose-500"
                            >
                              <ShieldAlert size={14} />
                            </button>
                          </div>
                        </div>
                        
                        {assignment.comment && (
                          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed italic min-h-[60px]">
                            "{assignment.comment}"
                          </div>
                        )}
                        <div className="flex justify-between items-center text-[8px] font-bold text-slate-400 uppercase tracking-widest pt-2 border-t dark:border-slate-800/20">
                          <span>GRADED ON</span>
                          <span className="text-indigo-500">{new Date(assignment.gradeDate!).toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myPayouts.length === 0 && (
                <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                  कोई पेआउट रिक्वेस्ट नहीं है। (No payout requests found)
                </div>
              )}
              {myPayouts.map(req => (
                <div key={req.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 space-y-4 hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${req.status === 'paid' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400'}`}>
                        {req.status === 'paid' ? <CheckCircle2 size={20} /> : <Clock size={20} />}
                      </div>
                      <div>
                        <div className="font-black text-slate-900 dark:text-white text-sm leading-tight">{req.status === 'paid' ? 'Paid' : 'Pending'}</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{req.id}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-amber-600 dark:text-amber-400">₹{req.amount}</div>
                      <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{req.amount} Coins</div>
                    </div>
                  </div>
                  
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border dark:border-slate-800/50">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Payment Details</div>
                    <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 break-all leading-relaxed">
                      {req.paymentDetails}
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t dark:border-slate-800">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Requested: {new Date(req.requestDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                    </div>
                    {req.status === 'paid' && req.paidDate && (
                      <div className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                        Paid: {new Date(req.paidDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showCoinModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl max-w-md w-full overflow-hidden flex flex-col h-[80vh] border border-white/20 dark:border-slate-800 relative"
          >
            {/* Header Section - Centered & Prominent */}
            <div className="pt-12 pb-8 bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent relative overflow-hidden shrink-0">
              <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(245,158,11,0.2),transparent_70%)] pointer-events-none" />
              
              <button 
                onClick={() => setShowCoinModal(false)}
                className="absolute top-6 right-8 p-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl shadow-sm hover:scale-110 transition-all text-slate-500 hover:text-slate-900 dark:hover:text-white z-10"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center text-center relative z-0">
                <motion.div 
                  animate={{ 
                    scale: [1, 1.05, 1],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ 
                    duration: 4, 
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="bg-gradient-to-br from-amber-400 to-orange-500 p-4 rounded-[1.8rem] text-white mb-4 shadow-lg shadow-orange-500/30"
                >
                  <Coins size={32} strokeWidth={2.5} />
                </motion.div>
                
                <h2 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em] mb-1">Total Balance</h2>
                <div className="flex flex-col items-center">
                  <span className="text-8xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                    ₹{currentCoins}
                  </span>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-amber-500 font-black text-xs uppercase tracking-widest">₹1 = 1 Gold Coin</span>
                    <div className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="text-slate-400 dark:text-slate-600 font-bold text-[10px] uppercase tracking-widest">Value: ₹{currentCoins}</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Scrollable Content - Unified Transaction History */}
            <div className="px-6 pb-32 flex-grow overflow-y-auto no-scrollbar space-y-6 bg-gradient-to-b from-transparent to-slate-50/50 dark:to-slate-950/20">
              
              <div className="space-y-3 pt-4">
                <div className="flex items-center justify-between px-3">
                  <h3 className="font-black text-slate-400 dark:text-slate-500 flex items-center gap-2 text-[10px] uppercase tracking-widest">
                    <ClipboardList size={12} /> Transaction History
                  </h3>
                </div>

                <div className="space-y-2">
                  {allTransactions.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50/50 dark:bg-slate-800/20 rounded-[2rem] border border-dashed border-slate-200 dark:border-slate-800">
                      <p className="text-slate-400 font-bold text-[10px] italic">No transactions yet.</p>
                    </div>
                  ) : (
                    allTransactions.map(item => {
                      if (item.type === 'earning') {
                        const singer = users.find(u => u.id === item.singerId);
                        return (
                          <div key={item.id} className="flex justify-between items-center bg-white dark:bg-slate-800/30 p-3 px-4 rounded-2xl border border-slate-50 dark:border-slate-800/50 shadow-sm">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <Star size={14} fill="currentColor" />
                              </div>
                              <div>
                                <p className="font-black text-[11px] text-slate-800 dark:text-white leading-tight">
                                  {singer?.name || 'Singer'} को मार्किंग दी
                                </p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                  {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-black text-emerald-600 dark:text-emerald-400 text-xs">+1 Coin</span>
                              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">₹1</p>
                            </div>
                          </div>
                        );
                      } else {
                        return (
                          <div 
                            key={item.id} 
                            className="flex justify-between items-center bg-rose-50/30 dark:bg-rose-900/10 p-3 px-4 rounded-2xl border border-rose-100/50 dark:border-rose-900/30 shadow-sm"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.status === 'paid' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400'}`}>
                                {item.status === 'paid' ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                              </div>
                              <div>
                                <p className="font-black text-xs text-slate-800 dark:text-white leading-tight">
                                  {item.status === 'paid' ? 'Paid' : 'Payout Requested'}
                                </p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                  {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-black text-rose-600 dark:text-rose-400 text-sm">-₹{item.amount}</span>
                              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{item.amount} Coins</p>
                            </div>
                          </div>
                        );
                      }
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Fixed Bottom Actions - Solid & Balanced */}
            <div className="absolute bottom-0 left-0 w-full p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex gap-3 z-20 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
              {currentUser?.country && bannedWithdrawalCountries.includes(currentUser.country) ? (
                <div className="flex-[2] bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 font-black py-4 rounded-[1.5rem] flex justify-center items-center gap-2 text-[10px] uppercase tracking-widest border border-rose-200 dark:border-rose-800/50">
                  देश में बंद है (Banned in country)
                </div>
              ) : (
                <button 
                  onClick={handlePayout}
                  disabled={currentCoins < 50}
                  className="flex-[2] bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-black py-4 rounded-[1.5rem] transition-all shadow-lg shadow-emerald-500/20 flex justify-center items-center gap-2 text-[10px] uppercase tracking-widest"
                >
                  Withdraw ₹{currentCoins} {currentCoins < 50 && `(Need ₹50)`}
                </button>
              )}
              <button 
                onClick={() => {
                  setShowCoinModal(false);
                  setActiveTab('pending');
                }}
                className="flex-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-black py-4 rounded-[1.5rem] transition-all flex justify-center items-center gap-2 text-[10px] uppercase tracking-widest"
              >
                Earn <ArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        </div>
      )}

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
                    <User size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-700" />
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
                              <User size={20} />
                            )}
                          </div>
                        </div>
                        {user.isOnline && (
                          <div className="absolute bottom-0.5 right-0.5 bg-emerald-500 border-[2px] border-white dark:border-slate-900 rounded-full w-3.5 h-3.5 z-20 shadow-[0_0_10px_rgba(236,72,153,0.8)]" title="Online"></div>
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
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          openReport(user.role === 'judge' ? 'Judge Profile' : 'Singer Profile', user.id, user.id);
                        }}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-400 hover:text-rose-500"
                      >
                        <ShieldAlert size={16} />
                      </button>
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
                                  <User size={24} className="text-slate-400" />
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
                                  <User size={32} className="text-slate-400" />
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
                                  <User size={24} className="text-slate-400" />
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
                              <User size={16} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-bold text-slate-800 dark:text-white text-sm sm:text-base truncate leading-tight">{singer.name}</h4>
                              {singer.isOfficial && (
                                <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0 flex items-center gap-1">
                                  <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                                  Official
                                </span>
                              )}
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

      {alertMessage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-sm w-full border dark:border-slate-800"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-indigo-100 dark:bg-indigo-900/50 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Info size={20} />
              </div>
              <h3 className="text-lg font-black">सूचना</h3>
            </div>
            <p className="mb-6 text-slate-600 dark:text-slate-400 font-bold text-sm leading-relaxed">{alertMessage}</p>
            <button onClick={() => setAlertMessage(null)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-indigo-500/20 transition-all">OK</button>
          </motion.div>
        </div>
      )}

      <ReportModal 
        isOpen={reportConfig.isOpen}
        onClose={() => setReportConfig(prev => ({ ...prev, isOpen: false }))}
        targetType={reportConfig.targetType}
        targetId={reportConfig.targetId}
        reportedUserId={reportConfig.reportedUserId}
      />

      {/* Help Center Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] shadow-2xl max-w-md w-full border dark:border-slate-800"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400">
                    <Info size={20} />
                  </div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-widest">Help Center</h3>
                </div>
                <button onClick={() => setShowHelpModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-500"><X size={20} /></button>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-bold text-slate-500">एडमिन को अपनी समस्या बताएं। (Explain your issue to the admin.)</p>
                <textarea 
                  value={helpMessage}
                  onChange={(e) => setHelpMessage(e.target.value)}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none h-32 transition-all"
                  placeholder="Type your message here..."
                />
                <button 
                  onClick={handleHelpRequest}
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-500/20"
                >
                  Send Request
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
