import React, { useState } from 'react';
import { useStore } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { Search, CheckCircle, UserCheck, ClipboardList, ArrowRight, UserX, Clock, Hash, Calendar, ShieldAlert, Ban, X } from 'lucide-react';
import { Assignment, Event, User, Report } from '../types';
import ReportModal from './ReportModal';

export default function OfficialDashboard() {
  const { users, setUsers, assignments, setAssignments, currentUser, events, setEvents, reports, setReports } = useStore();
  
  const [activeTab, setActiveTab] = useState<'assignments' | 'events' | 'reports'>('assignments');
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState<'all' | 'pending' | 'graded' | 'online_judge' | 'offline_judge' | 'low_score'>('all');
  const [selectedSingerId, setSelectedSingerId] = useState('');
  const [selectedJudgeId, setSelectedJudgeId] = useState('');
  const [autoAssignSingerSearch, setAutoAssignSingerSearch] = useState('');
  const [manualAssignSingerSearch, setManualAssignSingerSearch] = useState('');
  const [autoAssignSelectedSingerId, setAutoAssignSelectedSingerId] = useState('');
  const [assignMode, setAssignMode] = useState<'auto' | 'manual'>('auto');
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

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

  const singers = users.filter(u => u.role === 'singer');
  const judges = users.filter(u => u.role === 'judge');

  const joinedSingers = users.filter(u => 
    u.role === 'singer' && events.some(e => e.participants.some(p => p.userId === u.id))
  );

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

  const handleApproveJoin = (eventId: string, userId: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const pendingRequest = event.pendingParticipants?.find(p => p.userId === userId);
    if (!pendingRequest) return;

    const newParticipant = {
      userId: userId,
      songTitle: pendingRequest.songTitle,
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
    setAlertMessage('सिंगर को अप्रूव कर दिया गया है! (Singer approved!)');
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
    setAlertMessage('रिक्वेस्ट रिजेक्ट कर दी गई है। (Request rejected.)');
  };

  const handleReportAction = (reportId: string, action: 'approve' | 'reject') => {
    const report = reports.find(r => r.id === reportId);
    if (!report) return;

    if (action === 'approve') {
      setUsers(prev => prev.map(u => u.id === report.reportedUserId ? { ...u, isBanned: true } : u));
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'approved' } : r));
      setAlertMessage('यूजर को बैन कर दिया गया है। (User banned successfully.)');
    } else {
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'rejected' } : r));
      setAlertMessage('रिपोर्ट को रिजेक्ट कर दिया गया है। (Report rejected.)');
    }
  };

  const allPendingJoins = events.flatMap(event => 
    (event.pendingParticipants || []).map(p => ({
      ...p,
      eventId: event.id,
      eventName: event.name
    }))
  );

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      
      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide">
        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'assignments' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Assignments
        </button>
        <button
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2 font-bold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'events' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          Events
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
      </div>

      {/* Alert Modal */}
      {alertMessage && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl max-w-sm w-full border dark:border-slate-800 text-center"
          >
            <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} />
            </div>
            <p className="text-lg font-bold text-slate-800 dark:text-white mb-6">{alertMessage}</p>
            <button 
              onClick={() => setAlertMessage(null)}
              className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black py-3 rounded-xl hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
            >
              OK
            </button>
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
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">1. Select Singer</label>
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
                        {joinedSingers
                          .filter(s => !s.isBanned)
                          .filter(s => s.id.toLowerCase().includes(autoAssignSingerSearch.toLowerCase()) || s.name.toLowerCase().includes(autoAssignSingerSearch.toLowerCase()))
                          .map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.id}) - {s.gender}</option>
                        ))}
                      </select>
                      {joinedSingers.length === 0 && (
                        <p className="text-center text-rose-500 font-bold text-xs mt-2">कोई सिंगर जॉइन नहीं हुआ (No singers joined yet)</p>
                      )}
                      {autoAssignSelectedSingerId && (
                        <div className="flex justify-end mt-1">
                          <button 
                            onClick={() => openReport('Singer Profile', autoAssignSelectedSingerId, autoAssignSelectedSingerId)}
                            className="text-[10px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest flex items-center gap-1"
                          >
                            <ShieldAlert size={12} /> Report Singer
                          </button>
                        </div>
                      )}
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
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">1. Select Singer</label>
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
                          {joinedSingers
                            .filter(s => s.id.toLowerCase().includes(manualAssignSingerSearch.toLowerCase()) || s.name.toLowerCase().includes(manualAssignSingerSearch.toLowerCase()))
                            .map(s => (
                            <option key={s.id} value={s.id}>{s.name} ({s.id}) - {s.gender}</option>
                          ))}
                        </select>
                        {joinedSingers.length === 0 && (
                          <p className="text-center text-rose-500 font-bold text-xs mt-2">कोई सिंगर जॉइन नहीं हुआ (No singers joined yet)</p>
                        )}
                        {selectedSingerId && (
                          <div className="flex justify-end mt-1">
                            <button 
                              onClick={() => openReport('Singer Profile', selectedSingerId, selectedSingerId)}
                              className="text-[10px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest flex items-center gap-1"
                            >
                              <ShieldAlert size={12} /> Report Singer
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">2. Select Judge</label>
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
                        {selectedJudgeId && (
                          <div className="flex justify-end mt-1">
                            <button 
                              onClick={() => openReport('Judge Profile', selectedJudgeId, selectedJudgeId)}
                              className="text-[10px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest flex items-center gap-1"
                            >
                              <ShieldAlert size={12} /> Report Judge
                            </button>
                          </div>
                        )}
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
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-lg">{assignment.id}</span>
                          <button 
                            onClick={() => openReport('Assignment', assignment.id, assignment.singerId)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all text-slate-400 hover:text-rose-500"
                            title="Report Assignment"
                          >
                            <ShieldAlert size={12} />
                          </button>
                        </div>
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
                          {/* Edit and Delete buttons removed from Official Mode as per user request. These are available in the Admin Panel. */}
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

      {activeTab === 'events' && (
        <div className="space-y-6">
          {/* Pending OTP Approvals Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 dark:bg-amber-900/30 p-2.5 rounded-xl text-amber-600 dark:text-amber-400">
                <Clock size={20} />
              </div>
              <h3 className="text-lg font-black tracking-tight text-slate-800 dark:text-white">Pending OTP Approvals</h3>
            </div>

            {allPendingJoins.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {allPendingJoins.map((pending) => {
                  const singer = users.find(u => u.id === pending.userId);
                  const isExpired = new Date(pending.expiresAt).getTime() < new Date().getTime();

                  return (
                    <motion.div 
                      key={`${pending.eventId}-${pending.userId}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border-2 border-amber-500/20 space-y-4 relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
                            {singer?.profilePic ? (
                              <img src={singer.profilePic} alt={singer.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <UserCheck size={20} />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-900 dark:text-white truncate max-w-[120px]">{singer?.name || 'Unknown'}</p>
                            <p className="text-[10px] font-mono text-slate-400">{pending.userId}</p>
                          </div>
                        </div>
                        <div className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${isExpired ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                          {isExpired ? 'Expired' : 'Pending'}
                        </div>
                        <button 
                          onClick={() => openReport('Join Card', `${pending.eventId}-${pending.userId}`, pending.userId)}
                          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all text-slate-400 hover:text-rose-500 shadow-sm"
                          title="Report request"
                        >
                          <ShieldAlert size={14} />
                        </button>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                          <Calendar size={14} />
                          <span className="text-[10px] font-bold truncate">{pending.eventName}</span>
                        </div>
                        <div className="flex items-center gap-2 text-indigo-500 dark:text-indigo-400">
                          <Hash size={14} />
                          <span className="text-lg font-black tracking-[0.2em]">{pending.otp}</span>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={() => handleRejectJoin(pending.eventId, pending.userId)}
                          className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                        >
                          <UserX size={14} /> Reject
                        </button>
                        <button 
                          onClick={() => handleApproveJoin(pending.eventId, pending.userId)}
                          className="flex-[2] py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
                        >
                          <CheckCircle size={14} /> Approve
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-400">अभी कोई पेंडिंग अप्रूवल नहीं है। (No pending approvals at the moment.)</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/30 p-2.5 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Calendar size={20} />
              </div>
              <h3 className="text-lg font-black tracking-tight text-slate-800 dark:text-white">Active Events</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.length === 0 ? (
                <div className="col-span-full p-12 text-center text-slate-500 font-medium bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800">
                  कोई इवेंट नहीं मिला। (No events found)
                </div>
              ) : (
                events.map(event => (
                  <div key={event.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl shadow-sm border dark:border-slate-800 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-base font-black text-slate-900 dark:text-white">{event.name}</h4>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{event.category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                          event.status === 'live' ? 'bg-emerald-100 text-emerald-600' :
                          event.status === 'upcoming' ? 'bg-blue-100 text-blue-600' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {event.status}
                        </span>
                        <button 
                          onClick={() => openReport('Event', event.id, '')}
                          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all text-slate-400 hover:text-rose-500"
                        >
                          <ShieldAlert size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 py-2 border-y dark:border-slate-800">
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Participants</p>
                        <p className="text-sm font-black text-slate-800 dark:text-white">{event.participants.length} / {event.limit}</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Date</p>
                        <p className="text-sm font-black text-slate-800 dark:text-white">{new Date(event.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span>ID: {event.id}</span>
                      {event.currentRound && <span>Round: {event.currentRound}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
