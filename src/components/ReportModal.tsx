import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, X, AlertTriangle } from 'lucide-react';
import { useStore } from '../store';
import { Report } from '../types';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: string;
  targetId: string;
  reportedUserId: string;
}

const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, targetType, targetId, reportedUserId }) => {
  const { currentUser, setReports } = useStore();
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim() || !currentUser) return;

    setIsSubmitting(true);
    
    const newReport: Report = {
      id: 'REP' + Math.random().toString(36).substring(2, 9).toUpperCase(),
      reporterId: currentUser.id,
      reportedUserId,
      reason: reason.trim(),
      date: new Date().toISOString(),
      status: 'pending',
      targetType,
      targetId
    };

    setReports(prev => [...prev, newReport]);
    
    setIsSubmitting(false);
    setShowSuccess(true);
    
    setTimeout(() => {
      setShowSuccess(false);
      setReason('');
      onClose();
    }, 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
          >
            {showSuccess ? (
              <div className="p-12 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <ShieldAlert size={32} />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">रिपोर्ट भेज दी गई है!</h3>
                <p className="text-slate-500 text-sm font-bold">आपकी रिपोर्ट एडमिन को प्राप्त हो गई है। हम जल्द ही इस पर कार्रवाई करेंगे।</p>
              </div>
            ) : (
              <>
                <div className="p-6 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl">
                      <ShieldAlert size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">रिपोर्ट करें (Report)</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{targetType} ID: {targetId}</p>
                    </div>
                  </div>
                  <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400">
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 p-4 rounded-2xl flex gap-3">
                    <AlertTriangle className="text-amber-600 shrink-0" size={20} />
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-500 leading-relaxed">
                      कृपया रिपोर्ट करने का सही कारण बताएं। गलत रिपोर्ट करने पर आपके अकाउंट पर कार्रवाई की जा सकती है।
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">रिपोर्ट का कारण (Reason for reporting)</label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="यहाँ विस्तार से लिखें..."
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-2xl font-bold text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all h-32 resize-none"
                    ></textarea>
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={onClose}
                      className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-sm transition-all"
                    >
                      रद्द करें (Cancel)
                    </button>
                    <button 
                      onClick={handleSubmit}
                      disabled={!reason.trim() || isSubmitting}
                      className="flex-1 py-4 bg-rose-600 disabled:bg-slate-300 hover:bg-rose-700 text-white rounded-2xl font-black text-sm shadow-lg shadow-rose-500/20 transition-all"
                    >
                      {isSubmitting ? 'भेज रहे हैं...' : 'रिपोर्ट भेजें (Submit)'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ReportModal;
