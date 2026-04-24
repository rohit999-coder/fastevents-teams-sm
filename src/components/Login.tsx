import React, { useState } from 'react';
import { useStore } from '../store';
import { motion } from 'motion/react';
import { User } from '../types';
import { LogIn, UserPlus, Camera } from 'lucide-react';

export default function Login() {
  const { users, setUsers, setCurrentUser, bannedCountries, bannedDevices, getDeviceId } = useStore();
  const [isRegister, setIsRegister] = useState(false);
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'singer' | 'judge'>('singer');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [autoResize, setAutoResize] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const resizeImage = (file: File, maxWidth: number, maxHeight: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height *= maxWidth / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width *= maxHeight / height;
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('फोटो 5MB से छोटी होनी चाहिए। (Photo must be under 5MB)');
        return;
      }

      try {
        if (autoResize) {
          const resized = await resizeImage(file, 800, 800);
          setProfilePic(resized);
        } else {
          const reader = new FileReader();
          reader.onloadend = () => {
            setProfilePic(reader.result as string);
          };
          reader.readAsDataURL(file);
        }
        setError('');
      } catch (err) {
        setError('फोटो प्रोसेस करने में दिक्कत हुई। (Error processing photo)');
      }
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const deviceId = getDeviceId();
    const isDeviceBanned = bannedDevices.some(d => d.deviceId === deviceId);

    const user = users.find(u => u.id === id && u.password === password);
    if (user) {
      if (user.role !== 'admin' && isDeviceBanned) {
        setError('यह डिवाइस बैन कर दिया गया है। (This device has been banned.)');
        return;
      }
      if (user.country && bannedCountries.includes(user.country)) {
        setError('इस कंट्री के लिए आप बैन हो चुके हैं। (You are banned for this country.)');
        return;
      }
      setCurrentUser(user);
    } else {
      setError('गलत आईडी या पासवर्ड (Invalid ID or Password)');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const deviceId = getDeviceId();
    const isDeviceBanned = bannedDevices.some(d => d.deviceId === deviceId);
    if (isDeviceBanned) {
      setError('यह डिवाइस बैन कर दिया गया है। (This device has been banned.)');
      return;
    }

    if (!name || !password) {
      setError('नाम और पासवर्ड आवश्यक हैं (Name and password are required)');
      return;
    }

    setIsLoading(true);
    let country = 'Unknown';
    try {
      const getPosition = () => new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
      });
      
      try {
        const pos = await getPosition();
        const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`);
        const data = await res.json();
        country = data.countryName || 'Unknown';
      } catch (geoErr) {
        // Fallback to IP if geolocation fails or is denied
        const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
        const data = await res.json();
        country = data.country || 'Unknown';
      }
    } catch (err) {
      console.error('Location fetch failed', err);
    }

    const nonAdmins = users.filter(u => u.role !== 'admin');
    const maxId = nonAdmins.length > 0 ? Math.max(...nonAdmins.map(u => parseInt(u.id, 10))) : 0;
    const newId = String(maxId + 1).padStart(4, '0');

    if (bannedCountries.includes(country)) {
      setError('इस कंट्री के लिए आप बैन हो चुके हैं। (You are banned for this country.)');
      setIsLoading(false);
      return;
    }

    const newUser: User = {
      id: newId,
      name,
      password,
      role,
      gender,
      registerDate: new Date().toISOString(),
      isBanned: false,
      country,
      profilePic: profilePic || undefined,
      deviceId,
      isOnline: false
    };

    setUsers([...users, newUser]);
    setCurrentUser(newUser);
    setIsLoading(false);
  };

  return (
    <div className="min-h-[calc(100vh-120px)] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 dark:border-gray-700/30 relative z-10"
      >
        <div className="flex justify-center mb-8">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="bg-gradient-to-br from-indigo-500 to-violet-600 p-5 rounded-2xl text-white shadow-lg shadow-indigo-500/20"
          >
            {isRegister ? <UserPlus size={36} /> : <LogIn size={36} />}
          </motion.div>
        </div>
        
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            {isRegister ? 'नया अकाउंट (Register)' : 'स्वागत है (Login)'}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">
            {isRegister ? 'सिंगिंग जर्नी शुरू करें' : 'वापस आने के लिए धन्यवाद'}
          </p>
        </div>
        
        {error && (
          <motion.div 
            initial={{ opacity: 0, x: -10 }} 
            animate={{ opacity: 1, x: 0 }} 
            className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl mb-6 text-sm font-semibold border border-red-100 dark:border-red-800/30 flex items-center gap-3"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
            {error}
          </motion.div>
        )}

        <form onSubmit={isRegister ? handleRegister : handleLogin} className="space-y-5">
          {isRegister && (
            <>
              <div className="flex flex-col items-center mb-6">
                <div className="relative group cursor-pointer mb-4">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className={`w-28 h-28 rounded-3xl flex items-center justify-center overflow-hidden border-2 transition-all duration-300 ${profilePic ? 'border-indigo-500 shadow-lg shadow-indigo-500/20' : 'border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50'} group-hover:scale-105`}>
                    {profilePic ? (
                      <img src={profilePic} alt="Profile Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center text-gray-400 dark:text-gray-500">
                        <Camera size={28} className="mb-2" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">DP Upload</span>
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-indigo-600 text-white p-2 rounded-xl shadow-lg border-2 border-white dark:border-gray-800">
                    <Camera size={16} />
                  </div>
                </div>
                
                <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 rounded-xl border border-gray-100 dark:border-gray-800">
                  <input 
                    type="checkbox" 
                    id="autoResize"
                    checked={autoResize}
                    onChange={e => setAutoResize(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="autoResize" className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest cursor-pointer">
                    Auto Resize (Recommended)
                  </label>
                </div>
                <p className="text-[9px] text-gray-400 mt-2 font-medium">Max Limit: 5MB</p>
              </div>
              
              <div className="grid grid-cols-1 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">नाम (Name)</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)}
                    className="w-full p-3.5 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    placeholder="आपका पूरा नाम"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">रोल (Role)</label>
                    <select 
                      value={role} 
                      onChange={e => setRole(e.target.value as 'singer' | 'judge')}
                      className="w-full p-3.5 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all appearance-none"
                    >
                      <option value="singer">सिंगर</option>
                      <option value="judge">जज</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">जेंडर (Gender)</label>
                    <div className="flex p-1 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl">
                      <button 
                        type="button"
                        onClick={() => setGender('male')}
                        className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${gender === 'male' ? 'bg-white dark:bg-gray-800 shadow-sm text-indigo-600' : 'text-gray-400'}`}
                      >
                        M
                      </button>
                      <button 
                        type="button"
                        onClick={() => setGender('female')}
                        className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${gender === 'female' ? 'bg-white dark:bg-gray-800 shadow-sm text-indigo-600' : 'text-gray-400'}`}
                      >
                        F
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {!isRegister && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">आईडी (ID)</label>
              <input 
                type="text" 
                value={id} 
                onChange={e => setId(e.target.value)}
                placeholder="0001 या ADMIN001"
                className="w-full p-3.5 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">पासवर्ड (Password)</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full p-3.5 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              required
            />
          </div>

          <motion.button 
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold py-4 px-4 rounded-xl transition-all shadow-lg shadow-indigo-500/25 flex justify-center items-center gap-2 mt-4"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>चेक कर रहे हैं...</span>
              </>
            ) : (
              <>
                {isRegister ? <UserPlus size={20} /> : <LogIn size={20} />}
                <span>{isRegister ? 'रजिस्टर करें' : 'लॉगिन करें'}</span>
              </>
            )}
          </motion.button>
        </form>

        <div className="mt-8 text-center">
          <button 
            onClick={() => { setIsRegister(!isRegister); setError(''); }}
            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-bold text-sm transition-colors"
          >
            {isRegister ? 'पहले से अकाउंट है? लॉगिन करें' : 'नया अकाउंट? रजिस्टर करें'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
