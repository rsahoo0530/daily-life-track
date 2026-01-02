import React, { useEffect, useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { QUOTES, MOOD_OPTIONS } from '../constants';
import { format, subDays, addDays, parseISO, startOfMonth } from 'date-fns';
import { TrendingUp, CheckCircle, Heart, DollarSign, Quote, Activity, ChevronRight, Smile, Zap, Crown, Flame, Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, ResponsiveContainer, Tooltip as ReTooltip } from 'recharts';
import { Confetti } from '../components/ui/Confetti';
import { getRealTime, getRealDateString } from '../services/timeService';

export const Dashboard: React.FC = () => {
  const { user, tasks, todos, expenses, journal, dailyMoods, proofs } = useApp();
  const [showConfetti, setShowConfetti] = useState(false);
  const [realNow, setRealNow] = useState(new Date());
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [proofIndex, setProofIndex] = useState(0);

  useEffect(() => {
      setRealNow(getRealTime());
      const interval = setInterval(() => setRealNow(getRealTime()), 60000); 
      setQuoteIndex(Math.floor(Math.random() * QUOTES.length));
      return () => clearInterval(interval);
  }, []);

  const todayStr = getRealDateString();
  const habitsDoneToday = tasks.filter(t => t.completedDates.includes(todayStr)).length;
  const habitsTotal = tasks.length;
  const progressPercent = habitsTotal > 0 ? Math.round((habitsDoneToday / habitsTotal) * 100) : 0;

  useEffect(() => {
    if (habitsTotal > 0 && habitsDoneToday === habitsTotal) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2000);
    }
  }, [habitsDoneToday, habitsTotal]);

  // Proof Carousel logic
  const proofsWithImages = proofs.filter(p => !!p.imageUrl);
  useEffect(() => {
    if (proofsWithImages.length > 0) {
      const interval = setInterval(() => {
        setProofIndex(prev => (prev + 1) % proofsWithImages.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [proofsWithImages.length]);

  const weeklyData = Array.from({length: 7}, (_, i) => {
      const d = subDays(realNow, 6 - i);
      const dStr = format(d, 'yyyy-MM-dd');
      let count = tasks.filter(t => t.completedDates.includes(dStr)).length;
      return { day: format(d, 'EEE'), count };
  });

  const moodSnapshot = useMemo(() => {
    const firstOfMonth = startOfMonth(realNow);
    const monthMoods = dailyMoods.filter(m => parseISO(m.date) >= firstOfMonth);
    const counts: Record<string, number> = {};
    monthMoods.forEach(m => { counts[m.moodKey] = (counts[m.moodKey] || 0) + 1; });
    const dominantKey = Object.keys(counts).sort((a,b) => counts[b] - counts[a])[0];
    const dominant = MOOD_OPTIONS.find(o => o.key === dominantKey);
    return { dominant, total: monthMoods.length, counts };
  }, [dailyMoods, realNow]);

  const momentumScore = useMemo(() => {
    let score = 0;
    score += (progressPercent / 100) * 50;
    const completedTodos = todos.filter(t => t.completed).length;
    score += todos.length > 0 ? (completedTodos / todos.length) * 30 : 30;
    if (journal.some(j => j.date.startsWith(todayStr))) score += 20;
    return Math.round(score);
  }, [progressPercent, todos, journal, todayStr]);

  const topStreaks = [...tasks].sort((a, b) => b.streaks - a.streaks).slice(0, 3);

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <Confetti trigger={showConfetti} />

      <section className="relative overflow-hidden rounded-[3rem] bg-gradient-to-br from-royal via-indigo-900 to-black p-10 md:p-14 text-white shadow-2xl transition-all border border-white/5 group">
        <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity">
            <Crown size={120} className="text-gold/20" />
        </div>
        <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-block px-4 py-1.5 rounded-full bg-gold/10 text-gold text-[10px] font-black mb-6 border border-gold/20 uppercase tracking-[0.2em]">
                  {format(realNow, 'EEEE, MMMM do')}
              </div>
              <h1 className="text-4xl md:text-6xl font-black mb-4 leading-tight tracking-tight">
                Welcome back, <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-gold to-amber-500">{user?.name}</span>
              </h1>
              <div className="bg-white/5 backdrop-blur-md rounded-3xl p-6 border border-white/10 inline-block max-w-lg mt-4 ring-1 ring-white/5">
                <p className="italic text-xl font-light opacity-80 leading-relaxed text-slate-300">"{QUOTES[quoteIndex]}"</p>
              </div>
            </div>
            
            <div className="bg-white/5 backdrop-blur-xl rounded-[2.5rem] p-10 border border-white/10 shadow-2xl ring-1 ring-white/10">
                <div className="flex justify-between items-center mb-8">
                    <h3 className="font-black text-xl uppercase tracking-widest text-slate-200">Daily Progress</h3>
                    <div className="flex items-center gap-2 px-3 py-1 bg-gold/10 rounded-full border border-gold/20">
                        <Zap size={14} className="text-gold" />
                        <span className="text-[10px] font-bold text-gold">ACTIVE</span>
                    </div>
                </div>
                <div className="space-y-8">
                    <div>
                        <div className="flex justify-between text-xs mb-3 font-black uppercase tracking-[0.2em] text-slate-400">
                            <span>Today's Conquests</span>
                            <span className="text-gold">{habitsDoneToday} / {habitsTotal}</span>
                        </div>
                        <div className="w-full bg-white/10 rounded-full h-5 overflow-hidden p-1 border border-white/5">
                            <div className="bg-gradient-to-r from-gold to-amber-600 rounded-full h-full transition-all duration-1000 shadow-[0_0_20px_rgba(251,191,36,0.3)]" style={{ width: `${progressPercent}%` }}></div>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-6 border-t border-white/5 pt-8">
                        <div className="text-center group/stat">
                            <span className="block text-3xl font-black text-white group-hover:text-gold transition-colors">{todos.filter(t=>!t.completed).length}</span>
                            <span className="text-[10px] opacity-40 uppercase tracking-[0.2em] font-black">To-Dos</span>
                        </div>
                        <div className="text-center border-x border-white/5 group/stat">
                            <span className="block text-3xl font-black text-white group-hover:text-gold transition-colors">₹{expenses.filter(e => e.date.startsWith(todayStr)).reduce((a,b)=>a+b.amount,0)}</span>
                            <span className="text-[10px] opacity-40 uppercase tracking-[0.2em] font-black">Spent</span>
                        </div>
                        <div className="text-center group/stat">
                            <span className="block text-3xl font-black text-white group-hover:text-gold transition-colors">{journal.filter(j=>j.date.startsWith(todayStr)).length}</span>
                            <span className="text-[10px] opacity-40 uppercase tracking-[0.2em] font-black">Journals</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {[
                    { label: 'Growth', value: tasks.length, icon: TrendingUp, color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
                    { label: 'Action', value: todos.filter(t=>!t.completed).length, icon: CheckCircle, color: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' },
                    { label: 'Vibe', value: dailyMoods.find(m => m.date === todayStr) ? MOOD_OPTIONS.find(o => o.key === dailyMoods.find(m => m.date === todayStr)?.moodKey)?.emoji : '?', icon: Heart, color: 'bg-pink-500/10 text-pink-500 border-pink-500/20' },
                    { label: 'Wealth', value: `₹${expenses.reduce((a,b)=>a+b.amount,0).toFixed(0)}`, icon: DollarSign, color: 'bg-gold/10 text-gold border-gold/20' }
                ].map((stat, i) => (
                    <div key={i} className="bg-white dark:bg-darkcard p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center text-center hover:scale-[1.02] transition-all">
                        <div className={`p-4 rounded-2xl mb-3 ${stat.color} border`}>
                            <stat.icon size={24} />
                        </div>
                        <span className="text-3xl font-black text-slate-800 dark:text-white">{stat.value}</span>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase font-black tracking-[0.2em] mt-1">{stat.label}</span>
                    </div>
                ))}
            </div>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Top Streaks */}
                <div className="bg-white dark:bg-darkcard p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm">
                    <h3 className="font-black text-xl mb-6 flex items-center gap-2">
                        <Flame className="text-orange-500" /> Top Streaks
                    </h3>
                    <div className="space-y-4">
                        {topStreaks.map(t => (
                            <div key={t.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl">
                                <span className="font-bold truncate max-w-[140px]">{t.name}</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-black text-orange-500">{t.streaks}</span>
                                    <span className="text-[10px] font-bold text-gray-400 uppercase">Days</span>
                                </div>
                            </div>
                        ))}
                        {topStreaks.length === 0 && <p className="text-center text-gray-400 py-4 italic">No active habits.</p>}
                    </div>
                </div>

                {/* Proof Wall Carousel */}
                <div className="bg-white dark:bg-darkcard p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden">
                    <h3 className="font-black text-xl mb-6 flex items-center gap-2">
                        <ImageIcon className="text-primary" /> Recent Proof
                    </h3>
                    <div className="h-48 relative rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                        {proofsWithImages.length > 0 ? (
                            <div className="w-full h-full relative">
                                <img 
                                    src={proofsWithImages[proofIndex].imageUrl} 
                                    className="w-full h-full object-cover animate-fade-in" 
                                    alt="User Proof"
                                    key={proofsWithImages[proofIndex].id}
                                />
                                <div className="absolute bottom-0 left-0 right-0 p-3 bg-black/50 text-white text-xs backdrop-blur-sm">
                                    {proofsWithImages[proofIndex].remark}
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400 italic">
                                <p>No photo proof yet.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-darkcard p-10 rounded-[3rem] shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6">
                    <Activity size={40} className="text-primary/10 group-hover:text-primary/20 transition-colors" />
                </div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                    <div>
                        <h3 className="font-black text-2xl flex items-center gap-3">
                            <Zap size={24} className="text-gold"/> Weekly Review
                        </h3>
                        <p className="text-sm text-gray-500 font-medium mt-1">Completion trends over the last 7 days</p>
                    </div>
                    <div className="bg-primary/10 px-6 py-3 rounded-2xl border border-primary/20">
                        <span className="text-4xl font-black text-primary">{momentumScore}</span>
                        <span className="text-xs font-bold text-primary ml-1 uppercase">/ 100</span>
                    </div>
                </div>
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={weeklyData}>
                            <defs>
                                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <ReTooltip 
                                contentStyle={{backgroundColor: '#1e293b', border: 'none', borderRadius: '16px', color: 'white', fontWeight: 'bold'}} 
                                cursor={{stroke: '#6366f1', strokeWidth: 2}}
                            />
                            <Area type="monotone" dataKey="count" stroke="#6366f1" fillOpacity={1} fill="url(#colorCount)" strokeWidth={5} activeDot={{r: 10, strokeWidth: 0}} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>

        <div className="space-y-8">
            <div className="bg-white dark:bg-darkcard p-10 rounded-[3rem] border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-gold via-rose-500 to-indigo-600"></div>
                <h3 className="font-black text-xl mb-8 flex items-center gap-3">
                    <Smile size={28} className="text-gold"/> Mood Trends
                </h3>
                <div className="flex flex-col items-center py-8 bg-slate-50 dark:bg-slate-800/40 rounded-[2.5rem] border dark:border-white/5 transition-transform group-hover:scale-[1.02]">
                    {moodSnapshot.dominant ? (
                        <>
                            <div className="relative mb-6">
                                <div className="absolute inset-0 bg-gold/20 blur-2xl rounded-full"></div>
                                <span className="text-8xl relative z-10 block">{moodSnapshot.dominant.emoji}</span>
                            </div>
                            <p className="font-black text-3xl uppercase tracking-[0.2em] text-slate-800 dark:text-white">{moodSnapshot.dominant.label}</p>
                            <p className="text-[10px] text-gray-500 mt-3 font-black uppercase tracking-widest bg-white dark:bg-dark p-1.5 px-3 rounded-full">
                                MONTHLY FREQUENCY
                            </p>
                            <div className="mt-8 grid grid-cols-2 gap-4 w-full px-10">
                                <div className="text-center bg-white dark:bg-dark p-3 rounded-2xl shadow-sm">
                                    <span className="block text-2xl font-black">{moodSnapshot.total}</span>
                                    <span className="text-[10px] text-gray-400 font-bold uppercase">Check-ins</span>
                                </div>
                                <div className="text-center bg-white dark:bg-dark p-3 rounded-2xl shadow-sm">
                                    <span className="block text-2xl font-black text-primary">
                                        {Math.round(((moodSnapshot.counts[moodSnapshot.dominant.key] || 0) / (moodSnapshot.total || 1)) * 100)}%
                                    </span>
                                    <span className="text-[10px] text-gray-400 font-bold uppercase">Consistency</span>
                                </div>
                            </div>
                        </>
                    ) : (
                        <p className="text-gray-400 text-sm italic py-4">Checking emotional baseline...</p>
                    )}
                </div>
                <div className="mt-8 pt-8 border-t dark:border-gray-800">
                    <Link to="/insights" className="text-primary text-[10px] font-black hover:underline flex items-center justify-center gap-2 uppercase tracking-[0.3em]">
                        View Detailed History <ChevronRight size={14}/>
                    </Link>
                </div>
            </div>

            <div className="bg-white dark:bg-darkcard p-10 rounded-[3rem] shadow-sm border border-gray-100 dark:border-gray-700">
                <h3 className="font-black text-xl mb-8 flex items-center gap-3"><Quote size={28} className="text-indigo-500"/> Daily Wisdom</h3>
                <div className="p-6 bg-slate-50 dark:bg-slate-800/40 rounded-[2rem] border dark:border-white/5">
                    <p className="italic text-gray-600 dark:text-gray-300 leading-relaxed font-medium">"{QUOTES[quoteIndex]}"</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};