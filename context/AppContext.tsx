import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState, User, Task, Proof, JournalEntry, Todo, Expense, Challenge, DailyMood } from '../types';
import { auth, db } from '../services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  sendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth';
import { 
    doc, 
    setDoc, 
    collection, 
    deleteDoc, 
    updateDoc,
    onSnapshot,
    getDocs
} from 'firebase/firestore';
import { encryptObject, decryptObject, decryptText, encryptText } from '../services/encryptionService';
import { initRealTime, getRealTime } from '../services/timeService';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextType extends AppState {
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  markTask: (taskId: string, proof: Proof) => void;
  addJournal: (entry: JournalEntry) => void;
  updateJournal: (entry: JournalEntry) => void;
  deleteJournal: (id: string) => void;
  addTodo: (todo: Todo) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  addExpense: (expense: Expense) => void;
  updateExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  addChallenge: (challenge: Challenge) => void;
  updateChallenge: (challenge: Challenge) => void;
  deleteChallenge: (id: string) => void;
  addDailyMood: (moodKey: string) => Promise<void>;
  updateUser: (updates: Partial<User>, newPassword?: string) => Promise<void>;
  deleteAccountData: () => Promise<void>;
  toggleSound: () => void;
  toggleDarkMode: () => void;
  playSound: (type: 'click' | 'success' | 'error' | 'sparkle') => void;
  resetData: () => void;
  importData: (data: string) => boolean;
  exportData: () => string;
  toasts: Toast[];
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  registeredUsers: User[]; 
}

const DATA_PREFIX = 'lifesync_data_';
const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [dailyMoods, setDailyMoods] = useState<DailyMood[]>([]);
  const [settings, setSettings] = useState({ soundEnabled: true, darkMode: true });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => { initRealTime(); }, []);

  const loadLocalBackup = useCallback((uid: string) => {
      try {
          const savedData = localStorage.getItem(`${DATA_PREFIX}${uid}`);
          if (savedData) {
              const parsed = JSON.parse(savedData);
              if (parsed.tasks) setTasks(parsed.tasks);
              if (parsed.proofs) setProofs(parsed.proofs);
              if (parsed.journal) setJournal(parsed.journal);
              if (parsed.todos) setTodos(parsed.todos);
              if (parsed.expenses) setExpenses(parsed.expenses);
              if (parsed.challenges) setChallenges(parsed.challenges);
              if (parsed.dailyMoods) setDailyMoods(parsed.dailyMoods);
              if (parsed.settings) setSettings(parsed.settings);
              return parsed.profile || {};
          }
      } catch (e) {}
      return {};
  }, []);

  useEffect(() => {
    if (user?.id) {
        const userKey = `${DATA_PREFIX}${user.id}`;
        localStorage.setItem(userKey, JSON.stringify({ 
            tasks, proofs, journal, todos, expenses, challenges, dailyMoods, settings,
            profile: { bio: user.bio, gender: user.gender, dob: user.dob }
        }));
    }
  }, [user, tasks, proofs, journal, todos, expenses, challenges, dailyMoods, settings]);

  useEffect(() => {
    let unsubUser: () => void, unsubTasks: () => void, unsubProofs: () => void, unsubJournal: () => void,
        unsubTodos: () => void, unsubExpenses: () => void, unsubChallenges: () => void, unsubMoods: () => void;

    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const uid = fbUser.uid;
        const localProfile = loadLocalBackup(uid);
        setUser({
            id: uid, email: fbUser.email || '', name: fbUser.displayName || 'User',
            avatar: fbUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`,
            bio: localProfile.bio || 'New Member', gender: localProfile.gender || 'Not Specified', dob: localProfile.dob || '', secretKey: '' 
        });

        unsubUser = onSnapshot(doc(db, 'users', uid), (docSnap) => {
             if (docSnap.exists()) {
                 const data = docSnap.data();
                 if (data.settings) setSettings(data.settings);
                 let profileData = data.profile || {};
                 profileData = decryptObject(profileData, uid, ['bio', 'secretKey']);
                 setUser(prev => prev ? ({ ...prev, ...profileData }) : null);
             } else {
                 setDoc(docSnap.ref, { settings: { soundEnabled: true, darkMode: true }, profile: {} }, { merge: true });
             }
        });

        unsubTasks = onSnapshot(collection(db, 'users', uid, 'tasks'), (snap) => {
            setTasks(snap.docs.map(d => decryptObject(d.data() as Task, uid, ['name', 'why', 'penalty'])));
        });

        unsubProofs = onSnapshot(collection(db, 'users', uid, 'proofs'), (snap) => {
            setProofs(snap.docs.map(d => decryptObject(d.data() as Proof, uid, ['remark'])));
        });

        unsubJournal = onSnapshot(collection(db, 'users', uid, 'journal'), (snap) => {
            const data = snap.docs.map(d => decryptObject(d.data() as JournalEntry, uid, ['subject', 'content']));
            setJournal(data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        });

        unsubTodos = onSnapshot(collection(db, 'users', uid, 'todos'), (snap) => {
            setTodos(snap.docs.map(d => decryptObject(d.data() as Todo, uid, ['text'])));
        });

        unsubExpenses = onSnapshot(collection(db, 'users', uid, 'expenses'), (snap) => {
            setExpenses(snap.docs.map(d => decryptObject(d.data() as Expense, uid, ['description'])));
        });
        
        unsubChallenges = onSnapshot(collection(db, 'users', uid, 'challenges'), (snap) => {
            setChallenges(snap.docs.map(d => decryptObject(d.data() as Challenge, uid, ['title', 'description'])));
        });

        unsubMoods = onSnapshot(collection(db, 'users', uid, 'dailyMoods'), (snap) => {
            setDailyMoods(snap.docs.map(d => d.data() as DailyMood));
        });

      } else {
        setUser(null); setTasks([]); setProofs([]); setJournal([]); setTodos([]); setExpenses([]); setChallenges([]); setDailyMoods([]);
      }
    });

    return () => {
        unsubscribeAuth();
        if (unsubUser) unsubUser(); if (unsubTasks) unsubTasks(); if (unsubProofs) unsubProofs(); if (unsubJournal) unsubJournal();
        if (unsubTodos) unsubTodos(); if (unsubExpenses) unsubExpenses(); if (unsubChallenges) unsubChallenges(); if (unsubMoods) unsubMoods();
    };
  }, [loadLocalBackup]);

  useEffect(() => {
      document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
      if (user?.id) { updateDoc(doc(db, 'users', user.id), { settings }).catch(() => {}); }
  }, [settings, user?.id]);

  const initAudio = () => {
      if (!audioCtxRef.current) { audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)(); }
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();
      return audioCtxRef.current;
  };

  const playSound = useCallback((type: 'click' | 'success' | 'error' | 'sparkle') => {
    if (!settings.soundEnabled) return;
    try {
      const ctx = initAudio();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      const now = ctx.currentTime;
      if (type === 'click') {
          osc.type = 'sine'; osc.frequency.setValueAtTime(800, now); osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
          gainNode.gain.setValueAtTime(0.3, now); gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
          osc.start(now); osc.stop(now + 0.1);
      } else if (type === 'success') {
          [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
              const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination);
              o.type = 'sine'; o.frequency.value = freq; const start = now + (i * 0.05);
              g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(0.2, start + 0.05); g.gain.exponentialRampToValueAtTime(0.01, start + 0.3);
              o.start(start); o.stop(start + 0.3);
          });
      } else if (type === 'error') {
          osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, now); osc.frequency.linearRampToValueAtTime(100, now + 0.2);
          gainNode.gain.setValueAtTime(0.3, now); gainNode.gain.linearRampToValueAtTime(0.01, now + 0.2);
          osc.start(now); osc.stop(now + 0.2);
      } else if (type === 'sparkle') {
          for(let i=0; i<5; i++) {
              const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination);
              o.type = 'sine'; o.frequency.value = 1000 + Math.random() * 1000; const start = now + (Math.random() * 0.2);
              g.gain.setValueAtTime(0.1, start); g.gain.exponentialRampToValueAtTime(0.01, start + 0.1);
              o.start(start); o.stop(start + 0.1);
          }
      }
    } catch (e) {}
  }, [settings.soundEnabled]);

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => { setToasts(prev => prev.filter(t => t.id !== id)); }, 3000);
  };

  const login = async (email: string, password: string) => {
    try { await signInWithEmailAndPassword(auth, email, password); playSound('success'); showToast('Welcome back!', 'success'); return true; }
    catch (e) { return false; }
  };

  const signup = async (email: string, password: string, name: string) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name, photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}` });
        await setDoc(doc(db, 'users', userCredential.user.uid), { profile: { bio: encryptText('New Member', userCredential.user.uid) }, settings: { soundEnabled: true, darkMode: true } });
        return true;
    } catch (error: any) { showToast(error.message || 'Signup failed.', 'error'); return false; }
  };

  const logout = () => { signOut(auth); playSound('click'); showToast('Logged out', 'info'); };
  const resetPassword = async (email: string) => { try { await sendPasswordResetEmail(auth, email); return true; } catch (e) { return false; } };

  const updateUser = async (updates: Partial<User>, newPassword?: string) => {
    if (auth.currentUser && user) {
        try {
            if (updates.name || updates.avatar) await updateProfile(auth.currentUser, { displayName: updates.name, photoURL: updates.avatar });
            if (newPassword) await updatePassword(auth.currentUser, newPassword);
            const profileUpdates = encryptObject(updates, user.id, ['bio', 'secretKey']);
            await updateDoc(doc(db, 'users', user.id), { profile: profileUpdates });
            playSound('success'); showToast('Profile updated', 'success');
        } catch (e: any) { showToast('Update failed', 'error'); }
    }
  };

  const deleteAccountData = async () => {
    if (!user) return;
    try {
        for (const col of ['tasks', 'proofs', 'journal', 'todos', 'expenses', 'challenges', 'dailyMoods']) {
            const snap = await getDocs(collection(db, 'users', user.id, col));
            await Promise.all(snap.docs.map(d => deleteDoc(d.ref)));
        }
        await deleteDoc(doc(db, 'users', user.id));
        localStorage.removeItem(`${DATA_PREFIX}${user.id}`);
        await signOut(auth);
    } catch (e) {}
  };

  const toggleSound = () => {
    setSettings(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const toggleDarkMode = () => {
    setSettings(prev => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const addTask = async (t: Task) => { if(user) await setDoc(doc(db, 'users', user.id, 'tasks', t.id), encryptObject(t, user.id, ['name', 'why', 'penalty'])); };
  
  const updateTask = async (t: Task) => { 
    if(user) await updateDoc(doc(db, 'users', user.id, 'tasks', t.id), encryptObject(t, user.id, ['name', 'why', 'penalty'])); 
  };
  
  const deleteTask = async (id: string) => { 
    if(user) await deleteDoc(doc(db, 'users', user.id, 'tasks', id)); 
  };

  const markTask = async (taskId: string, proof: Proof) => {
    if (!user) return;
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        const today = getRealTime().toISOString().split('T')[0];
        const lastDate = task.completedDates[task.completedDates.length - 1];
        let streaks = (lastDate && (new Date(today).getTime() - new Date(lastDate).getTime()) / 86400000 <= 1) ? task.streaks + 1 : 1;
        await updateDoc(doc(db, 'users', user.id, 'tasks', taskId), { completedDates: [...task.completedDates, proof.date], streaks, maxStreaks: Math.max(task.maxStreaks, streaks) });
        await setDoc(doc(db, 'users', user.id, 'proofs', proof.id), encryptObject(proof, user.id, ['remark']));
        playSound('sparkle');
    }
  };

  const addJournal = async (e: JournalEntry) => { if(user) await setDoc(doc(db, 'users', user.id, 'journal', e.id), encryptObject(e, user.id, ['subject', 'content'])); };
  const updateJournal = async (e: JournalEntry) => { if(user) await updateDoc(doc(db, 'users', user.id, 'journal', e.id), encryptObject(e, user.id, ['subject', 'content'])); };
  const deleteJournal = async (id: string) => { if(user) await deleteDoc(doc(db, 'users', user.id, 'journal', id)); };
  const addTodo = async (t: Todo) => { if(user) await setDoc(doc(db, 'users', user.id, 'todos', t.id), encryptObject(t, user.id, ['text'])); };
  const toggleTodo = async (id: string) => {
    if (!user) return;
    const todo = todos.find(t => t.id === id);
    if(todo) await updateDoc(doc(db, 'users', user.id, 'todos', id), { completed: !todo.completed });
  };
  const deleteTodo = async (id: string) => { if(user) await deleteDoc(doc(db, 'users', user.id, 'todos', id)); };
  
  const addExpense = async (e: Expense) => { if(user) await setDoc(doc(db, 'users', user.id, 'expenses', e.id), encryptObject(e, user.id, ['description'])); };
  const updateExpense = async (e: Expense) => { if(user) await updateDoc(doc(db, 'users', user.id, 'expenses', e.id), encryptObject(e, user.id, ['description'])); };
  const deleteExpense = async (id: string) => { if(user) await deleteDoc(doc(db, 'users', user.id, 'expenses', id)); };
  
  const addChallenge = async (c: Challenge) => { if(user) await setDoc(doc(db, 'users', user.id, 'challenges', c.id), encryptObject(c, user.id, ['title', 'description'])); };
  const updateChallenge = async (c: Challenge) => { if(user) await updateDoc(doc(db, 'users', user.id, 'challenges', c.id), encryptObject(c, user.id, ['title', 'description'])); };
  const deleteChallenge = async (id: string) => { if(user) await deleteDoc(doc(db, 'users', user.id, 'challenges', id)); };

  const addDailyMood = async (moodKey: string) => {
      if (!user) return;
      const today = getRealTime().toISOString().split('T')[0];
      const moodId = `${today}_${user.id}`;
      await setDoc(doc(db, 'users', user.id, 'dailyMoods', moodId), { id: moodId, userId: user.id, date: today, moodKey, timestamp: getRealTime().toISOString() });
      playSound('success'); showToast('Mood check-in complete!', 'success');
  };

  return (
    <AppContext.Provider value={{
      user, tasks, proofs, journal, todos, expenses, challenges, dailyMoods, settings, toasts, registeredUsers: [],
      login, logout, signup, resetPassword, addTask, updateTask, deleteTask, markTask, addJournal, updateJournal, deleteJournal,
      addTodo, toggleTodo, deleteTodo, addExpense, updateExpense, deleteExpense, addChallenge, updateChallenge, deleteChallenge, addDailyMood, updateUser, deleteAccountData,
      toggleSound, toggleDarkMode, playSound, resetData: () => {}, importData: (s) => true, exportData: () => '', showToast
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};