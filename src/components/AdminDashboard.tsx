import React, { useState } from 'react';
import { useStore } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Edit2, Trash2, Ban, CheckCircle, Users, UserCheck, ClipboardList, Coins, X, User as UserIcon, Wallet, Globe, Smartphone, ArrowRight, Info, Edit3, Play, Landmark, BadgeCheck, Power, Calendar, Plus, ChevronDown, Trophy, Clock, Image as ImageIcon, ShieldAlert } from 'lucide-react';
import { Assignment, User, Event, Banner, Report, MarkingHistoryEntry, RankingHistoryEntry } from '../types';

export default function AdminDashboard() {
  const { users, setUsers, assignments, setAssignments, payoutRequests, setPayoutRequests, helpRequests, setHelpRequests, events, setEvents, banners, setBanners, reports, setReports, rankingHistory, setRankingHistory, bannedCountries, setBannedCountries, bannedWithdrawalCountries, setBannedWithdrawalCountries, bannedDevices, setBannedDevices, profileBackground, setProfileBackground } = useStore();
  const [activeTab, setActiveTab] = useState<'singers' | 'judges' | 'assignments' | 'payouts' | 'help' | 'events' | 'countries' | 'banners' | 'background' | 'pending_joins' | 'reports'>('singers');
  const [bgInput, setBgInput] = useState(profileBackground || '');
  const [otpInputs, setOtpInputs] = useState<{[key: string]: string}>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState<'all' | 'pending' | 'graded' | 'online_judge' | 'offline_judge' | 'low_score'>('all');
  const [payoutSearch, setPayoutSearch] = useState('');
  const [viewingSinger, setViewingSinger] = useState<User | null>(null);
  const [viewingJudge, setViewingJudge] = useState<User | null>(null);

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editId, setEditId] = useState('');
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [editAssignSingerId, setEditAssignSingerId] = useState('');
  const [editAssignJudgeId, setEditAssignJudgeId] = useState('');
  const [editAssignStatus, setEditAssignStatus] = useState<'pending' | 'graded'>('pending');
  const [editAssignScore, setEditAssignScore] = useState<number | ''>('');
  const [editAssignComment, setEditAssignComment] = useState('');
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<string | null>(null);
  const [deletingBannerId, setDeletingBannerId] = useState<string | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const [isCreatingBanner, setIsCreatingBanner] = useState(false);
  const [newBanner, setNewBanner] = useState({
    imageUrl: '',
    title: '',
    link: ''
  });
  const bannerFileRef = React.useRef<HTMLInputElement>(null);

  const [selectedSingerId, setSelectedSingerId] = useState('');
  const [selectedJudgeId, setSelectedJudgeId] = useState('');
  const [autoAssignSingerSearch, setAutoAssignSingerSearch] = useState('');
  const [manualAssignSingerSearch, setManualAssignSingerSearch] = useState('');
  const [autoAssignSelectedSingerId, setAutoAssignSelectedSingerId] = useState('');
  const [assignMode, setAssignMode] = useState<'auto' | 'manual'>('auto');

  // Event creation state
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [eventFilterTab, setEventFilterTab] = useState<'upcoming' | 'live' | 'ended'>('upcoming');
  const [selectingRoundEventId, setSelectingRoundEventId] = useState<string | null>(null);
  const [selectedRound, setSelectedRound] = useState('Round 1');
  const [newEvent, setNewEvent] = useState<{
    name: string;
    description: string;
    limit: number;
    date: string;
    durationDays: number;
    category: string;
    status: 'upcoming' | 'live' | 'ended';
    dailyStartTime: string;
  }>({
    name: '',
    description: '',
    limit: 100,
    date: '',
    durationDays: 1,
    category: 'General',
    status: 'upcoming',
    dailyStartTime: '18:00'
  });

  const handleReportAction = (reportId: string, action: 'approve' | 'reject') => {
    const report = reports.find(r => r.id === reportId);
    if (!report) return;

    if (action === 'approve') {
      // Ban the reported user
      setUsers(prev => prev.map(u => u.id === report.reportedUserId ? { ...u, isBanned: true } : u));
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'approved' } : r));
      setAlertMessage('यूजर को बैन कर दिया गया है। (User banned successfully.)');
    } else {
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'rejected' } : r));
      setAlertMessage('रिपोर्ट को रिजेक्ट कर दिया गया है। (Report rejected.)');
    }
  };

  const singers = users.filter(u => u.role === 'singer');
  const judges = users.filter(u => u.role === 'judge');

  const filteredSingers = singers.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.id.includes(searchQuery));
  const filteredJudges = judges.filter(j => j.name.toLowerCase().includes(searchQuery.toLowerCase()) || j.id.includes(searchQuery));

  const toggleBan = (id: string) => {
    setUsers(users.map(u => u.id === id ? { ...u, isBanned: !u.isBanned } : u));
  };

  const toggleOfficial = (id: string) => {
    setUsers(users.map(u => u.id === id ? { ...u, isOfficial: !u.isOfficial } : u));
  };

  const toggleOnline = (id: string) => {
    setUsers(users.map(u => u.id === id ? { ...u, isOnline: !u.isOnline } : u));
  };

  const confirmDelete = (id: string) => setDeletingUserId(id);
  const executeDelete = () => {
    if (deletingUserId) {
      setUsers(users.filter(u => u.id !== deletingUserId));
      setAssignments(assignments.filter(a => a.singerId !== deletingUserId && a.judgeId !== deletingUserId));
      setDeletingUserId(null);
    }
  };

  const confirmDeleteAssignment = (id: string) => setDeletingAssignmentId(id);
  const executeDeleteAssignment = () => {
    if (deletingAssignmentId) {
      setAssignments(assignments.filter(a => a.id !== deletingAssignmentId));
      setDeletingAssignmentId(null);
    }
  };

  const openEditModal = (id: string) => {
    const user = users.find(u => u.id === id);
    if (user) {
      setEditingUser(user);
      setEditName(user.name);
      setEditId(user.id);
    }
  };

  const saveEdit = () => {
    if (editingUser) {
      const oldId = editingUser.id;
      const newId = editId.trim() || oldId;

      // Check if new ID is already taken by someone else
      if (newId !== oldId && users.some(u => u.id === newId)) {
        setAlertMessage('यह आईडी पहले से ही किसी और के पास है। (This ID is already taken.)');
        return;
      }

      // Update Users
      setUsers(users.map(u => u.id === oldId ? { ...u, name: editName || u.name, id: newId } : u));

      // If ID changed, update all references in other states
      if (newId !== oldId) {
        // Update Assignments
        setAssignments(assignments.map(a => ({
          ...a,
          singerId: a.singerId === oldId ? newId : a.singerId,
          judgeId: a.judgeId === oldId ? newId : a.judgeId
        })));

        // Update Payout Requests
        setPayoutRequests(payoutRequests.map(p => ({
          ...p,
          judgeId: p.judgeId === oldId ? newId : p.judgeId
        })));

        // Update Help Requests
        setHelpRequests(helpRequests.map(h => ({
          ...h,
          userId: h.userId === oldId ? newId : h.userId
        })));

        // Update Events
        setEvents(events.map(e => ({
          ...e,
          participants: e.participants.map(p => p.userId === oldId ? { ...p, userId: newId } : p),
          pendingParticipants: e.pendingParticipants?.map(p => p.userId === oldId ? { ...p, userId: newId } : p)
        })));

        // Update Banned Devices
        if (bannedDevices && setBannedDevices) {
          setBannedDevices(bannedDevices.map(d => d.userId === oldId ? { ...d, userId: newId } : d));
        }
      }

      setEditingUser(null);
      setAlertMessage('यूजर अपडेट हो गया है। (User updated successfully.)');
    }
  };

  const openEditAssignmentModal = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setEditAssignSingerId(assignment.singerId);
    setEditAssignJudgeId(assignment.judgeId);
    setEditAssignStatus(assignment.status);
    setEditAssignScore(assignment.score !== null ? assignment.score : '');
    setEditAssignComment(assignment.comment || '');
  };

  const saveEditAssignment = () => {
    if (editingAssignment) {
      const updatedAssignments = assignments.map(a => {
        if (a.id === editingAssignment.id) {
          const isNewlyGraded = editAssignStatus === 'graded' && a.status === 'pending';
          return {
            ...a,
            singerId: editAssignSingerId,
            judgeId: editAssignJudgeId,
            status: editAssignStatus,
            score: editAssignScore === '' ? null : Number(editAssignScore),
            comment: editAssignComment || null,
            gradeDate: isNewlyGraded ? new Date().toISOString() : a.gradeDate
          };
        }
        return a;
      });
      setAssignments(updatedAssignments);
      setEditingAssignment(null);
      setAlertMessage('असाइनमेंट अपडेट हो गया! (Assignment updated!)');
    }
  };

  const handleAssignAll = (singerId: string) => {
    const singer = users.find(u => u.id === singerId);
    if (!singer) return;

    const matchingJudges = judges.filter(j => {
      const sGender = (singer.gender || 'male').toLowerCase();
      const jGender = (j.gender || 'male').toLowerCase();
      return jGender === sGender && j.isOnline === true && !j.isBanned;
    });

    if (matchingJudges.length === 0) {
      setAlertMessage(`कोई मैचिंग ${singer.gender === 'male' ? 'मेल' : 'फीमेल'} ऑनलाइन जज नहीं मिला! (No matching online ${singer.gender} judge found!)`);
      return;
    }

    const newAssignments: Assignment[] = [];
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}${String(today.getMonth() + 1).padStart(2, '0')}${today.getFullYear()}`;
    const prefix = `ANG${dateStr}`;
    
    let maxCounter = 0;
    assignments.forEach(a => {
      if (a.id.startsWith(prefix)) {
        const last4 = a.id.slice(-4);
        const num = parseInt(last4, 10);
        if (!isNaN(num) && num > maxCounter) {
          maxCounter = num;
        }
      }
    });
    
    let currentCounter = maxCounter > 0 ? maxCounter + 1 : 1001;

    matchingJudges.forEach(judge => {
      const existsPending = assignments.some(a => a.singerId === singerId && a.judgeId === judge.id && a.status === 'pending');
      if (!existsPending) {
        newAssignments.push({
          id: `${prefix}${String(currentCounter).padStart(4, '0')}`,
          singerId,
          judgeId: judge.id,
          status: 'pending',
          score: null,
          comment: null,
          assignDate: new Date().toISOString(),
          gradeDate: null
        });
        currentCounter++;
      }
    });
    if (newAssignments.length > 0) {
      setAssignments([...assignments, ...newAssignments]);
      setAlertMessage(`मैचिंग ${singer.gender === 'male' ? 'मेल' : 'फीमेल'} जजों को असाइन कर दिया गया है! (Assigned to matching ${singer.gender} judges!)`);
    } else {
      setAlertMessage('यह सिंगर पहले ही सभी मैचिंग जजों को असाइन किया जा चुका है। (This singer is already assigned to all matching judges.)');
    }
  };

  const handleManualAssign = () => {
    if (!selectedSingerId || !selectedJudgeId) {
      setAlertMessage('कृपया सिंगर और जज दोनों चुनें। (Please select both singer and judge.)');
      return;
    }

    const judge = users.find(u => u.id === selectedJudgeId);
    if (judge?.isBanned) {
      setAlertMessage('जज ID बैन है। (Judge ID is banned.)');
      return;
    }
    if (!judge?.isOnline) {
      setAlertMessage('ये जज ऑफलाइन है, असाइन नहीं भेज सकते! (This judge is offline, cannot send assignment!)');
      return;
    }

    const existsPending = assignments.some(a => a.singerId === selectedSingerId && a.judgeId === selectedJudgeId && a.status === 'pending');
    if (existsPending) {
      setAlertMessage('यह असाइनमेंट पहले से ही पेंडिंग है। (This assignment is already pending.)');
      return;
    }

    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}${String(today.getMonth() + 1).padStart(2, '0')}${today.getFullYear()}`;
    const prefix = `ANG${dateStr}`;
    
    let maxCounter = 0;
    assignments.forEach(a => {
      if (a.id.startsWith(prefix)) {
        const last4 = a.id.slice(-4);
        const num = parseInt(last4, 10);
        if (!isNaN(num) && num > maxCounter) {
          maxCounter = num;
        }
      }
    });
    
    const currentCounter = maxCounter > 0 ? maxCounter + 1 : 1001;
    const newId = `${prefix}${String(currentCounter).padStart(4, '0')}`;

    const newAssignment: Assignment = {
      id: newId,
      singerId: selectedSingerId,
      judgeId: selectedJudgeId,
      status: 'pending',
      score: null,
      comment: null,
      assignDate: new Date().toISOString(),
      gradeDate: null
    };

    setAssignments([...assignments, newAssignment]);
    setAlertMessage(`असाइनमेंट सफल! ID: ${newId}`);
    setSelectedSingerId('');
    setSelectedJudgeId('');
  };

  const handleCreateEvent = () => {
    if (!newEvent.name || !newEvent.date) {
      setAlertMessage('कृपया नाम और तारीख भरें। (Please fill name and date.)');
      return;
    }

    const event: Event = {
      id: 'EVT-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
      ...newEvent,
      participants: []
    };

    setEvents([...events, event]);
    setIsCreatingEvent(false);
    setNewEvent({ name: '', description: '', limit: 100, date: '', durationDays: 1, category: 'General', status: 'upcoming', dailyStartTime: '18:00' });
    setAlertMessage('इवेंट सफलतापूर्वक बनाया गया! (Event created successfully!)');
  };

  const updateEventStatus = (id: string, status: 'upcoming' | 'live' | 'ended') => {
    if (status === 'ended') {
      const eventEnding = events.find(e => e.id === id);
      if (eventEnding) {
        // Collect all graded assignments to build history
        const eventAssignments = assignments.filter(a => a.status === 'graded');

        // Update singers and judges history
        const updatedUsers = users.map(user => {
          if (user.role === 'singer') {
            const userGraded = eventAssignments.filter(a => a.singerId === user.id);
            if (userGraded.length > 0) {
              const totalScore = userGraded.reduce((sum, a) => sum + (a.score || 0), 0);
              const breakdown = userGraded.map(a => {
                const judge = users.find(u => u.id === a.judgeId);
                return {
                  judgeId: a.judgeId,
                  judgeName: judge?.name || 'Unknown Judge',
                  score: a.score || 0,
                  comment: a.comment,
                  assignmentId: a.id,
                  round: a.round
                };
              });

              const historyEntry: MarkingHistoryEntry = {
                eventId: eventEnding.id,
                eventName: eventEnding.name,
                date: new Date().toISOString(),
                totalScore,
                breakdown
              };

              return {
                ...user,
                markingHistory: [...(user.markingHistory || []), historyEntry]
              };
            }
          } else if (user.role === 'judge') {
            const judgeGraded = eventAssignments.filter(a => a.judgeId === user.id);
            if (judgeGraded.length > 0) {
              const totalGiven = judgeGraded.reduce((sum, a) => sum + (a.score || 0), 0);
              const breakdown = judgeGraded.map(a => {
                const singer = users.find(u => u.id === a.singerId);
                return {
                  judgeId: user.id, // self
                  judgeName: user.name, // self
                  score: a.score || 0,
                  comment: a.comment,
                  singerName: singer?.name, // Additional info for judge history
                  assignmentId: a.id,
                  round: a.round
                };
              });

              const historyEntry: MarkingHistoryEntry = {
                eventId: eventEnding.id,
                eventName: eventEnding.name,
                date: new Date().toISOString(),
                totalScore: totalGiven, // In judge's case, maybe total they gave?
                breakdown
              };

              return {
                ...user,
                markingHistory: [...(user.markingHistory || []), historyEntry]
              };
            }
          }
          return user;
        });

        setUsers(updatedUsers);

        // Calculate and Save Global Ranking History
        const topSingers = eventEnding.participants.map(p => {
          const singer = users.find(u => u.id === p.userId);
          const userGraded = eventAssignments.filter(a => a.singerId === p.userId);
          const totalScore = userGraded.reduce((sum, a) => sum + (a.score || 0), 0);
          return {
            userId: p.userId,
            name: singer?.name || 'Unknown',
            score: totalScore,
            profilePic: singer?.profilePic,
          };
        })
        .filter(s => s.score > 0) // Only include those who scored
        .sort((a, b) => b.score - a.score)
        .map((s, index) => ({ ...s, rank: index + 1 }));

        const rankingEntry: RankingHistoryEntry = {
          eventId: eventEnding.id,
          eventName: eventEnding.name,
          date: new Date().toISOString(),
          topSingers: topSingers.slice(0, 50) // Top 50 is enough for history
        };
        
        setRankingHistory(prev => [...prev, rankingEntry]);

        setAssignments([]); // Clear all for score reset
        setEvents(events.map(e => e.id === id ? { ...e, status, currentRound: undefined } : e));
        
        setAlertMessage(`इवेंट "${eventEnding.name}" खत्म हो गया है। सब डेटा हिस्ट्री में सेव कर दिया गया है!`);
        return;
      }
    }

    setEvents(events.map(e => e.id === id ? { ...e, status, currentRound: status === 'ended' ? undefined : e.currentRound } : e));
    setAlertMessage(`इवेंट स्टेटस ${status} में बदल दिया गया।`);
  };

  const handleSetLive = (eventId: string) => {
    setSelectingRoundEventId(eventId);
    setSelectedRound('Round 1');
  };

  const confirmSetLive = () => {
    if (selectingRoundEventId) {
      setEvents(events.map(e => e.id === selectingRoundEventId ? { ...e, status: 'live', currentRound: selectedRound } : e));
      setSelectingRoundEventId(null);
      setAlertMessage(`इवेंट अब लाइव है! राउंड: ${selectedRound}`);
    }
  };

  const deleteEvent = (id: string) => {
    setEvents(events.filter(e => e.id !== id));
    setAlertMessage('इवेंट डिलीट कर दिया गया। (Event deleted.)');
  };

  const handleMarkPaid = (id: string) => {
    setPayoutRequests(payoutRequests.map(req => 
      req.id === id ? { ...req, status: 'paid', paidDate: new Date().toISOString() } : req
    ));
    setAlertMessage('पेमेंट सक्सेसफुल मार्क कर दिया गया है!');
  };

  const toggleCountryBan = (country: string) => {
    if (bannedCountries.includes(country)) {
      setBannedCountries(bannedCountries.filter(c => c !== country));
      setAlertMessage(`${country} को अनबैन कर दिया गया है।`);
    } else {
      setBannedCountries([...bannedCountries, country]);
      setAlertMessage(`${country} को बैन कर दिया गया है।`);
    }
  };

  const toggleWithdrawalCountryBan = (country: string) => {
    if (bannedWithdrawalCountries.includes(country)) {
      setBannedWithdrawalCountries(bannedWithdrawalCountries.filter(c => c !== country));
      setAlertMessage(`${country} को विड्रॉल बैन से हटा दिया गया है।`);
    } else {
      setBannedWithdrawalCountries([...bannedWithdrawalCountries, country]);
      setAlertMessage(`${country} को विड्रॉल के लिए बैन कर दिया गया है।`);
    }
  };

  const toggleDeviceBan = (deviceId?: string, userId?: string, userName?: string) => {
    if (!deviceId) {
      setAlertMessage('इस यूजर का डिवाइस आईडी नहीं मिला। (Device ID not found)');
      return;
    }
    if (bannedDevices.some(d => d.deviceId === deviceId)) {
      setBannedDevices(bannedDevices.filter(d => d.deviceId !== deviceId));
      setAlertMessage(`डिवाइस ${deviceId.slice(-6)} को अनबैन कर दिया गया है।`);
    } else {
      setBannedDevices([...bannedDevices, { deviceId, userId, userName, timestamp: new Date().toISOString() }]);
      setAlertMessage(`डिवाइस ${deviceId.slice(-6)} को बैन कर दिया गया है।`);
    }
  };

  const handleApproveJoin = (eventId: string, userId: string, enteredOtp: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const request = event.pendingParticipants?.find(p => p.userId === userId);
    if (!request) return;

    if (request.otp !== enteredOtp) {
      setAlertMessage('गलत OTP! (Incorrect OTP!)');
      return;
    }

    const newParticipant = {
      userId: request.userId,
      songTitle: request.songTitle,
      joinedAt: new Date().toISOString()
    };

    const updatedEvents = events.map(e => {
      if (e.id === eventId) {
        return {
          ...e,
          participants: [...e.participants, newParticipant],
          pendingParticipants: e.pendingParticipants?.filter(p => p.userId !== userId)
        };
      }
      return e;
    });

    setEvents(updatedEvents);
    setAlertMessage('जॉइन रिक्वेस्ट अप्रूव हो गई! (Join request approved!)');
  };

  const handleAddBanner = () => {
    if (!newBanner.imageUrl || !newBanner.title) {
      setAlertMessage('कृपया इमेज और टाइटल दोनों चुनें। (Please select image and title.)');
      return;
    }

    const banner: Banner = {
      id: 'BNR-' + Date.now(),
      ...newBanner,
      createdAt: new Date().toISOString()
    };

    setBanners([...banners, banner]);
    setNewBanner({ imageUrl: '', title: '', link: '' });
    setIsCreatingBanner(false);
    setAlertMessage('बैनर जोड़ दिया गया है! (Banner added!)');
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewBanner(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const executeDeleteBanner = () => {
    if (deletingBannerId) {
      setBanners(banners.filter(b => b.id !== deletingBannerId));
      setDeletingBannerId(null);
      setAlertMessage('बैनर हटा दिया गया है। (Banner removed.)');
    }
  };

  const handleRejectJoin = (eventId: string, userId: string) => {
    const updatedEvents = events.map(e => {
      if (e.id === eventId) {
        return {
          ...e,
          pendingParticipants: e.pendingParticipants?.filter(p => p.userId !== userId)
        };
      }
      return e;
    });

    setEvents(updatedEvents);
    setAlertMessage('जॉइन रिक्वेस्ट रिजेक्ट कर दी गई। (Join request rejected.)');
  };

  const pendingPayoutsCount = payoutRequests.filter(p => p.status === 'pending').length;
  
  const allKnownCountries = Array.from(new Set([
    'India', 'USA', 'UK', 'Canada', 'Australia', 'Singapore', 'Dubai', 'Nepal', 'Bangladesh', 'Pakistan', 'Sri Lanka',
    ...users.filter(u => u.country).map(u => u.country as string)
  ])).sort();

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex gap-2 border-b dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('singers')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'singers' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Singers
        </button>
        <button
          onClick={() => setActiveTab('judges')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'judges' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Judges
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'assignments' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Assignments
        </button>
        <button
          onClick={() => setActiveTab('payouts')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'payouts' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Payouts
          {pendingPayoutsCount > 0 && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'payouts' ? 'bg-white text-indigo-600' : 'bg-red-500 text-white'}`}>
              {pendingPayoutsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('help')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'help' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Help
          {helpRequests.filter(h => h.status === 'pending').length > 0 && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'help' ? 'bg-white text-indigo-600' : 'bg-red-500 text-white'}`}>
              {helpRequests.filter(h => h.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'events' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Events
        </button>
        <button
          onClick={() => setActiveTab('countries')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'countries' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Countries
        </button>
        <button
          onClick={() => setActiveTab('banners')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'banners' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Banners
        </button>
        <button
          onClick={() => setActiveTab('devices')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'devices' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Devices
        </button>
        <button
          onClick={() => setActiveTab('background')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap ${activeTab === 'background' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Background
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'reports' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Reports
          {reports.filter(r => r.status === 'pending').length > 0 && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'reports' ? 'bg-white text-indigo-600' : 'bg-red-500 text-white'}`}>
              {reports.filter(r => r.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('pending_joins')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'pending_joins' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Pending Joins
          {events.reduce((sum, e) => sum + (e.pendingParticipants?.length || 0), 0) > 0 && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'pending_joins' ? 'bg-white text-indigo-600' : 'bg-red-500 text-white'}`}>
              {events.reduce((sum, e) => sum + (e.pendingParticipants?.length || 0), 0)}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <ShieldAlert className="text-rose-500" size={20} /> यूजर रिपोर्ट्स (User Reports)
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ उन यूजर्स की लिस्ट है जिन्हें रिपोर्ट किया गया है। रिपोर्ट की जाँच करें और उचित कार्रवाई करें।
            </p>

            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                  <ShieldAlert size={40} className="mx-auto text-slate-300 mb-3" />
                  <p className="text-slate-400 font-bold">कोई रिपोर्ट नहीं मिली। (No reports found.)</p>
                </div>
              ) : (
                reports.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(report => {
                  const reporter = users.find(u => u.id === report.reporterId);
                  const reported = users.find(u => u.id === report.reportedUserId);
                  return (
                    <div key={report.id} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border dark:border-slate-800">
                      <div className="flex flex-col md:flex-row justify-between gap-4">
                        <div className="space-y-3 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              report.status === 'pending' ? 'bg-amber-100 text-amber-600' :
                              report.status === 'approved' ? 'bg-rose-100 text-rose-600' :
                              'bg-slate-200 text-slate-600'
                            }`}>
                              {report.status}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">{new Date(report.date).toLocaleString()}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Reporter</p>
                              <p className="text-xs font-black">{reporter?.name || 'Unknown'} <span className="text-slate-400 font-mono">({report.reporterId})</span></p>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-rose-400 uppercase">Reported User</p>
                              <p className="text-xs font-black text-rose-600">{reported?.name || 'Unknown'} <span className="text-slate-400 font-mono">({report.reportedUserId})</span></p>
                            </div>
                          </div>
                          <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border dark:border-slate-800">
                            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Reason</p>
                            <p className="text-xs font-medium leading-relaxed">{report.reason}</p>
                          </div>
                        </div>
                        {report.status === 'pending' && (
                          <div className="flex flex-row md:flex-col gap-2 shrink-0">
                            <button 
                              onClick={() => handleReportAction(report.id, 'approve')}
                              className="flex-1 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                            >
                              <Ban size={14} /> Approve & Ban
                            </button>
                            <button 
                              onClick={() => handleReportAction(report.id, 'reject')}
                              className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                            >
                              <X size={14} /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'pending_joins' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <Users className="text-indigo-500" size={20} /> पेंडिंग जॉइन रिक्वेस्ट्स (Pending Join Requests)
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ उन सिंगर्स की लिस्ट है जिन्होंने इवेंट जॉइन करने के लिए रिक्वेस्ट भेजी है। सिंगर से OTP पूछें और यहाँ डालकर अप्रूव करें।
            </p>

            {events.every(e => !e.pendingParticipants || e.pendingParticipants.length === 0) ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed dark:border-slate-700">
                <Users size={40} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-bold text-sm">कोई पेंडिंग रिक्वेस्ट नहीं है।</p>
              </div>
            ) : (
              <div className="space-y-4">
                {events.map(event => (
                  event.pendingParticipants && event.pendingParticipants.length > 0 && (
                    <div key={event.id} className="space-y-3">
                      <div className="flex items-center gap-2 px-2">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <h4 className="font-black text-xs text-slate-400 uppercase tracking-widest">इवेंट: {event.name}</h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {event.pendingParticipants.map(request => {
                          const singer = users.find(u => u.id === request.userId);
                          const requestId = `${event.id}-${request.userId}`;
                          const now = new Date().getTime();
                          const expiry = new Date(request.expiresAt).getTime();
                          const isExpired = now > expiry;

                          return (
                            <div key={requestId} className={`p-5 rounded-3xl border transition-all ${isExpired ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md'}`}>
                              <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden">
                                    {singer?.profilePic ? <img src={singer.profilePic} className="w-full h-full object-cover" /> : <UserIcon size={24} />}
                                  </div>
                                  <div>
                                    <h5 className="font-black text-slate-800 dark:text-white">{singer?.name || 'Unknown Singer'}</h5>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ID: {request.userId}</p>
                                  </div>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 ${isExpired ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                                  <Clock size={12} />
                                  {isExpired ? 'Expired' : 'Pending'}
                                </div>
                              </div>

                              <div className="space-y-3">
                                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border dark:border-slate-800">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Song Title</p>
                                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{request.songTitle}</p>
                                </div>

                                {!isExpired && (
                                  <div className="flex gap-2">
                                    <div className="flex-1 relative">
                                      <input 
                                        type="text" 
                                        maxLength={6}
                                        placeholder="Enter 6-digit OTP"
                                        value={otpInputs[requestId] || ''}
                                        onChange={(e) => setOtpInputs({...otpInputs, [requestId]: e.target.value})}
                                        className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-black text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-center tracking-[0.2em]"
                                      />
                                    </div>
                                    <button 
                                      onClick={() => handleApproveJoin(event.id, request.userId, otpInputs[requestId] || '')}
                                      className="px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-95 flex items-center gap-2"
                                    >
                                      <CheckCircle size={18} /> Approve
                                    </button>
                                    <button 
                                      onClick={() => handleRejectJoin(event.id, request.userId)}
                                      className="p-3 bg-rose-100 hover:bg-rose-200 text-rose-600 rounded-2xl transition-all active:scale-95"
                                    >
                                      <X size={20} />
                                    </button>
                                  </div>
                                )}

                                {isExpired && (
                                  <button 
                                    onClick={() => handleRejectJoin(event.id, request.userId)}
                                    className="w-full py-3 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-100 hover:text-rose-600 transition-all"
                                  >
                                    Remove Expired Request
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {(activeTab === 'singers' || activeTab === 'judges') && (
        <div className="flex flex-col sm:flex-row gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="सर्च (नाम या आईडी)..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
        </div>
      )}

      {activeTab === 'singers' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredSingers.length === 0 && (
              <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                कोई सिंगर नहीं मिला। (No singers found)
              </div>
            )}
            {filteredSingers.map(singer => {
              const singerAssignments = assignments.filter(a => a.singerId === singer.id);
              const graded = singerAssignments.filter(a => a.status === 'graded');
              const totalScore = graded.reduce((sum, a) => sum + (a.score || 0), 0);
              
              return (
                <div key={singer.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                        {singer.profilePic ? (
                          <img src={singer.profilePic} alt={singer.name} className="w-full h-full object-cover" />
                        ) : (
                          <UserIcon size={24} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="font-black text-slate-900 dark:text-white text-base leading-tight">{singer.name}</div>
                          {singer.isOfficial && (
                            <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0 flex items-center gap-1">
                              <BadgeCheck size={10} />
                              Official
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{singer.id}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`px-2 py-0.5 text-[9px] rounded-lg font-black uppercase tracking-wider ${singer.isBanned ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                        {singer.isBanned ? 'Banned' : 'Active'}
                      </span>
                      <div className="flex items-center gap-1">
                        <div className={`w-1.5 h-1.5 rounded-full ${singer.isOnline === true ? 'bg-emerald-500' : 'bg-slate-400'}`}></div>
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{singer.isOnline === true ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 py-4 border-y dark:border-slate-800">
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Score</div>
                      <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">{totalScore}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Country</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{singer.country || 'Unknown'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Gender</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 capitalize">{singer.gender || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Assigned</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">{singerAssignments.length}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mt-4">
                    <div className="text-[10px] font-bold text-slate-400">
                      Reg: {new Date(singer.registerDate).toLocaleDateString('en-GB')}
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => setViewingSinger(singer)} className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-110 transition-all" title="View Details">
                        <ArrowRight size={18} />
                      </button>
                      <button onClick={() => openEditModal(singer.id)} className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-110 transition-all" title="Edit">
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => toggleOfficial(singer.id)} className={`p-2 rounded-xl hover:scale-110 transition-all ${singer.isOfficial ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-blue-500'}`} title={singer.isOfficial ? 'Revoke Official' : 'Make Official'}>
                        <BadgeCheck size={18} />
                      </button>
                      <button onClick={() => toggleOnline(singer.id)} className={`p-2 rounded-xl hover:scale-110 transition-all ${singer.isOnline ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-emerald-500'}`} title={singer.isOnline ? 'Set Offline' : 'Set Online'}>
                        <Power size={18} />
                      </button>
                      <button onClick={() => toggleBan(singer.id)} className="p-2 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl hover:scale-110 transition-all" title={singer.isBanned ? 'Unban Account' : 'Ban Account'}>
                        {singer.isBanned ? <CheckCircle size={18} /> : <Ban size={18} />}
                      </button>
                      <button onClick={() => toggleDeviceBan(singer.deviceId, singer.id, singer.name)} className={`p-2 rounded-xl hover:scale-110 transition-all ${singer.deviceId && bannedDevices.some(d => d.deviceId === singer.deviceId) ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-rose-500'}`} title={singer.deviceId && bannedDevices.some(d => d.deviceId === singer.deviceId) ? 'Unban Device' : 'Ban Device'}>
                        <Smartphone size={18} />
                      </button>
                      <button onClick={() => confirmDelete(singer.id)} className="p-2 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl hover:scale-110 transition-all" title="Delete">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'judges' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredJudges.length === 0 && (
              <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                कोई जज नहीं मिला। (No judges found)
              </div>
            )}
            {filteredJudges.map(judge => {
              const judgeAssignments = assignments.filter(a => a.judgeId === judge.id);
              const graded = judgeAssignments.filter(a => a.status === 'graded');
              const currentCoins = graded.length - (judge.redeemedCoins || 0);
              
              return (
                <div key={judge.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                        {judge.profilePic ? (
                          <img src={judge.profilePic} alt={judge.name} className="w-full h-full object-cover" />
                        ) : (
                          <UserIcon size={24} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="font-black text-slate-900 dark:text-white text-base leading-tight">{judge.name}</div>
                          {judge.isOfficial && (
                            <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                              <BadgeCheck size={10} />
                              VJ
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{judge.id}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`px-2 py-0.5 text-[9px] rounded-lg font-black uppercase tracking-wider ${judge.isBanned ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                        {judge.isBanned ? 'Banned' : 'Active'}
                      </span>
                      <div className="flex items-center gap-1">
                        <div className={`w-1.5 h-1.5 rounded-full ${judge.isOnline === true ? 'bg-emerald-500' : 'bg-slate-400'}`}></div>
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{judge.isOnline === true ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 py-4 border-y dark:border-slate-800">
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Gold Coins</div>
                      <div className="text-xl font-black text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        {currentCoins} <Coins size={14} />
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Country</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{judge.country || 'Unknown'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Gender</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 capitalize">{judge.gender || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Assigned</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">{judgeAssignments.length}</div>
                    </div>
                  </div>

                  {judge.paymentDetails && (
                    <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 rounded-2xl">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Landmark size={12} className="text-emerald-600 dark:text-emerald-400" />
                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Bank/UPI Details</span>
                      </div>
                      <div className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 break-all leading-relaxed">
                        {judge.paymentDetails}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center mt-4">
                    <div className="text-[10px] font-bold text-slate-400">
                      Reg: {new Date(judge.registerDate).toLocaleDateString('en-GB')}
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => setViewingJudge(judge)} className="p-2 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl hover:scale-110 transition-all" title="View Details">
                        <ArrowRight size={18} />
                      </button>
                      <button onClick={() => openEditModal(judge.id)} className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-110 transition-all" title="Edit">
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => toggleOfficial(judge.id)} className={`p-2 rounded-xl hover:scale-110 transition-all ${judge.isOfficial ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-blue-500'}`} title={judge.isOfficial ? 'Revoke Official' : 'Make Official'}>
                        <BadgeCheck size={18} />
                      </button>
                      <button onClick={() => toggleOnline(judge.id)} className={`p-2 rounded-xl hover:scale-110 transition-all ${judge.isOnline ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-emerald-500'}`} title={judge.isOnline ? 'Set Offline' : 'Set Online'}>
                        <Power size={18} />
                      </button>
                      <button onClick={() => toggleBan(judge.id)} className="p-2 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl hover:scale-110 transition-all" title={judge.isBanned ? 'Unban Account' : 'Ban Account'}>
                        {judge.isBanned ? <CheckCircle size={18} /> : <Ban size={18} />}
                      </button>
                      <button onClick={() => toggleDeviceBan(judge.deviceId, judge.id, judge.name)} className={`p-2 rounded-xl hover:scale-110 transition-all ${judge.deviceId && bannedDevices.some(d => d.deviceId === judge.deviceId) ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-rose-500'}`} title={judge.deviceId && bannedDevices.some(d => d.deviceId === judge.deviceId) ? 'Unban Device' : 'Ban Device'}>
                        <Smartphone size={18} />
                      </button>
                      <button onClick={() => confirmDelete(judge.id)} className="p-2 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl hover:scale-110 transition-all" title="Delete">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border dark:border-slate-800 overflow-hidden">
            <div className="flex border-b dark:border-slate-800">
              <button 
                onClick={() => setAssignMode('auto')}
                className={`flex-1 py-4 text-sm font-black transition-all flex items-center justify-center gap-2 ${assignMode === 'auto' ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              >
                <ClipboardList size={18} /> ऑटो असाइन (Auto Assign)
              </button>
              <button 
                onClick={() => setAssignMode('manual')}
                className={`flex-1 py-4 text-sm font-black transition-all flex items-center justify-center gap-2 ${assignMode === 'manual' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              >
                <UserCheck size={18} /> मैनुअल असाइन (Manual Assign)
              </button>
            </div>
            
            <div className="p-6">
              <AnimatePresence mode="wait">
                {assignMode === 'auto' ? (
                  <motion.div 
                    key="auto"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="max-w-md mx-auto space-y-4"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="bg-indigo-100 dark:bg-indigo-900/50 p-2.5 rounded-xl text-indigo-600 dark:text-indigo-400">
                        <ClipboardList size={20} />
                      </div>
                      <h3 className="text-lg font-black tracking-tight">Auto Assign</h3>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Select Singer</label>
                      <div className="relative mb-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input 
                          type="text" 
                          placeholder="Search Singer ID or Name..." 
                          value={autoAssignSingerSearch}
                          onChange={(e) => setAutoAssignSingerSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                      <select 
                        value={autoAssignSelectedSingerId}
                        onChange={(e) => setAutoAssignSelectedSingerId(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      >
                        <option value="">-- Choose a Singer --</option>
                        {singers
                          .filter(s => !s.isBanned)
                          .filter(s => s.id.toLowerCase().includes(autoAssignSingerSearch.toLowerCase()) || s.name.toLowerCase().includes(autoAssignSingerSearch.toLowerCase()))
                          .map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.id}) - {s.gender}</option>
                        ))}
                      </select>
                    </div>
                    <button 
                      onClick={() => {
                        if (autoAssignSelectedSingerId) handleAssignAll(autoAssignSelectedSingerId);
                        else setAlertMessage('Please select a singer first.');
                      }}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-4 rounded-2xl transition-all shadow-lg shadow-indigo-500/20 flex justify-center items-center gap-2 text-sm"
                    >
                      <CheckCircle size={18} /> सभी मैचिंग जजों को दें
                    </button>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="manual"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="max-w-md mx-auto space-y-4"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="bg-emerald-100 dark:bg-emerald-900/50 p-2.5 rounded-xl text-emerald-600 dark:text-emerald-400">
                        <UserCheck size={20} />
                      </div>
                      <h3 className="text-lg font-black tracking-tight">Manual Assignment</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Select Singer</label>
                        <div className="relative mb-2">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                          <input 
                            type="text" 
                            placeholder="Search Singer ID or Name..." 
                            value={manualAssignSingerSearch}
                            onChange={(e) => setManualAssignSingerSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                          />
                        </div>
                        <select 
                          value={selectedSingerId}
                          onChange={(e) => setSelectedSingerId(e.target.value)}
                          className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        >
                          <option value="">-- Choose Singer --</option>
                          {singers
                            .filter(s => s.id.toLowerCase().includes(manualAssignSingerSearch.toLowerCase()) || s.name.toLowerCase().includes(manualAssignSingerSearch.toLowerCase()))
                            .map(s => (
                            <option key={s.id} value={s.id}>{s.name} ({s.id}) - {s.gender}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Select Judge</label>
                        <select 
                          value={selectedJudgeId}
                          onChange={(e) => setSelectedJudgeId(e.target.value)}
                          className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        >
                          <option value="">-- Choose Judge --</option>
                          {judges.map(j => (
                            <option key={j.id} value={j.id}>{j.name} ({j.gender}) {j.isOnline === true ? '[ONLINE]' : '[OFFLINE]'} {j.isBanned ? '[BANNED]' : ''}</option>
                          ))}
                        </select>
                      </div>
                      <button 
                        onClick={handleManualAssign}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 px-4 rounded-2xl transition-all shadow-lg shadow-emerald-500/20 flex justify-center items-center gap-2 text-sm"
                      >
                        <CheckCircle size={18} /> मैनुअली असाइन करें
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <h3 className="text-lg font-black text-slate-800 dark:text-white">सभी असाइनमेंट्स</h3>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Search Assignment ID..." 
                    value={assignmentSearch}
                    onChange={(e) => setAssignmentSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                  />
                </div>
                <select
                  value={assignmentFilter}
                  onChange={(e) => setAssignmentFilter(e.target.value as any)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                >
                  <option value="all">All Assignments</option>
                  <option value="pending">Pending</option>
                  <option value="graded">Completed</option>
                  <option value="online_judge">Online Judge</option>
                  <option value="offline_judge">Offline Judge</option>
                  <option value="low_score">Low Score (&lt; 50)</option>
                </select>
              </div>
            </div>

            {/* Responsive Grid View for Assignments */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {(() => {
                const filtered = assignments.filter(a => {
                  const singer = users.find(u => u.id === a.singerId);
                  const judge = users.find(u => u.id === a.judgeId);
                  
                  // Search logic
                  const searchLower = assignmentSearch.toLowerCase();
                  const matchesSearch = 
                    a.id.toLowerCase().includes(searchLower) ||
                    (singer?.name || '').toLowerCase().includes(searchLower) ||
                    (singer?.id || '').toLowerCase().includes(searchLower) ||
                    (singer?.gender || '').toLowerCase().includes(searchLower) ||
                    (a.score?.toString() || '').includes(searchLower);

                  // Filter logic
                  let matchesFilter = true;
                  if (assignmentFilter === 'pending') matchesFilter = a.status === 'pending';
                  if (assignmentFilter === 'graded') matchesFilter = a.status === 'graded';
                  if (assignmentFilter === 'online_judge') matchesFilter = !!judge?.isOnline;
                  if (assignmentFilter === 'offline_judge') matchesFilter = !judge?.isOnline;
                  if (assignmentFilter === 'low_score') matchesFilter = a.status === 'graded' && (a.score || 0) < 50;

                  return matchesSearch && matchesFilter;
                }).sort((a, b) => new Date(b.assignDate).getTime() - new Date(a.assignDate).getTime());

                if (filtered.length === 0) {
                  return (
                    <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                      कोई असाइनमेंट नहीं मिला। (No assignments found)
                    </div>
                  );
                }

                return filtered.map(assignment => {
                  const judge = users.find(u => u.id === assignment.judgeId);
                  const singer = users.find(u => u.id === assignment.singerId);
                  
                  return (
                    <div key={assignment.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 space-y-4 hover:shadow-md transition-all">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-lg">{assignment.id}</span>
                      <span className={`px-2 py-0.5 text-[9px] rounded-lg font-black uppercase tracking-wider ${assignment.status === 'graded' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                        {assignment.status === 'graded' ? 'Graded' : 'Pending'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between gap-3 py-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Judge</div>
                        <div className="text-sm font-bold truncate text-slate-900 dark:text-white">{judge?.name || 'Unknown'}</div>
                        <div className="text-[9px] font-mono text-slate-400">{judge?.id}</div>
                      </div>
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 shrink-0">
                        <ArrowRight size={14} />
                      </div>
                      <div className="flex-1 min-w-0 text-right">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Singer</div>
                        <div className="text-sm font-bold truncate text-slate-900 dark:text-white">{singer?.name || 'Unknown'}</div>
                        <div className="text-[9px] font-mono text-slate-400">{singer?.id}</div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-4 border-t dark:border-slate-800">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Score</span>
                        <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">{assignment.score || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => openEditAssignmentModal(assignment)} className="p-2.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-110 transition-all" title="Edit Assignment">
                          <Edit2 size={18} />
                        </button>
                        <button onClick={() => confirmDeleteAssignment(assignment.id)} className="p-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl hover:scale-110 transition-all" title="Delete Assignment">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'payouts' && (
        <div className="space-y-6">
          {/* Payout Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 flex items-center gap-4">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl text-emerald-600 dark:text-emerald-400">
                <CheckCircle size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Total Paid</p>
                <h4 className="text-2xl font-black text-slate-900 dark:text-white">
                  ₹{payoutRequests.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0)}
                </h4>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 flex items-center gap-4">
              <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-2xl text-orange-600 dark:text-orange-400">
                <Wallet size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Pending Payouts</p>
                <h4 className="text-2xl font-black text-slate-900 dark:text-white">
                  ₹{payoutRequests.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0)}
                </h4>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 flex items-center gap-4">
              <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl text-indigo-600 dark:text-indigo-400">
                <Coins size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Total Requests</p>
                <h4 className="text-2xl font-black text-slate-900 dark:text-white">{payoutRequests.length}</h4>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <h3 className="text-lg font-black text-slate-800 dark:text-white">पेआउट रिक्वेस्ट</h3>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search PR ID (e.g. PR123)..." 
                value={payoutSearch}
                onChange={(e) => setPayoutSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
              />
            </div>
          </div>

          {/* Responsive Grid View for Payouts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {payoutRequests.filter(p => p.id.toLowerCase().includes(payoutSearch.toLowerCase())).length === 0 && (
              <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                कोई पेआउट रिक्वेस्ट नहीं है। (No payout requests)
              </div>
            )}
            {[...payoutRequests]
              .filter(p => p.id.toLowerCase().includes(payoutSearch.toLowerCase()))
              .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime())
              .map(req => {
              const judge = users.find(u => u.id === req.judgeId);
              return (
                <div key={req.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 space-y-4 hover:shadow-md transition-all">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-indigo-500 font-mono font-bold bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-lg">{req.id}</span>
                    <span className={`px-2 py-0.5 text-[9px] rounded-lg font-black uppercase tracking-wider ${req.status === 'paid' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'}`}>
                      {req.status === 'paid' ? 'Paid' : 'Pending'}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Judge</div>
                      <div className="text-sm font-bold truncate text-slate-900 dark:text-white">{judge?.name || 'Unknown'}</div>
                      <div className="text-[9px] font-mono text-slate-400">{judge?.id}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Date</div>
                      <div className="text-[10px] text-slate-500 font-mono">{new Date(req.requestDate).toLocaleDateString('en-GB')}</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Payment Details</div>
                    <div className="text-xs font-mono text-slate-600 dark:text-slate-400 break-all bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border dark:border-slate-700/50">
                      {req.paymentDetails}
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t dark:border-slate-800">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Amount</span>
                      <span className="text-xl font-black text-amber-600 dark:text-amber-500">₹{req.amount}</span>
                    </div>
                    {req.status === 'pending' ? (
                      <button 
                        onClick={() => handleMarkPaid(req.id)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black transition-all shadow-lg shadow-indigo-500/20"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <div className="text-right">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Paid On</span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">{new Date(req.paidDate!).toLocaleDateString('en-GB')}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'help' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <Info className="text-indigo-500" size={20} /> हेल्प सेंटर रिक्वेस्ट्स (Help Center Requests)
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ उन सभी यूजर्स की रिक्वेस्ट्स हैं जिन्होंने हेल्प सेंटर के ज़रिए आपसे संपर्क करने की कोशिश की है।
            </p>
            
            {helpRequests.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed dark:border-slate-700">
                <Info size={40} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-bold text-sm">कोई रिक्वेस्ट नहीं मिली।</p>
              </div>
            ) : (
              <div className="space-y-3">
                {helpRequests.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(request => {
                  const user = users.find(u => u.id === request.userId);
                  return (
                    <div key={request.id} className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between gap-4 transition-all ${request.status === 'resolved' ? 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700 opacity-60' : 'bg-white border-indigo-100 dark:bg-slate-900 dark:border-indigo-900/30 shadow-sm'}`}>
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 overflow-hidden shrink-0">
                          {user?.profilePic ? <img src={user.profilePic} className="w-full h-full object-cover" /> : <UserIcon size={20} />}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-slate-800 dark:text-white">{user?.name || 'Unknown User'}</span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">({request.userId})</span>
                            {request.status === 'resolved' && (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[8px] font-black uppercase rounded">Resolved</span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border dark:border-slate-700">
                            {request.message}
                          </p>
                          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                            {new Date(request.date).toLocaleString('en-GB')}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {request.status === 'pending' && (
                          <button 
                            onClick={() => {
                              setHelpRequests(helpRequests.map(h => h.id === request.id ? { ...h, status: 'resolved' } : h));
                              setAlertMessage('रिक्वेस्ट को रिजॉल्व मार्क कर दिया गया है।');
                            }}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-emerald-500/20"
                          >
                            Mark Resolved
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            setHelpRequests(helpRequests.filter(h => h.id !== request.id));
                            setAlertMessage('रिक्वेस्ट डिलीट कर दी गई है।');
                          }}
                          className="p-2 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl hover:scale-110 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="text-xl font-black text-slate-800 dark:text-white">इवेंट्स मैनेजमेंट (Events Management)</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Manage and track your music events</p>
            </div>
            <button 
              onClick={() => setIsCreatingEvent(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black py-2.5 px-6 rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2 text-sm"
            >
              <Plus size={18} /> Create Event
            </button>
          </div>

          {/* Event Status Tabs */}
          <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800/50 rounded-2xl w-fit">
            {(['upcoming', 'live', 'ended'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setEventFilterTab(tab)}
                className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  eventFilterTab === tab 
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.filter(event => event.status === eventFilterTab).length === 0 ? (
              <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                कोई इवेंट नहीं मिला। (No {eventFilterTab} events found)
              </div>
            ) : (
              events
                .filter(event => event.status === eventFilterTab)
                .map(event => {
                  return (
                    <div key={event.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border dark:border-slate-800 hover:shadow-md transition-all relative overflow-hidden group">
                      {/* Status Badge */}
                      <div className={`absolute top-0 right-0 px-4 py-1.5 rounded-bl-2xl text-[10px] font-black uppercase tracking-widest text-white ${
                        event.status === 'upcoming' ? 'bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)]' :
                        event.status === 'live' ? 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)] animate-pulse' :
                        'bg-slate-400'
                      }`}>
                        {event.status}
                      </div>

                      <div className="flex justify-between items-start mb-4">
                        <div className="bg-indigo-100 dark:bg-indigo-900/50 p-3 rounded-2xl text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                          <Calendar size={24} />
                        </div>
                        <div className="flex gap-2 mr-16">
                          <button 
                            onClick={() => setExpandedEventId(expandedEventId === event.id ? null : event.id)}
                            className={`p-2 rounded-xl transition-all ${expandedEventId === event.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                          >
                            <ChevronDown size={18} className={`transition-transform duration-300 ${expandedEventId === event.id ? 'rotate-180' : ''}`} />
                          </button>
                          <button 
                            onClick={() => deleteEvent(event.id)}
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-lg font-black text-slate-800 dark:text-white mb-1">{event.name}</h4>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">{event.category}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 line-clamp-2">{event.description}</p>
                      
                      {/* Status Control Buttons */}
                      <div className="flex gap-2 mb-4">
                        <button 
                          onClick={() => updateEventStatus(event.id, 'upcoming')}
                          className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase tracking-tighter transition-all border ${
                            event.status === 'upcoming' 
                              ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/20' 
                              : 'bg-white dark:bg-slate-800 text-amber-500 border-amber-500/30 hover:bg-amber-50'
                          }`}
                        >
                          Upcoming
                        </button>
                        <button 
                          onClick={() => handleSetLive(event.id)}
                          className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase tracking-tighter transition-all border ${
                            event.status === 'live' 
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)]' 
                              : 'bg-white dark:bg-slate-800 text-emerald-500 border-emerald-500/30 hover:bg-emerald-50'
                          }`}
                        >
                          Live
                        </button>
                        <button 
                          onClick={() => updateEventStatus(event.id, 'ended')}
                          className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase tracking-tighter transition-all border ${
                            event.status === 'ended' 
                              ? 'bg-rose-500 text-white border-rose-500 shadow-lg shadow-rose-500/20' 
                              : 'bg-white dark:bg-slate-800 text-rose-500 border-rose-500/30 hover:bg-rose-50'
                          }`}
                        >
                          End
                        </button>
                      </div>

                      <div className="space-y-2 pt-4 border-t dark:border-slate-800">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-400 uppercase tracking-tighter">Starts</span>
                          <span className="text-slate-700 dark:text-slate-300">{new Date(event.date).toLocaleDateString('en-GB')}</span>
                        </div>
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-400 uppercase tracking-tighter">Duration</span>
                          <span className="text-slate-700 dark:text-slate-300">{event.durationDays || 1} Days</span>
                        </div>
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-400 uppercase tracking-tighter">Participants</span>
                          <span className="text-slate-700 dark:text-slate-300">{event.participants.length} / {event.limit}</span>
                        </div>
                      </div>

                      <AnimatePresence>
                        {expandedEventId === event.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-4 pt-4 border-t dark:border-slate-800 space-y-3">
                              <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Joined Singers</h5>
                              <div className="max-h-60 overflow-y-auto pr-2 space-y-2 scrollbar-hide">
                                {event.participants.length === 0 ? (
                                  <p className="text-xs font-bold text-slate-500 text-center py-4">कोई भी शामिल नहीं हुआ। (No one joined yet)</p>
                                ) : (
                                  event.participants.map(p => {
                                    const user = users.find(u => u.id === p.userId);
                                    return (
                                      <div key={p.userId} className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border dark:border-slate-800">
                                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0">
                                          {user?.profilePic ? (
                                            <img src={user.profilePic} alt={user.name} className="w-full h-full object-cover" />
                                          ) : (
                                            <UserIcon size={14} className="m-auto mt-2 text-slate-400" />
                                          )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                          <div className="flex justify-between items-start">
                                            <p className="text-xs font-black text-slate-800 dark:text-white truncate">{user?.name || 'Unknown'}</p>
                                            <p className="text-[8px] font-bold text-slate-400">{new Date(p.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                          </div>
                                          <p className="text-[9px] font-bold text-indigo-500 truncate">Song: {p.songTitle}</p>
                                          <p className="text-[8px] font-mono text-slate-400">ID: {p.userId}</p>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
            )}
          </div>

          {/* Create Event Modal */}
          <AnimatePresence>
            {isCreatingEvent && (
              <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl max-w-lg w-full border dark:border-slate-800"
                >
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-black tracking-tight">नया इवेंट बनाएँ (Create Event)</h3>
                    <button onClick={() => setIsCreatingEvent(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                      <X size={24} />
                    </button>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Event Name</label>
                      <input 
                        type="text" 
                        value={newEvent.name}
                        onChange={e => setNewEvent({...newEvent, name: e.target.value})}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        placeholder="Enter event name"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Description</label>
                      <textarea 
                        value={newEvent.description}
                        onChange={e => setNewEvent({...newEvent, description: e.target.value})}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-24 resize-none"
                        placeholder="Enter event description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Date</label>
                        <input 
                          type="date" 
                          value={newEvent.date}
                          onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                          className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Duration (Days)</label>
                        <input 
                          type="number" 
                          value={newEvent.durationDays}
                          onChange={e => setNewEvent({...newEvent, durationDays: parseInt(e.target.value) || 1})}
                          className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                          min="1"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Limit</label>
                      <input 
                        type="number" 
                        value={newEvent.limit}
                        onChange={e => setNewEvent({...newEvent, limit: parseInt(e.target.value) || 0})}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Category</label>
                        <select 
                          value={newEvent.category}
                          onChange={e => setNewEvent({...newEvent, category: e.target.value})}
                          className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        >
                          <option value="General">General</option>
                          <option value="Competition">Competition</option>
                          <option value="Workshop">Workshop</option>
                          <option value="Live Session">Live Session</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Daily Start Time</label>
                        <input 
                          type="time" 
                          value={newEvent.dailyStartTime}
                          onChange={e => setNewEvent({...newEvent, dailyStartTime: e.target.value})}
                          className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </div>

                    <button 
                      onClick={handleCreateEvent}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-indigo-500/30 text-lg mt-4"
                    >
                      Create Event
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {activeTab === 'countries' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <Globe className="text-indigo-500" size={20} /> कंट्री बैन सेटिंग्स (Login/Register)
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ से आप किसी भी कंट्री को बैन या अनबैन कर सकते हैं। बैन की गई कंट्री से कोई भी नया यूजर रजिस्टर नहीं कर पाएगा और पुराने यूजर लॉगिन नहीं कर पाएंगे।
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allKnownCountries.map(country => {
                const isBanned = bannedCountries.includes(country);
                return (
                  <div 
                    key={country} 
                    className={`p-4 rounded-2xl border flex justify-between items-center transition-all ${
                      isBanned 
                        ? 'bg-rose-50 border-rose-200 dark:bg-rose-900/20 dark:border-rose-900/50' 
                        : 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${isBanned ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`} />
                      <span className={`text-sm font-bold ${isBanned ? 'text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                        {country}
                      </span>
                    </div>
                    <button
                      onClick={() => toggleCountryBan(country)}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${
                        isBanned 
                          ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/20' 
                          : 'bg-white dark:bg-slate-800 border dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isBanned ? 'Unban' : 'Ban'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <Wallet className="text-amber-500" size={20} /> Withdrawal Ban by Country
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ से आप किसी भी कंट्री के जजों का विड्रॉल बैन कर सकते हैं। बैन कंट्री के जज विड्रॉल रिक्वेस्ट नहीं भेज पाएंगे।
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allKnownCountries.map(country => {
                const isWithdrawalBanned = bannedWithdrawalCountries.includes(country);
                return (
                  <div 
                    key={`withdrawal-${country}`} 
                    className={`p-4 rounded-2xl border flex justify-between items-center transition-all ${
                      isWithdrawalBanned 
                        ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-900/50' 
                        : 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${isWithdrawalBanned ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`} />
                      <span className={`text-sm font-bold ${isWithdrawalBanned ? 'text-amber-700 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'}`}>
                        {country}
                      </span>
                    </div>
                    <button
                      onClick={() => toggleWithdrawalCountryBan(country)}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${
                        isWithdrawalBanned 
                          ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20' 
                          : 'bg-white dark:bg-slate-800 border dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isWithdrawalBanned ? 'Allow Withdrawal' : 'Ban Withdrawal'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'devices' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <Smartphone className="text-indigo-500" size={20} /> डिवाइस बैन लिस्ट
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ उन सभी डिवाइसेस की लिस्ट है जिन्हें बैन किया गया है। बैन डिवाइस से न तो नया रजिस्ट्रेशन हो पाएगा और न ही लॉगिन (एडमिन को छोड़कर)।
            </p>
            
            {bannedDevices.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed dark:border-slate-700">
                <Smartphone size={40} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-bold text-sm">कोई डिवाइस बैन नहीं है।</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {bannedDevices.map(device => (
                  <div key={device.deviceId} className="p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/50 rounded-2xl flex justify-between items-center">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-widest mb-1">Device ID</span>
                      <span className="font-mono text-xs text-rose-900 dark:text-rose-200">{device.deviceId.slice(0, 16)}...</span>
                      {device.userName && (
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1">User: {device.userName}</span>
                      )}
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">{new Date(device.timestamp).toLocaleString()}</span>
                    </div>
                    <button
                      onClick={() => toggleDeviceBan(device.deviceId)}
                      className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-black transition-all shadow-lg shadow-rose-500/20"
                    >
                      Unban
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'banners' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-black mb-2 flex items-center gap-2">
                  <ImageIcon className="text-indigo-500" size={20} /> बैनर मैनेजमेंट (Banners)
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs font-medium leading-relaxed">
                  यहाँ से आप सिंगर डैशबोर्ड के लिए ऑटो-स्क्रॉलिंग बैनर जोड़ सकते हैं।
                </p>
              </div>
              <button
                onClick={() => setIsCreatingBanner(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20"
              >
                <Plus size={16} /> नया बैनर
              </button>
            </div>

            {banners.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed dark:border-slate-700">
                <ImageIcon size={40} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-bold text-sm">कोई बैनर नहीं है।</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {banners.map(banner => (
                  <div key={banner.id} className="bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 overflow-hidden shadow-sm group">
                    <div className="aspect-video relative">
                      <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4">
                        <h4 className="text-white font-black text-sm">{banner.title}</h4>
                      </div>
                    </div>
                    <div className="p-3 flex justify-between items-center">
                      <span className="text-[10px] text-slate-400">{new Date(banner.createdAt).toLocaleDateString()}</span>
                      <button
                        onClick={() => setDeletingBannerId(banner.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'background' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <Globe className="text-indigo-500" size={20} /> प्रोफाइल बैकग्राउंड सेटिंग्स
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ से आप सिंगर्स और जजेस की प्रोफाइल के लिए बैकग्राउंड इमेज या एनिमेशन (GIF) अपलोड कर सकते हैं। इसे खाली छोड़ने पर डिफ़ॉल्ट बैकग्राउंड दिखेगा।
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">बैकग्राउंड इमेज/GIF अपलोड करें</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 15 * 1024 * 1024) { // 15MB limit
                        setAlertMessage('फाइल 15MB से छोटी होनी चाहिए! (File must be smaller than 15MB)');
                        e.target.value = '';
                        return;
                      }

                      // Auto compress if it's an image (not GIF) and larger than 800KB
                      if (file.type.startsWith('image/') && file.type !== 'image/gif' && file.size > 800 * 1024) {
                        const img = new Image();
                        img.onload = () => {
                          const canvas = document.createElement('canvas');
                          const ctx = canvas.getContext('2d');
                          
                          // Calculate new dimensions (max 1920x1080)
                          let width = img.width;
                          let height = img.height;
                          const MAX_WIDTH = 1920;
                          const MAX_HEIGHT = 1080;
                          
                          if (width > height) {
                            if (width > MAX_WIDTH) {
                              height *= MAX_WIDTH / width;
                              width = MAX_WIDTH;
                            }
                          } else {
                            if (height > MAX_HEIGHT) {
                              width *= MAX_HEIGHT / height;
                              height = MAX_HEIGHT;
                            }
                          }
                          
                          canvas.width = width;
                          canvas.height = height;
                          ctx?.drawImage(img, 0, 0, width, height);
                          
                          // Compress to WebP with 0.7 quality
                          const compressedDataUrl = canvas.toDataURL('image/webp', 0.7);
                          setBgInput(compressedDataUrl);
                        };
                        img.src = URL.createObjectURL(file);
                      } else {
                        // For GIFs or smaller images, read directly
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setBgInput(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }
                  }}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-black file:bg-indigo-100 file:text-indigo-700 hover:file:bg-indigo-200 dark:file:bg-indigo-900/30 dark:file:text-indigo-400 cursor-pointer"
                />
              </div>
              
              {bgInput && (
                <div className="mt-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">प्रीव्यू (Preview)</p>
                  <div className="w-full h-48 rounded-2xl overflow-hidden border dark:border-slate-700 relative">
                    <img src={bgInput} alt="Background Preview" className="w-full h-full object-cover" />
                  </div>
                </div>
              )}
              
              <div className="flex gap-3 pt-2">
                <button 
                  onClick={() => {
                    setBgInput('');
                    setProfileBackground(null);
                    setAlertMessage('बैकग्राउंड डिफ़ॉल्ट पर सेट कर दिया गया है।');
                  }}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-black text-sm transition-all"
                >
                  Clear Background
                </button>
                <button 
                  onClick={() => {
                    setProfileBackground(bgInput || null);
                    setAlertMessage('बैकग्राउंड सफलतापूर्वक सेव हो गया है!');
                  }}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-sm shadow-lg shadow-indigo-500/20 transition-all"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border dark:border-slate-800">
            <h3 className="text-lg font-black mb-2 flex items-center gap-2">
              <ShieldAlert className="text-rose-500" size={20} /> रिपोर्ट्स मैनेजमेंट (Reports)
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-medium leading-relaxed">
              यहाँ उन सभी रिपोर्ट्स की लिस्ट है जो यूजर्स ने एक-दूसरे के खिलाफ की हैं। आप रिपोर्ट्स को देखकर यूजर को बैन कर सकते हैं या रिपोर्ट को रिजेक्ट कर सकते हैं।
            </p>
            
            {reports.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed dark:border-slate-700">
                <ShieldAlert size={40} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-bold text-sm">कोई रिपोर्ट नहीं मिली।</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reports.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(report => {
                  const reporter = users.find(u => u.id === report.reporterId);
                  const reportedUser = users.find(u => u.id === report.reportedUserId);
                  
                  return (
                    <div key={report.id} className={`p-5 rounded-3xl border transition-all ${report.status === 'pending' ? 'bg-white border-rose-100 dark:bg-slate-900 dark:border-rose-900/30 shadow-sm' : 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700 opacity-60'}`}>
                      <div className="flex flex-col md:flex-row justify-between gap-6">
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center gap-4 flex-wrap">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reporter:</span>
                              <span className="text-xs font-black text-slate-700 dark:text-slate-300">{reporter?.name || 'Unknown'} ({report.reporterId})</span>
                            </div>
                            <ArrowRight size={14} className="text-slate-300" />
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reported:</span>
                              <span className="text-xs font-black text-rose-600 dark:text-rose-400">{reportedUser?.name || 'Unknown'} ({report.reportedUserId})</span>
                            </div>
                          </div>

                          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border dark:border-slate-700">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Reason</p>
                            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{report.reason}</p>
                          </div>

                          <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            <span>ID: {report.id}</span>
                            <span>Date: {new Date(report.date).toLocaleString()}</span>
                            <span className={`px-2 py-0.5 rounded ${
                              report.status === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                              report.status === 'rejected' ? 'bg-rose-100 text-rose-600' :
                              'bg-amber-100 text-amber-600'
                            }`}>
                              {report.status}
                            </span>
                          </div>
                        </div>

                        {report.status === 'pending' && (
                          <div className="flex md:flex-col gap-2 justify-center">
                            <button 
                              onClick={() => handleReportAction(report.id, 'reject')}
                              className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
                            >
                              Reject
                            </button>
                            <button 
                              onClick={() => handleReportAction(report.id, 'approve')}
                              className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-rose-500/20 transition-all"
                            >
                              Approve & Ban
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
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

      {deletingUserId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-sm w-full border dark:border-slate-800"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-rose-100 dark:bg-rose-900/50 p-2 rounded-xl text-rose-600 dark:text-rose-400">
                <Trash2 size={20} />
              </div>
              <h3 className="text-lg font-black text-rose-600">डिलीट करें?</h3>
            </div>
            <p className="mb-6 text-slate-600 dark:text-slate-400 font-bold text-sm leading-relaxed">क्या आप वाकई इस यूजर को डिलीट करना चाहते हैं?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingUserId(null)} className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 py-3.5 rounded-2xl font-black transition-all">Cancel</button>
              <button onClick={executeDelete} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-rose-500/20 transition-all">Delete</button>
            </div>
          </motion.div>
        </div>
      )}

      {deletingAssignmentId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-sm w-full border dark:border-slate-800"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-rose-100 dark:bg-rose-900/50 p-2 rounded-xl text-rose-600 dark:text-rose-400">
                <Trash2 size={20} />
              </div>
              <h3 className="text-lg font-black text-rose-600">असाइनमेंट डिलीट करें?</h3>
            </div>
            <p className="mb-6 text-slate-600 dark:text-slate-400 font-bold text-sm leading-relaxed">क्या आप वाकई इस असाइनमेंट को डिलीट करना चाहते हैं?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingAssignmentId(null)} className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 py-3.5 rounded-2xl font-black transition-all">Cancel</button>
              <button onClick={executeDeleteAssignment} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-rose-500/20 transition-all">Delete</button>
            </div>
          </motion.div>
        </div>
      )}

      {deletingBannerId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-sm w-full border dark:border-slate-800"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-rose-100 dark:bg-rose-900/50 p-2 rounded-xl text-rose-600 dark:text-rose-400">
                <Trash2 size={20} />
              </div>
              <h3 className="text-lg font-black text-rose-600">बैनर डिलीट करें?</h3>
            </div>
            <p className="mb-6 text-slate-600 dark:text-slate-400 font-bold text-sm leading-relaxed">क्या आप वाकई इस बैनर को डिलीट करना चाहते हैं?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingBannerId(null)} className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 py-3.5 rounded-2xl font-black transition-all">Cancel</button>
              <button onClick={executeDeleteBanner} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-rose-500/20 transition-all">Delete</button>
            </div>
          </motion.div>
        </div>
      )}

      {isCreatingBanner && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-md w-full border dark:border-slate-800"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black">नया बैनर जोड़ें</h3>
              <button onClick={() => setIsCreatingBanner(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">बैनर इमेज (Banner Image)</label>
                <input 
                  type="file" 
                  ref={bannerFileRef}
                  onChange={handleBannerFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <div className="flex flex-col gap-3">
                  {newBanner.imageUrl && (
                    <div className="relative aspect-video rounded-xl overflow-hidden border dark:border-slate-700">
                      <img src={newBanner.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      <button 
                        onClick={() => setNewBanner(prev => ({ ...prev, imageUrl: '' }))}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600 text-white rounded-lg shadow-lg"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  <button 
                    onClick={() => bannerFileRef.current?.click()}
                    className="w-full py-4 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center gap-2 hover:border-indigo-500 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 transition-all group"
                  >
                    <ImageIcon className="text-slate-400 group-hover:text-indigo-500" size={24} />
                    <span className="text-xs font-black text-slate-500 group-hover:text-indigo-600">Choose Image from Device</span>
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">टाइटल (Title)</label>
                <input 
                  type="text" 
                  value={newBanner.title} 
                  onChange={e => setNewBanner({...newBanner, title: e.target.value})} 
                  placeholder="बैनर का टाइटल"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" 
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">लिंक (Link - Optional)</label>
                <input 
                  type="text" 
                  value={newBanner.link} 
                  onChange={e => setNewBanner({...newBanner, link: e.target.value})} 
                  placeholder="https://example.com"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" 
                />
              </div>
              <button 
                onClick={handleAddBanner}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-black shadow-lg shadow-indigo-500/20 transition-all mt-4"
              >
                Add Banner
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Singer Detail Modal */}
      {viewingSinger && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden shadow-inner">
                  {viewingSinger.profilePic ? (
                    <img src={viewingSinger.profilePic} alt={viewingSinger.name} className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon size={28} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">{viewingSinger.name}</h3>
                    {viewingSinger.isOfficial && (
                      <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded shrink-0 flex items-center gap-1">
                        <BadgeCheck size={10} />
                        Official
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Singer Profile</p>
                </div>
              </div>
              <button onClick={() => setViewingSinger(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
              {/* Basic Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">User ID</p>
                  <p className="font-mono text-sm font-bold text-slate-700 dark:text-slate-300">{viewingSinger.id}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gender</p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300 capitalize">{viewingSinger.gender || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Registered</p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{new Date(viewingSinger.registerDate).toLocaleDateString('en-GB')}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Country</p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{viewingSinger.country || 'Unknown'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Score</p>
                  <p className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                    {(() => {
                      const graded = assignments.filter(a => a.singerId === viewingSinger.id && a.status === 'graded');
                      return graded.reduce((sum, a) => sum + (a.score || 0), 0);
                    })()}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</p>
                  <span className={`inline-block px-2 py-0.5 text-[10px] rounded-lg font-bold uppercase tracking-wider ${viewingSinger.isBanned ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                    {viewingSinger.isBanned ? 'Banned' : 'Active'}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Online Status</p>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${viewingSinger.isOnline === true ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-400'}`}></div>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${viewingSinger.isOnline === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                      {viewingSinger.isOnline === true ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Marking History */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b dark:border-slate-800 pb-2">
                  <ClipboardList size={18} className="text-indigo-600" />
                  <h4 className="font-black text-slate-800 dark:text-white uppercase tracking-wider text-sm">Marking History</h4>
                </div>
                
                <div className="space-y-3">
                  {assignments.filter(a => a.singerId === viewingSinger.id && a.status === 'graded').length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed dark:border-slate-800">
                      <p className="text-sm font-bold text-slate-400 italic">No markings received yet.</p>
                    </div>
                  ) : (
                    assignments
                      .filter(a => a.singerId === viewingSinger.id && a.status === 'graded')
                      .sort((a, b) => new Date(b.gradeDate!).getTime() - new Date(a.gradeDate!).getTime())
                      .map(assignment => {
                        const judge = users.find(u => u.id === assignment.judgeId);
                        return (
                          <div key={assignment.id} className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border dark:border-slate-800 flex flex-col sm:flex-row justify-between gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                                  {judge?.profilePic ? <img src={judge.profilePic} className="w-full h-full object-cover" /> : <UserIcon size={12} />}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{judge?.name || 'Unknown Judge'}</span>
                                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">जज ID: {assignment.judgeId} से {assignment.score}/10</span>
                                </div>
                                <span className="text-[10px] font-bold text-slate-400">• {new Date(assignment.gradeDate!).toLocaleDateString('en-GB')}</span>
                              </div>
                              {assignment.comment && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-900 p-2 rounded-lg border dark:border-slate-800">
                                  "{assignment.comment}"
                                </p>
                              )}
                            </div>
                            <div className="flex flex-col items-end justify-center">
                              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Score</div>
                              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{assignment.score}</div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>

              {/* Event Archive History */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b dark:border-slate-800 pb-2">
                  <Trophy size={18} className="text-amber-600" />
                  <h4 className="font-black text-slate-800 dark:text-white uppercase tracking-wider text-sm">Event Archive History</h4>
                </div>
                
                {!viewingSinger.markingHistory || viewingSinger.markingHistory.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed dark:border-slate-800">
                    <p className="text-sm font-bold text-slate-400 italic">No historical event data found.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[...viewingSinger.markingHistory].reverse().map((entry, idx) => (
                      <div key={idx} className="p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Trophy size={14} className="text-amber-600" />
                          <span className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-tight">{entry}</span>
                        </div>
                        <span className="text-[8px] font-black bg-amber-600 text-white px-1.5 py-0.5 rounded">ARCHIVED</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
              <button 
                onClick={() => setViewingSinger(null)}
                className="px-6 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-black text-sm hover:scale-105 transition-all active:scale-95"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Judge Detail Modal */}
      {viewingJudge && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 overflow-hidden shadow-inner">
                  {viewingJudge.profilePic ? (
                    <img src={viewingJudge.profilePic} alt={viewingJudge.name} className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon size={28} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">{viewingJudge.name}</h3>
                    {viewingJudge.isOfficial && (
                      <span className="px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded shrink-0 flex items-center gap-0.5">
                        <BadgeCheck size={10} />
                        VJ
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Judge Profile</p>
                </div>
              </div>
              <button onClick={() => setViewingJudge(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
              {/* Basic Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">User ID</p>
                  <p className="font-mono text-sm font-bold text-slate-700 dark:text-slate-300">{viewingJudge.id}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gender</p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300 capitalize">{viewingJudge.gender || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Registered</p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{new Date(viewingJudge.registerDate).toLocaleDateString('en-GB')}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Coins</p>
                  <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
                    {(() => {
                      const graded = assignments.filter(a => a.judgeId === viewingJudge.id && a.status === 'graded');
                      return graded.length - (viewingJudge.redeemedCoins || 0);
                    })()} <Coins size={14} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Online Status</p>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${viewingJudge.isOnline === true ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-400'}`}></div>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${viewingJudge.isOnline === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                      {viewingJudge.isOnline === true ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ban Status</p>
                  <span className={`inline-block px-2 py-0.5 text-[10px] rounded-lg font-bold uppercase tracking-wider ${viewingJudge.isBanned ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                    {viewingJudge.isBanned ? 'Banned' : 'Active'}
                  </span>
                </div>
              </div>

              {/* Bank Details Section */}
              {viewingJudge.paymentDetails && (
                <div className="p-5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 rounded-3xl">
                  <div className="flex items-center gap-2 mb-2">
                    <Landmark size={18} className="text-emerald-600 dark:text-emerald-400" />
                    <h4 className="font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider text-sm">Bank / UPI Details</h4>
                  </div>
                  <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300 break-all bg-white dark:bg-slate-900/50 p-3 rounded-xl border dark:border-slate-800">
                    {viewingJudge.paymentDetails}
                  </p>
                </div>
              )}

              {/* Grading History */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b dark:border-slate-800 pb-2">
                  <ClipboardList size={18} className="text-indigo-600" />
                  <h4 className="font-black text-slate-800 dark:text-white uppercase tracking-wider text-sm">Grading History</h4>
                </div>
                
                <div className="space-y-3">
                  {assignments.filter(a => a.judgeId === viewingJudge.id && a.status === 'graded').length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed dark:border-slate-800">
                      <p className="text-sm font-bold text-slate-400 italic">No assignments graded yet.</p>
                    </div>
                  ) : (
                    assignments
                      .filter(a => a.judgeId === viewingJudge.id && a.status === 'graded')
                      .sort((a, b) => new Date(b.gradeDate!).getTime() - new Date(a.gradeDate!).getTime())
                      .map(assignment => {
                        const singer = users.find(u => u.id === assignment.singerId);
                        return (
                          <div key={assignment.id} className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border dark:border-slate-800 flex flex-col sm:flex-row justify-between gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                                  {singer?.profilePic ? <img src={singer.profilePic} className="w-full h-full object-cover" /> : <UserIcon size={12} />}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{singer?.name || 'Unknown Singer'}</span>
                                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">सिंगर ID: {assignment.singerId} को {assignment.score}/10 दिया</span>
                                </div>
                                <span className="text-[10px] font-bold text-slate-400">• {new Date(assignment.gradeDate!).toLocaleDateString('en-GB')}</span>
                              </div>
                              {assignment.comment && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-900 p-2 rounded-lg border dark:border-slate-800">
                                  "{assignment.comment}"
                                </p>
                              )}
                            </div>
                            <div className="flex flex-col items-end justify-center">
                              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Score Given</div>
                              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{assignment.score}</div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 border-t dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
              <button 
                onClick={() => setViewingJudge(null)}
                className="px-6 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-black text-sm hover:scale-105 transition-all active:scale-95"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {editingAssignment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-md w-full border dark:border-slate-800"
          >
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-100 dark:bg-indigo-900/50 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <Edit3 size={20} />
                </div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white">एडिट असाइनमेंट</h3>
              </div>
              <button onClick={() => setEditingAssignment(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-500 dark:text-slate-400"><X size={20} /></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">सिंगर (Singer)</label>
                <select value={editAssignSingerId} onChange={e => setEditAssignSingerId(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 dark:text-white">
                  {users.filter(u => u.role === 'singer').map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">जज (Judge)</label>
                <select value={editAssignJudgeId} onChange={e => setEditAssignJudgeId(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 dark:text-white">
                  {users.filter(u => u.role === 'judge').map(j => (
                    <option key={j.id} value={j.id}>{j.name} ({j.id})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">स्टेटस (Status)</label>
                <select value={editAssignStatus} onChange={e => setEditAssignStatus(e.target.value as 'pending' | 'graded')} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 dark:text-white">
                  <option value="pending">Pending</option>
                  <option value="graded">Graded</option>
                </select>
              </div>

              {editAssignStatus === 'graded' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">स्कोर (Score 0-10)</label>
                    <input type="number" min="0" max="10" value={editAssignScore} onChange={e => setEditAssignScore(e.target.value === '' ? '' : Number(e.target.value))} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">कमेंट (Comment)</label>
                    <textarea value={editAssignComment} onChange={e => setEditAssignComment(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none h-24 text-slate-800 dark:text-white" placeholder="Add a comment..."></textarea>
                  </div>
                </>
              )}

              <button onClick={saveEditAssignment} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-indigo-500/20 transition-all mt-4">सेव करें (Save)</button>
            </div>
          </motion.div>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-2xl max-w-sm w-full border dark:border-slate-800"
          >
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-100 dark:bg-indigo-900/50 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <Edit3 size={20} />
                </div>
                <h3 className="text-lg font-black">एडिट यूजर</h3>
              </div>
              <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">नाम (Name)</label>
                <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">यूनिक आईडी (Unique ID)</label>
                <input type="text" value={editId} onChange={e => setEditId(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
              </div>
              <button onClick={saveEdit} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-indigo-500/20 transition-all mt-4">Save Changes</button>
            </div>
          </motion.div>
        </div>
      )}

      {selectingRoundEventId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl max-w-sm w-full border dark:border-slate-800"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-amber-100 dark:bg-amber-900/50 p-3 rounded-2xl text-amber-600 dark:text-amber-400">
                <Trophy size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black tracking-tight">राउंड चुनें (Select Round)</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">इवेंट को लाइव करने से पहले</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Current Round</label>
                <select 
                  value={selectedRound}
                  onChange={(e) => setSelectedRound(e.target.value)}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                >
                  <option value="Round 1">Round 1</option>
                  <option value="Round 2">Round 2</option>
                  <option value="Round 3">Round 3</option>
                  <option value="Semi-Finals">Semi-Finals</option>
                  <option value="Finals">Finals</option>
                  <option value="Grand Finale">Grand Finale</option>
                  <option value="Special Round">Special Round</option>
                </select>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setSelectingRoundEventId(null)}
                  className="flex-1 py-4 rounded-2xl font-black text-slate-500 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmSetLive}
                  className="flex-1 py-4 rounded-2xl font-black text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 transition-all"
                >
                  Go Live
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
