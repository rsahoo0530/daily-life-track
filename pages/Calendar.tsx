import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isFuture, addMonths, subMonths, isWithinInterval, parseISO, differenceInCalendarDays, startOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Lock, Check, Gift, Info, Calendar as CalIcon, MapPin, Star, Activity } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { MarkTaskModal } from '../components/modals/MarkTaskModal';
import { Proof, Task } from '../types';
import { Button } from '../components/ui/Button';
import { getRealTime } from '../services/timeService';

const HOLIDAYS: Record<string, string> = {
    "01-01": "New Year's Day", 
    "01-26": "Republic Day", 
    "02-14": "Valentine's Day",
    "03-08": "International Women's Day",
    "04-22": "Earth Day",
    "05-01": "Labor Day",
    "06-21": "International Yoga Day",
    "08-15": "Independence Day", 
    "10-02": "Gandhi Jayanti",
    "10-31": "Halloween",
    "12-25": "Christmas Day",
    "12-31": "New Year's Eve"
};

export const Calendar: React.FC = () => {
  const { tasks, markTask, playSound } = useApp();
  const [currentDate, setCurrentDate] = useState(getRealTime());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedTaskForMark, setSelectedTaskForMark] = useState<Task | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getTasksForDay = (date: Date) => {
      const dayStr = format(date, 'yyyy-MM-dd');
      return tasks.filter(t => {
          const start = startOfDay(parseISO(t.startDate));
          const end = startOfDay(parseISO(t.endDate));
          const target = startOfDay(date);
          return target >= start && target <= end;
      }).map(t => ({ ...t, isCompleted: t.completedDates.includes(dayStr) }));
  };

  const getDayStatus = (day: Date) => {
    const tasksOnDay = getTasksForDay(day);
    if (tasksOnDay.length === 0) return 'empty';
    const completedCount = tasksOnDay.filter(t => t.isCompleted).length;
    if (isFuture(day) && !isSameDay(day, getRealTime())) return 'future';
    if (completedCount === tasksOnDay.length) return 'all';
    if (completedCount > 0) return 'some';
    return 'none';
  };

  const isTaskLocked = (day: Date) => {
      const realNow = startOfDay(getRealTime());
      const targetDay = startOfDay(day);
      if (isFuture(targetDay) && !isSameDay(targetDay, realNow)) return true;
      const diff = differenceInCalendarDays(realNow, targetDay);
      // Marking allowed for today and past 3 days only
      return diff > 3;
  };

  const handleMarkConfirm = (taskId: string, proof: Proof) => {
      if (selectedDay) { proof.date = format(selectedDay, 'yyyy-MM-dd'); }
      markTask(taskId, proof);
      setSelectedTaskForMark(null);
  };

  const monthHolidays = Object.entries(HOLIDAYS).filter(([key]) => key.startsWith(format(currentDate, 'MM')));

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-10">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
            <h2 className="text-4xl font-black tracking-tight text-slate-800 dark:text-white">
                {format(currentDate, 'MMMM')} <span className="text-primary">{format(currentDate, 'yyyy')}</span>
            </h2>
            <p className="text-gray-500 font-medium mt-1">Consistency Chronicle & Events</p>
        </div>
        <div className="flex gap-3 bg-white dark:bg-darkcard p-2 rounded-[1.5rem] border dark:border-gray-700 shadow-sm">
            <Button variant="ghost" size="sm" onClick={() => { playSound('click'); setCurrentDate(subMonths(currentDate, 1)); }} className="rounded-xl"><ChevronLeft/></Button>
            <Button variant="secondary" size="sm" onClick={() => { playSound('click'); setCurrentDate(getRealTime()); }} className="text-[10px] font-black uppercase tracking-widest px-4">Today</Button>
            <Button variant="ghost" size="sm" onClick={() => { playSound('click'); setCurrentDate(addMonths(currentDate, 1)); }} className="rounded-xl"><ChevronRight/></Button>
        </div>
      </div>

      <div className="bg-white dark:bg-darkcard rounded-[3rem] p-8 md:p-10 shadow-xl border border-gray-100 dark:border-gray-700">
          <div className="grid grid-cols-7 mb-8 gap-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} className="text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">{d}</div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-y-6 md:gap-y-8 gap-x-2 md:gap-x-4">
            {Array.from({ length: monthStart.getDay() }).map((_, i) => <div key={`empty-${i}`} className="aspect-square" />)}
            {days.map(day => {
                const status = getDayStatus(day);
                const isToday = isSameDay(day, getRealTime());
                const isSelected = selectedDay && isSameDay(day, selectedDay);
                const holidayName = HOLIDAYS[format(day, 'MM-dd')];
                
                return (
                    <button 
                        key={day.toISOString()}
                        onClick={() => { playSound('click'); setSelectedDay(day); }}
                        className={`
                            aspect-square rounded-[1rem] md:rounded-[1.5rem] flex flex-col items-center justify-center text-sm font-black transition-all relative group
                            ${isToday ? 'bg-primary text-white shadow-xl shadow-primary/30' : ''}
                            ${isSelected && !isToday ? 'ring-2 ring-primary bg-primary/5 text-primary' : ''}
                            ${!isToday && !isSelected ? 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200' : ''}
                        `}
                    >
                        <span className="relative z-10">{format(day, 'd')}</span>
                        {holidayName && (
                            <div className="absolute top-1 right-1 text-gold animate-pulse">
                                <Star size={10} fill="currentColor" />
                            </div>
                        )}
                        {status !== 'empty' && (
                            <div className="mt-1.5 flex gap-1">
                                <div className={`w-1.5 h-1.5 rounded-full ${status === 'all' ? (isToday ? 'bg-white' : 'bg-green-500') : status === 'some' ? 'bg-amber-500' : (isToday ? 'bg-white/40' : 'bg-red-500')}`} />
                            </div>
                        )}
                    </button>
                );
            })}
          </div>
      </div>

      <div className="bg-white dark:bg-darkcard rounded-[2.5rem] p-8 border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10">
              <Gift size={80} className="text-gold" />
          </div>
          <h3 className="font-black text-lg mb-6 flex items-center gap-3 text-slate-800 dark:text-slate-200 uppercase tracking-widest">
            <Star size={20} className="text-gold" /> Significant Days
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {monthHolidays.length > 0 ? monthHolidays.map(([dateStr, name]) => (
                  <div key={dateStr} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl flex items-center gap-4 border dark:border-white/5 group hover:border-gold/30 transition-colors">
                      <div className="w-12 h-12 bg-white dark:bg-dark rounded-xl flex flex-col items-center justify-center shadow-sm border dark:border-gray-700">
                          <span className="text-[10px] font-black text-gold uppercase">{format(currentDate, 'MMM')}</span>
                          <span className="text-lg font-black leading-tight">{dateStr.split('-')[1]}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-300 group-hover:text-gold transition-colors">{name}</span>
                  </div>
              )) : (
                  <p className="text-gray-400 text-sm italic py-4 col-span-full">No significant events this month.</p>
              )}
          </div>
      </div>

      <Modal isOpen={!!selectedDay} onClose={() => setSelectedDay(null)} title={selectedDay ? format(selectedDay, 'EEEE, MMMM do') : ''}>
         {selectedDay && (
             <div className="space-y-6">
                 <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border dark:border-white/5">
                     <div className="p-2 bg-primary/10 rounded-lg text-primary"><Activity size={18}/></div>
                     <div>
                         <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Schedule</p>
                         <p className="text-sm font-bold">{getTasksForDay(selectedDay).length} Linked Quests</p>
                     </div>
                 </div>

                 <div className="space-y-3">
                     {getTasksForDay(selectedDay).map(t => {
                         const locked = isTaskLocked(selectedDay);
                         return (
                             <div key={t.id} className="flex items-center justify-between p-5 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 hover:shadow-md transition-shadow">
                                 <div className="flex-1 min-w-0 pr-4">
                                     <p className="font-black text-slate-800 dark:text-white truncate">{t.name}</p>
                                     <span className="text-[10px] uppercase tracking-widest text-gray-500 font-black flex items-center gap-1 mt-0.5">
                                         <MapPin size={8}/> {t.category}
                                     </span>
                                 </div>
                                 <div className="shrink-0">
                                     {t.isCompleted ? (
                                         <div className="flex items-center gap-1 text-green-500 font-black text-xs uppercase tracking-widest bg-green-500/10 px-3 py-1.5 rounded-lg border border-green-500/20">
                                             <Check size={14}/> Verified
                                         </div>
                                     ) : (
                                         locked ? (
                                             <div className="flex items-center gap-1 text-gray-400 bg-gray-100 dark:bg-gray-700/50 px-3 py-1.5 rounded-lg text-xs font-bold">
                                                 <Lock size={12} /> Locked
                                             </div>
                                         ) : (
                                             <Button size="sm" onClick={() => { playSound('click'); setSelectedTaskForMark(t); }} className="rounded-xl px-4 py-1.5 text-xs font-black uppercase">
                                                 Mark Done
                                             </Button>
                                         )
                                     )}
                                 </div>
                             </div>
                         );
                     })}
                     {getTasksForDay(selectedDay).length === 0 && (
                         <div className="text-center py-10 opacity-40">
                             <CalIcon size={40} className="mx-auto mb-3" />
                             <p className="text-xs font-bold uppercase tracking-widest">No activities for this date</p>
                         </div>
                     )}
                 </div>
                 
                 <div className="pt-4 border-t dark:border-gray-700 flex justify-end">
                    <Button variant="secondary" size="sm" onClick={() => setSelectedDay(null)} className="rounded-xl font-bold">Dismiss</Button>
                 </div>
             </div>
         )}
      </Modal>

      <MarkTaskModal 
        isOpen={!!selectedTaskForMark} 
        onClose={() => setSelectedTaskForMark(null)} 
        task={selectedTaskForMark} 
        onConfirm={handleMarkConfirm} 
        playSound={playSound} 
      />
    </div>
  );
};