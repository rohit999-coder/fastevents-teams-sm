import React, { useState } from 'react';
import { StoreProvider, useStore } from './store';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import JudgeDashboard from './components/JudgeDashboard';
import SingerDashboard from './components/SingerDashboard';
import { Moon, Sun, LogOut, Mic2, Users, UserCheck, ClipboardList, Wallet, Globe, Smartphone, Clock, CheckCircle2, LayoutDashboard, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const Main = () => {
  const { currentUser, theme, toggleTheme, logout, bannedDevices, getDeviceId } = useStore();

  const deviceId = getDeviceId();
  const isDeviceBanned = bannedDevices.some(d => d.deviceId === deviceId);

  // Block if logged in as non-admin and device is banned
  if (currentUser && currentUser.role !== 'admin' && isDeviceBanned) {
    return (
      <div className="min-h-screen bg-rose-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-rose-100 dark:border-rose-900/50">
          <div className="w-20 h-20 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Smartphone size={40} />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Device Banned</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-6">
            इस डिवाइस को एडमिन द्वारा बैन कर दिया गया है। आप इस डिवाइस से ऐप का इस्तेमाल नहीं कर सकते।
            <br/><br/>
            <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500">ID: {deviceId}</span>
          </p>
          <button onClick={logout} className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-2 rounded-xl font-bold">
            Logout
          </button>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans">
        <header className="glass-card sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-14 sm:h-16 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 text-white p-1.5 rounded-lg shadow-lg">
                <Mic2 size={20} />
              </div>
              <h1 className="text-lg font-display font-bold tracking-tight">
                Singing<span className="text-indigo-600">App</span>
              </h1>
            </div>
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </header>
        <main className="p-4">
          <Login />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans flex flex-col">
      {/* Header */}
      <header className="glass-card sticky top-0 z-50 px-4 h-14 sm:h-16 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 text-white p-1.5 rounded-lg shadow-lg">
            <Mic2 size={20} />
          </div>
          <h1 className="text-lg font-display font-bold tracking-tight">
            Singing<span className="text-indigo-600">App</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden sm:flex items-center gap-2 mr-2">
            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700">
              {currentUser.profilePic ? (
                <img src={currentUser.profilePic} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                <Users size={14} />
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold leading-none">{currentUser.name}</span>
              <span className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">{currentUser.role}</span>
            </div>
          </div>
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button onClick={logout} className="p-2 rounded-full text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-3 sm:p-6 lg:p-8 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          {currentUser.role === 'admin' && <AdminDashboard />}
          {currentUser.role === 'judge' && <JudgeDashboard />}
          {currentUser.role === 'singer' && <SingerDashboard />}
        </div>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <Main />
    </StoreProvider>
  );
}
