import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, Legend } from 'recharts';
import { Flame, CheckCircle, XCircle, Trophy, Smile, Filter, Calendar, Activity, TrendingUp } from 'lucide-react';
import { format, subDays, parseISO, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { MOOD_OPTIONS } from '../constants';

export const Insights: React.FC = () => {
  const { tasks, dailyMoods } = useApp();
  const [moodMonth, setMoodMonth] = useState(format(new Date(), 'yyyy-MM'));

  const totalTasks = tasks.length;
  const averageStreak = totalTasks > 0 ? Math.round(tasks.reduce((acc, t) => acc + t.streaks, 0) / totalTasks) : 0;
  
  const today = new Date();
  const last30Days = Array.from({length: 30}, (_, i) => subDays(today, i));
  let completedCount30 = 0, possibleCount30 = 0;
  last30Days.forEach(day => {
      const dayStr = format(day, 'yyyy-MM-dd');
      tasks.forEach(task => {
          if (parseISO(task.startDate) <= day && parseISO(task.endDate) >= day) {
              possibleCount30++;
              if (task.completedDates.includes(dayStr)) completedCount30++;
          }
      });
  });

  const moodPatternData = useMemo(() => {
      const start = startOfMonth(parseISO(moodMonth + "-01"));
      const end = endOfMonth(start);
      const targetMoods = dailyMoods.filter(m => {
          const d = parseISO(m.date);
          return d >= start && d <= end;
      });
      const counts: Record<string, number> = {};
      targetMoods.forEach(m => { counts[m.moodKey] = (counts[m.moodKey] || 0) + 1; });
      return MOOD_OPTIONS.map(opt => ({
          key: opt.key,
          name: opt.label,
          emoji: opt.emoji,
          count: counts[opt.key] || 0
      })).filter(d => d.count > 0);
  }, [dailyMoods, moodMonth]);

  const catCompletion = useMemo(() => {
      const cats: Record<string, { total: number, done: number }> = {};
      tasks.forEach(t => {
          if (!cats[t.category]) cats[t.category] = { total: 0, done: 0 };
          cats[t.category].done += t.completedDates.length;
          // Simple estimation: days since creation
          const daysActive = Math.max(1, Math.ceil((new Date().getTime() - new Date(t.createdAt).getTime()) / (1000 * 3600 * 24)));
          cats[t.category].total += daysActive; 
      });
      return Object.keys(cats).map(k => ({
          name: k,
          rate: Math.round((cats[k].done / Math.max(1, cats[k].total)) * 100) || 0
      }));
  }, [tasks]);

  const monthOptions = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), i);
      return { value: format(d, 'yyyy-MM'), label: format(d, 'MMMM yyyy') };
  });

  const chartColors = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#fbbf24', '#22c55e', '#64748b'];

  return (
    <div className="space-y-10 animate-fade-in pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h2 className="text-4xl font-black text-slate-800 dark:text-white">Insights & Metrics</h2>
            <p className="text-gray-500 font-medium">Analyze your performance across all dimensions.</p>
        </div>
        <div className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-darkcard rounded-2xl border dark:border-gray-700 shadow-sm">
            <Calendar size={18} className="text-primary" />
            <span className="text-xs font-black uppercase tracking-widest">{format(new Date(), 'MMMM yyyy')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: "Avg. Streak", value: averageStreak, sub: "Consistency", icon: Flame, color: "bg-orange-500" },
          { title: "Success Rate", value: `${Math.round((completedCount30 / (possibleCount30 || 1)) * 100)}%`, sub: "30-day efficacy", icon: CheckCircle, color: "bg-green-500" },
          { title: "Active Quests", value: totalTasks, sub: "Objectives", icon: Trophy, color: "bg-purple-500" },
          { title: "Efficiency", value: momentumScoreFromTasks(tasks), sub: "Task momentum", icon: TrendingUp, color: "bg-indigo-500" }
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-darkcard p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm flex items-start justify-between group hover:scale-[1.02] transition-transform">
            <div>
                <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">{stat.title}</p>
                <h3 className="text-4xl font-black mt-2 text-slate-800 dark:text-white">{stat.value}</h3>
                <p className="text-[10px] text-gray-500 font-bold mt-3 uppercase tracking-widest flex items-center gap-1">
                    <Activity size={10}/> {stat.sub}
                </p>
            </div>
            <div className={`p-4 rounded-[1.2rem] ${stat.color} text-white shadow-xl`}><stat.icon size={28} /></div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
          {/* Mood Chart */}
          <div className="bg-white dark:bg-darkcard p-10 rounded-[3rem] border border-gray-100 dark:border-gray-700 shadow-xl relative overflow-hidden group">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                  <div>
                      <h3 className="text-2xl font-black flex items-center gap-3">
                        <Smile size={28} className="text-gold" /> Mood Breakdown
                      </h3>
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-[0.3em] mt-2 block">Monthly distribution</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800 p-1 rounded-2xl flex items-center border dark:border-white/5 shadow-inner">
                      <select 
                          value={moodMonth} 
                          onChange={e => setMoodMonth(e.target.value)}
                          className="bg-transparent border-none text-[10px] font-black uppercase tracking-widest outline-none px-4 py-2.5 cursor-pointer text-slate-700 dark:text-slate-300"
                      >
                          {monthOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                      </select>
                  </div>
              </div>
              <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={moodPatternData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                          <XAxis 
                            dataKey="name" 
                            tick={({ x, y, payload, index }) => {
                                const data = moodPatternData[index];
                                return (
                                    <g transform={`translate(${x},${y})`}>
                                        <text x={0} y={0} dy={16} textAnchor="middle" fill="#94a3b8" fontSize={10} fontWeight="black">
                                            {data.emoji} {data.name.toUpperCase()}
                                        </text>
                                    </g>
                                );
                            }}
                          />
                          <YAxis hide />
                          <Tooltip 
                            cursor={{fill: 'rgba(99, 102, 241, 0.05)'}} 
                            content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                        <div className="bg-[#1e293b] p-4 rounded-2xl shadow-2xl border border-white/5">
                                            <p className="text-2xl mb-1">{data.emoji}</p>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{data.name}</p>
                                            <p className="text-xl font-black text-white mt-1">{data.count} Days</p>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                          />
                          <Bar dataKey="count" radius={[12, 12, 0, 0]} barSize={40}>
                            {moodPatternData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                            ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
                  {moodPatternData.length === 0 && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center opacity-30 pointer-events-none">
                          <Smile size={60} className="mb-4" />
                          <p className="text-sm font-black uppercase tracking-[0.3em]">No data for this month</p>
                      </div>
                  )}
              </div>
          </div>

          {/* Category Completion Chart */}
          <div className="bg-white dark:bg-darkcard p-10 rounded-[3rem] border border-gray-100 dark:border-gray-700 shadow-xl relative overflow-hidden group">
              <h3 className="text-2xl font-black mb-8 flex items-center gap-3">
                <TrendingUp size={28} className="text-green-500" /> Completion Rate
              </h3>
              <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={catCompletion}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.1} />
                          <XAxis dataKey="name" tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 'bold'}} />
                          <YAxis unit="%" tick={{fontSize: 12, fill: '#94a3b8'}} />
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderRadius: '12px', border: 'none', color: '#fff' }} />
                          <Bar dataKey="rate" fill="#10b981" radius={[8, 8, 0, 0]} name="Rate" />
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          </div>
      </div>
    </div>
  );
};

const momentumScoreFromTasks = (tasks: any[]) => {
    if (tasks.length === 0) return "0%";
    const total = tasks.length;
    const completed = tasks.reduce((acc: number, t: any) => acc + (t.streaks > 0 ? 1 : 0), 0);
    return `${Math.round((completed / total) * 100)}%`;
};