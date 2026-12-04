import React, { useState } from 'react';
import { 
  Building, 
  Lock, 
  Mail, 
  User as UserIcon, 
  Phone, 
  MapPin, 
  AlertCircle, 
  CheckCircle, 
  Key, 
  ShieldAlert,
  ArrowLeft
} from 'lucide-react';
import { User, UserRole } from '../types';

interface AuthProps {
  initialMode: 'login' | 'register';
  onAuthSuccess: (user: User) => void;
  onBackToLanding: () => void;
}

export default function Auth({ initialMode, onAuthSuccess, onBackToLanding }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset' | 'verify'>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration States
  const [companyName, setCompanyName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [adminName, setAdminName] = useState('');

  // Password reset state
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Handle Demo Fast Logins
  const handleDemoLogin = (demoRole: string) => {
    setError(null);
    setInfo(null);
    let targetEmail = '';
    let targetPass = '';

    if (demoRole === 'super') {
      targetEmail = 'admin@salary.com';
      targetPass = 'admin123';
    } else if (demoRole === 'hr') {
      targetEmail = 'hr@salary.com';
      targetPass = 'hr123';
    } else if (demoRole === 'payroll') {
      targetEmail = 'payroll@salary.com';
      targetPass = 'payroll123';
    } else if (demoRole === 'employee') {
      targetEmail = 'employee@salary.com';
      targetPass = 'emp123';
    } else if (demoRole === 'faculty') {
      targetEmail = 'faculty@salary.com';
      targetPass = 'faculty123';
    } else if (demoRole === 'accountant') {
      targetEmail = 'accountant@salary.com';
      targetPass = 'acc123';
    } else if (demoRole === 'auditor') {
      targetEmail = 'auditor@salary.com';
      targetPass = 'audit123';
    } else if (demoRole === 'viewer') {
      targetEmail = 'viewer@salary.com';
      targetPass = 'view123';
    }

    setEmail(targetEmail);
    setPassword(targetPass);

    // Auto trigger submission
    submitLogin(targetEmail, targetPass);
  };

  const submitLogin = async (loginEmail = email, loginPass = password) => {
    setError(null);
    setInfo(null);
    if (!loginEmail || !loginPass) {
      setError("Please input both login email and password.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      // Check if user is verified. For newly registered user we mock verification screen.
      if (!data.user.isVerified) {
        setInfo("Email verification required. We have redirected you to the verification screen.");
        setMode('verify');
        // Cache temporarily for verification trigger
        sessionStorage.setItem("unverified_userId", data.user.id);
        sessionStorage.setItem("unverified_user_payload", JSON.stringify(data.user));
      } else {
        onAuthSuccess(data.user);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!companyName || !companyEmail || !adminName || !email || !password) {
      setError("Please fill out all mandatory fields denoted by *.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          registrationNumber: regNumber,
          email: companyEmail,
          phone: companyPhone,
          address: companyAddress,
          adminName,
          adminEmail: email,
          adminPassword: password
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      setInfo("Company registered successfully! Please verify your Super Admin email now.");
      // Redirect to Email Verification page
      sessionStorage.setItem("unverified_userId", data.user.id);
      sessionStorage.setItem("unverified_user_payload", JSON.stringify(data.user));
      setMode('verify');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!resetEmail) {
      setError("Please enter your registered email.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setInfo(data.message);
      setMode('reset');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!newPassword) {
      setError("Please provide a new secure password.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, newPassword })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setInfo(data.message);
      setMode('login');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    setError(null);
    const userId = sessionStorage.getItem("unverified_userId");
    if (!userId) {
      setError("No pending verification session found.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setInfo("Email verified successfully! You may now proceed inside the portal.");
      onAuthSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-screen" className="min-h-screen bg-slate-50 flex items-center justify-center p-6 select-none font-sans">
      
      {/* Container Frame */}
      <div className="w-full max-w-5xl bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
        
        {/* Left Informative Column (Fast Logins & Product Value) */}
        <div className="lg:col-span-5 bg-slate-900 text-slate-100 p-8 flex flex-col justify-between border-r border-slate-800">
          <div>
            <button 
              id="auth-back-to-landing-btn"
              onClick={onBackToLanding} 
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors mb-8"
            >
              <ArrowLeft size={14} />
              <span>Back to Landing</span>
            </button>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="h-8 w-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">SF</div>
              <span className="font-display font-semibold text-base tracking-wide text-white">SalaryFlow Enterprise</span>
            </div>
            
            <h2 className="text-xl font-bold font-display text-white mb-2 leading-tight">Fast Sandbox Auth Logins</h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Click any role badge to instantly pre-fill credentials and auto-login to verify module compliance and capabilities.
            </p>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              <button 
                id="demo-login-super"
                type="button"
                onClick={() => handleDemoLogin('super')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-indigo-500/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-indigo-400 transition-colors">Sarah Jenkins</p>
                  <p className="text-[9px] text-slate-400 font-mono">admin@salary.com (admin123)</p>
                </div>
                <span className="text-[9px] font-bold bg-indigo-600/25 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full">Super Admin</span>
              </button>

              <button 
                id="demo-login-hr"
                type="button"
                onClick={() => handleDemoLogin('hr')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-emerald-500/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-emerald-400 transition-colors">Michael Chang</p>
                  <p className="text-[9px] text-slate-400 font-mono">hr@salary.com (hr123)</p>
                </div>
                <span className="text-[9px] font-bold bg-emerald-600/25 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">HR Admin</span>
              </button>

              <button 
                id="demo-login-payroll"
                type="button"
                onClick={() => handleDemoLogin('payroll')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-amber-500/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-amber-400 transition-colors">Elena Rostova (Mgr)</p>
                  <p className="text-[9px] text-slate-400 font-mono">payroll@salary.com (payroll123)</p>
                </div>
                <span className="text-[9px] font-bold bg-amber-600/25 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">Payroll Manager</span>
              </button>

              {/* Research Paper Role: Faculty Admin */}
              <button 
                id="demo-login-faculty"
                type="button"
                onClick={() => handleDemoLogin('faculty')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-indigo-400/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-indigo-400 transition-colors">Prof. Arthur Pendelton</p>
                  <p className="text-[9px] text-slate-400 font-mono">faculty@salary.com (faculty123)</p>
                </div>
                <span className="text-[9px] font-bold bg-indigo-500/25 text-indigo-300 border border-indigo-400/30 px-2 py-0.5 rounded-full">Faculty Admin</span>
              </button>

              {/* Research Paper Role: Accountant */}
              <button 
                id="demo-login-accountant"
                type="button"
                onClick={() => handleDemoLogin('accountant')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-sky-400/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-sky-400 transition-colors">Elena Rostova (Accountant)</p>
                  <p className="text-[9px] text-slate-400 font-mono">accountant@salary.com (acc123)</p>
                </div>
                <span className="text-[9px] font-bold bg-sky-500/25 text-sky-300 border border-sky-400/30 px-2 py-0.5 rounded-full">Accountant</span>
              </button>

              {/* Research Paper Role: Auditor */}
              <button 
                id="demo-login-auditor"
                type="button"
                onClick={() => handleDemoLogin('auditor')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-rose-400/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-rose-400 transition-colors">Marcus Vance</p>
                  <p className="text-[9px] text-slate-400 font-mono">auditor@salary.com (audit123)</p>
                </div>
                <span className="text-[9px] font-bold bg-rose-500/25 text-rose-300 border border-rose-400/30 px-2 py-0.5 rounded-full">Auditor</span>
              </button>

              {/* Research Paper Role: Authorized Viewer */}
              <button 
                id="demo-login-viewer"
                type="button"
                onClick={() => handleDemoLogin('viewer')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-slate-400/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-slate-300 transition-colors">Clara Oswald</p>
                  <p className="text-[9px] text-slate-400 font-mono">viewer@salary.com (view123)</p>
                </div>
                <span className="text-[9px] font-bold bg-slate-500/25 text-slate-300 border border-slate-400/30 px-2 py-0.5 rounded-full">Auth Viewer</span>
              </button>

              <button 
                id="demo-login-employee"
                type="button"
                onClick={() => handleDemoLogin('employee')}
                className="w-full flex items-center justify-between text-left p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/30 hover:border-purple-500/40 transition-all group"
              >
                <div>
                  <p className="text-[11px] font-bold text-white group-hover:text-purple-400 transition-colors">David Miller</p>
                  <p className="text-[9px] text-slate-400 font-mono">employee@salary.com (emp123)</p>
                </div>
                <span className="text-[9px] font-bold bg-purple-600/25 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full">Employee</span>
              </button>
            </div>
          </div>
          
          <div className="pt-6 border-t border-slate-800 text-[10px] text-slate-500 font-mono flex items-center gap-1.5 justify-center">
            <Lock size={12} />
            <span>256-BIT SSL ENCRYPTED GATEWAY</span>
          </div>
        </div>

        {/* Right Active Form Area */}
        <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-center">
          
          {/* Status Banners */}
          {error && (
            <div id="auth-error-banner" className="mb-6 flex gap-3 rounded-2xl bg-rose-50 border border-rose-100 p-4 text-xs font-semibold text-rose-800">
              <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div id="auth-info-banner" className="mb-6 flex gap-3 rounded-2xl bg-emerald-50 border border-emerald-100 p-4 text-xs font-semibold text-emerald-800">
              <CheckCircle size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {/* VIEW: LOGIN */}
          {mode === 'login' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Account Login</h1>
                <p className="text-slate-400 text-xs mt-1">Provide your credentials or tap a sandbox user badge to begin.</p>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); submitLogin(); }} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">User Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      id="login-email-input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. admin@salary.com"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Secure Password</label>
                    <button 
                      id="forgot-password-link"
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password-input"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-semibold text-white shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-[0.99] disabled:opacity-50 transition-all"
                >
                  {loading ? 'Authenticating...' : 'Sign In To System'}
                </button>
              </form>

              <div className="text-center pt-2">
                <span className="text-xs text-slate-400">Don't have an enterprise account? </span>
                <button 
                  id="switch-to-register-link"
                  onClick={() => { setMode('register'); setError(null); }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-500 underline underline-offset-4"
                >
                  Register Company
                </button>
              </div>
            </div>
          )}

          {/* VIEW: REGISTER */}
          {mode === 'register' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Register Company</h1>
                <p className="text-slate-400 text-xs mt-1">Establish a secure, private tenant for your staff payroll.</p>
              </div>

              <form onSubmit={handleRegister} className="space-y-4 max-h-[450px] overflow-y-auto pr-2">
                <h3 className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase border-b border-slate-50 pb-1">1. Corporate Registry</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Company Legal Name *</label>
                    <div className="relative">
                      <Building className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        id="register-company-name"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Acme Corporation"
                        className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Registration/EIN Code</label>
                    <input
                      id="register-company-reg"
                      type="text"
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value)}
                      placeholder="EIN-00123-987"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 px-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Company Contact Email *</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        id="register-company-email"
                        type="email"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        placeholder="contact@acme.com"
                        className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Phone</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        id="register-company-phone"
                        type="text"
                        value={companyPhone}
                        onChange={(e) => setCompanyPhone(e.target.value)}
                        placeholder="+1 (555) 123-4567"
                        className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <h3 className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase border-b border-slate-50 pb-1 mt-4">2. Super Admin Credentials</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      id="register-admin-name"
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Jane Archer"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Login Email *</label>
                    <input
                      id="register-admin-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane.admin@acme.com"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 px-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Secure Password *</label>
                    <input
                      id="register-admin-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 px-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <button
                  id="register-submit-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-semibold text-white shadow-lg transition-all"
                >
                  {loading ? 'Creating Company Profile...' : 'Complete Registry & Setup'}
                </button>
              </form>

              <div className="text-center pt-2">
                <span className="text-xs text-slate-400">Already have a corporate portal? </span>
                <button 
                  id="switch-to-login-link"
                  onClick={() => { setMode('login'); setError(null); }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-500 underline underline-offset-4"
                >
                  Sign In
                </button>
              </div>
            </div>
          )}

          {/* VIEW: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Forgot Password</h1>
                <p className="text-slate-400 text-xs mt-1">We will simulate sending a password verification token link.</p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Registered Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      id="forgot-email-input"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="e.g. admin@salary.com"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    id="forgot-back-btn"
                    type="button"
                    onClick={() => setMode('login')}
                    className="flex-1 rounded-xl border border-slate-250 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    id="forgot-submit-btn"
                    type="submit"
                    disabled={loading}
                    className="flex-[2] rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-semibold text-white shadow-lg transition-all"
                  >
                    {loading ? 'Processing...' : 'Send Link'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* VIEW: RESET PASSWORD */}
          {mode === 'reset' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Update Password</h1>
                <p className="text-slate-400 text-xs mt-1">Please configure your new secure account password.</p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">New Secure Password</label>
                  <div className="relative">
                    <Key className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      id="reset-password-input"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <button
                  id="reset-submit-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-semibold text-white shadow-lg transition-all"
                >
                  {loading ? 'Updating Password...' : 'Save and Login'}
                </button>
              </form>
            </div>
          )}

          {/* VIEW: EMAIL VERIFICATION */}
          {mode === 'verify' && (
            <div className="space-y-6 text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center border border-amber-100">
                <ShieldAlert size={24} />
              </div>

              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">Email Verification Required</h1>
                <p className="text-slate-500 text-xs max-w-sm mx-auto mt-2 leading-relaxed">
                  A verification code is dispatched to your registered mailbox. Since this is a test sandbox env, simply click the trigger button below to bypass.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 font-mono text-xs text-slate-500 max-w-sm mx-auto">
                PENDING REGISTER ID:<br />
                <span className="font-semibold text-slate-800">{sessionStorage.getItem("unverified_userId") || "None"}</span>
              </div>

              <button
                id="verify-submit-btn"
                onClick={handleVerifyEmail}
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-semibold text-white shadow-lg transition-all max-w-sm mx-auto"
              >
                {loading ? 'Verifying...' : 'Bypass & Verify Email Now'}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
