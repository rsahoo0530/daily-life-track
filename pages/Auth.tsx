import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff, Shield, Lock, Mail, User, ChevronRight, Fingerprint, Crown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type AuthMode = 'login' | 'signup' | 'forgot';

export const Auth: React.FC = () => {
  const { login, signup, resetPassword, playSound, showToast } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Math Captcha
  const [captcha, setCaptcha] = useState({ q: '', a: 0 });
  const [captchaInput, setCaptchaInput] = useState('');

  const generateCaptcha = () => {
    const n1 = Math.floor(Math.random() * 10);
    const n2 = Math.floor(Math.random() * 10);
    setCaptcha({ q: `${n1} + ${n2}`, a: n1 + n2 });
    setCaptchaInput('');
  };

  useEffect(() => {
    generateCaptcha();
  }, [mode]);

  const stars = useMemo(() => Array.from({ length: 50 }).map((_, i) => ({
    id: i,
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    size: `${Math.random() * 3 + 1}px`,
    delay: `${Math.random() * 5}s`,
  })), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(captchaInput) !== captcha.a) {
      showToast("Incorrect Captcha answer.", "error");
      generateCaptcha();
      return;
    }

    setLoading(true);
    playSound('click');
    try {
        if (mode === 'signup') {
            await signup(email, password, name);
        } else if (mode === 'login') {
            const success = await login(email, password);
            if (success) navigate('/');
        } else {
            await resetPassword(email);
            setMode('login');
        }
    } finally { 
      setLoading(false); 
      generateCaptcha();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-royal relative overflow-hidden selection:bg-gold/40">
      
      {/* Night Sky Background */}
      <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-slate-950 to-black opacity-90"></div>
          {stars.map(star => (
              <div 
                key={star.id} 
                className="star animate-star-blink" 
                style={{ top: star.top, left: star.left, width: star.size, height: star.size, animationDelay: star.delay }}
              ></div>
          ))}
          <div className="shooting-star animate-shooting-star" style={{ top: '5%', right: '5%', animationDelay: '0s' }}></div>
          <div className="shooting-star animate-shooting-star" style={{ top: '25%', right: '15%', animationDelay: '10s' }}></div>
          <div className="shooting-star animate-shooting-star" style={{ top: '10%', left: '80%', animationDelay: '20s' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-[420px] mx-4 animate-fade-in">
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-10 shadow-2xl ring-1 ring-white/10">
            
            <div className="text-center mb-10">
                <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-tr from-gold to-amber-600 rounded-2xl flex items-center justify-center shadow-lg shadow-gold/20">
                    <Crown size={32} className="text-indigo-950" />
                </div>
                <h1 className="text-4xl font-black text-white mb-2">LifeSync <span className="text-gold">Pro</span></h1>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Manage your daily life</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {mode === 'signup' && (
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500 group-focus-within:text-gold transition-colors">
                            <User size={18} />
                        </div>
                        <input 
                            type="text" required
                            className="w-full bg-white/5 border border-white/10 text-white text-sm rounded-2xl focus:ring-2 focus:ring-gold/50 block pl-11 p-4 transition-all outline-none placeholder:text-slate-600 font-medium"
                            placeholder="Full Name" value={name} onChange={e => setName(e.target.value)}
                        />
                    </div>
                )}

                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500 group-focus-within:text-gold transition-colors">
                        <Mail size={18} />
                    </div>
                    <input 
                        type="email" required
                        className="w-full bg-white/5 border border-white/10 text-white text-sm rounded-2xl focus:ring-2 focus:ring-gold/50 block pl-11 p-4 transition-all outline-none placeholder:text-slate-600 font-medium"
                        placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)}
                    />
                </div>

                {mode !== 'forgot' && (
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500 group-focus-within:text-gold transition-colors">
                            <Lock size={18} />
                        </div>
                        <input 
                            type={showPassword ? "text" : "password"} required
                            className="w-full bg-white/5 border border-white/10 text-white text-sm rounded-2xl focus:ring-2 focus:ring-gold/50 block pl-11 pr-12 p-4 transition-all outline-none placeholder:text-slate-600 font-medium"
                            placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
                        />
                        <button 
                            type="button" onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-gold transition-colors"
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                )}

                {/* Math Captcha */}
                <div className="flex items-center gap-4">
                    <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-bold min-w-[80px] text-center">
                        {captcha.q} =
                    </div>
                    <input 
                        type="number" required
                        className="flex-1 bg-white/5 border border-white/10 text-white text-sm rounded-xl focus:ring-2 focus:ring-gold/50 p-3 transition-all outline-none placeholder:text-slate-600 font-medium"
                        placeholder="Answer" value={captchaInput} onChange={e => setCaptchaInput(e.target.value)}
                    />
                </div>

                <button 
                    type="submit" disabled={loading}
                    className="w-full bg-gradient-to-r from-gold to-amber-600 hover:from-amber-400 hover:to-amber-700 text-indigo-950 font-black py-4 rounded-2xl transition-all shadow-xl shadow-gold/20 disabled:opacity-70 flex items-center justify-center gap-2 group active:scale-[0.98]"
                >
                    {loading ? (
                        <div className="w-6 h-6 border-3 border-indigo-950/30 border-t-indigo-950 rounded-full animate-spin" />
                    ) : (
                        <>
                            <span>{mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Reset Password'}</span>
                            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                        </>
                    )}
                </button>
            </form>

            <div className="mt-10 pt-6 border-t border-white/5 text-center space-y-4">
                {mode === 'login' ? (
                    <>
                        <button onClick={() => setMode('signup')} className="text-sm text-slate-400 hover:text-gold transition-colors font-semibold">
                            No account? <span className="text-gold font-black">Sign Up</span>
                        </button>
                        <br/>
                        <button onClick={() => setMode('forgot')} className="text-xs text-slate-500 hover:text-slate-300 transition-colors underline underline-offset-4">
                            Forgot password?
                        </button>
                    </>
                ) : (
                    <button onClick={() => setMode('login')} className="text-sm font-black text-gold hover:text-amber-400 transition-colors uppercase tracking-widest">
                        Back to Login
                    </button>
                )}
            </div>
        </div>
        
        <div className="text-center mt-10 text-[10px] text-slate-500 font-mono flex items-center justify-center gap-2 opacity-40 uppercase tracking-[0.3em]">
            <Fingerprint size={12} /> Secure Protocol Active
        </div>
      </div>
    </div>
  );
};