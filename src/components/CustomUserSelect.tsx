import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ChevronDown, User, Check, Ban, WifiOff } from 'lucide-react';
import { User as UserType } from '../types';

interface CustomUserSelectProps {
  users: UserType[];
  selectedId: string;
  onSelect: (id: string) => void;
  placeholder: string;
  label: string;
}

export default function CustomUserSelect({ users, selectedId, onSelect, placeholder, label }: CustomUserSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const selectedUser = users.find(u => u.id === selectedId);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.id.toLowerCase().includes(search.toLowerCase())
  );

  const updateCoords = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateCoords();
      window.addEventListener('scroll', updateCoords, true);
      window.addEventListener('resize', updateCoords);
    }
    return () => {
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        // Check if the click was inside the portal
        const portal = document.getElementById('custom-select-portal');
        if (portal && portal.contains(event.target as Node)) return;
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">{label}</label>
      
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-3 bg-white dark:bg-slate-900 border-2 rounded-2xl transition-all shadow-sm ${
          isOpen ? 'border-amber-400 ring-4 ring-amber-400/10' : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center gap-3">
          {selectedUser ? (
            <>
              <div className="w-8 h-8 rounded-full border-2 border-amber-400 overflow-hidden shrink-0 shadow-sm">
                {selectedUser.profilePic ? (
                  <img src={selectedUser.profilePic} alt={selectedUser.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                    <User size={16} />
                  </div>
                )}
              </div>
              <div className="text-left">
                <div className="font-black text-slate-900 dark:text-white text-sm leading-tight">{selectedUser.name}</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{selectedUser.id}</div>
              </div>
            </>
          ) : (
            <span className="text-slate-400 font-bold text-sm">{placeholder}</span>
          )}
        </div>
        <ChevronDown size={18} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && createPortal(
        <div 
          id="custom-select-portal"
          className="fixed z-[99999]"
          style={{ 
            top: coords.top - window.scrollY, 
            left: coords.left - window.scrollX, 
            width: coords.width 
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 4, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border-2 border-amber-400 rounded-2xl shadow-2xl shadow-amber-500/40 overflow-hidden flex flex-col"
              style={{ 
                maxHeight: 'min(400px, 60vh)',
              }}
            >
              {/* Sticky Search Header */}
              <div className="p-2.5 border-b dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-20">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    placeholder="नाम या ID से सर्च करें..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-none rounded-xl font-bold text-sm focus:ring-2 focus:ring-amber-400/20 outline-none transition-all"
                    autoFocus
                  />
                </div>
              </div>

              {/* Scrollable List */}
              <div className="flex-1 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y scroll-smooth">
                {filteredUsers.length === 0 ? (
                  <div className="p-10 text-center text-slate-400 font-bold text-sm italic">कोई यूजर नहीं मिला!</div>
                ) : (
                  <div className="divide-y dark:divide-slate-800">
                    {filteredUsers.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => {
                          onSelect(user.id);
                          setIsOpen(false);
                          setSearch('');
                        }}
                        className={`w-full flex items-center justify-between p-4 hover:bg-amber-50 dark:hover:bg-amber-900/10 transition-all relative group active:scale-[0.98] ${
                          selectedId === user.id ? 'bg-amber-50 dark:bg-amber-900/20' : ''
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full border-2 overflow-hidden shrink-0 shadow-md transition-all duration-300 ${
                            user.id === selectedId ? 'border-amber-500 scale-110' : 'border-slate-200 dark:border-slate-700'
                          }`}>
                            {user.profilePic ? (
                              <img src={user.profilePic} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                                <User size={24} />
                              </div>
                            )}
                          </div>
                          <div className="text-left">
                            <div className="font-black text-slate-900 dark:text-white text-base leading-tight flex items-center gap-2">
                              {user.name}
                              {user.isBanned && <Ban size={14} className="text-rose-500" />}
                              {user.isOnline === false && <WifiOff size={14} className="text-slate-400" />}
                            </div>
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{user.id}</div>
                          </div>
                        </div>

                        {selectedId === user.id && (
                          <div className="bg-amber-500 text-white p-1.5 rounded-full shadow-lg shadow-amber-500/40">
                            <Check size={14} strokeWidth={4} />
                          </div>
                        )}

                        {(user.isBanned || user.isOnline === false) && (
                          <div className="absolute inset-0 bg-slate-900/5 dark:bg-slate-900/40 pointer-events-none" />
                        )}
                        
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                           {user.isBanned && <span className="text-[9px] font-black bg-rose-500 text-white px-2 py-0.5 rounded-md uppercase shadow-sm">Banned</span>}
                           {user.isOnline === false && <span className="text-[9px] font-black bg-slate-500 text-white px-2 py-0.5 rounded-md uppercase shadow-sm">Offline</span>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>,
        document.body
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #fbbf24;
          border-radius: 20px;
          border: 1px solid transparent;
          background-clip: content-box;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #f59e0b;
          background-clip: content-box;
        }
        /* Mobile optimization */
        @media (max-width: 640px) {
          .custom-scrollbar::-webkit-scrollbar {
            width: 4px;
          }
        }
      `}} />
    </div>
  );
}

