import React, { useState } from 'react';
import { 
  Briefcase, 
  Users, 
  Calendar, 
  DollarSign, 
  FileText, 
  Settings, 
  TrendingUp, 
  ShieldCheck, 
  QrCode, 
  CheckCircle2, 
  Lock,
  Percent,
  Play
} from 'lucide-react';
import { useCurrency } from '../components/CurrencyContext';

interface LandingPageProps {
  onGetStarted: (mode: 'login' | 'register') => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  const { formatCurrency } = useCurrency();
  // Salary estimator state variables
  const [basic, setBasic] = useState<number>(50000);
  const [bonus, setBonus] = useState<number>(3000);
  const [allowance, setAllowance] = useState<number>(2500);

  // Live estimator calculation
  const hra = Math.round(basic * 0.4);
  const da = Math.round(basic * 0.1);
  const pf = Math.round(basic * 0.12);
  const esi = Math.round(basic * 0.0075);
  const profTax = 200;
  
  const grossEarnings = basic + hra + da + allowance + bonus;
  const deductions = pf + esi + profTax;
  const netTakeHome = grossEarnings - deductions;

  return (
    <div id="landing-container" className="min-h-screen bg-slate-50 text-slate-800 selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-600/20">
              SF
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900">SalaryFlow</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              id="landing-header-login"
              onClick={() => onGetStarted('login')}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 px-3.5 py-2 transition-colors"
            >
              Sign In
            </button>
            <button 
              id="landing-header-register"
              onClick={() => onGetStarted('register')}
              className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-4.5 py-2 rounded-xl shadow-md shadow-indigo-600/10 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-28 px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold border border-indigo-100">
            <ShieldCheck size={13} />
            <span>ISO 27001 Certified Secure Salary Platform</span>
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
            Next-Gen <span className="text-indigo-600">Payroll Engine</span> for Modern Workforces
          </h1>
          <p className="text-slate-500 text-base md:text-lg max-w-xl leading-relaxed">
            Automate onboarding, log daily attendance, manage employee leaves, configure smart tax rules, and generate cryptographic-secure PDF payslips on one cohesive dashboard.
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <button
              id="hero-cta-register"
              onClick={() => onGetStarted('register')}
              className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-2xl shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Register Your Company
            </button>
            <button
              id="hero-cta-login"
              onClick={() => onGetStarted('login')}
              className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-2xl border border-slate-200 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Employee Portal Access
            </button>
          </div>
          <div className="flex items-center gap-6 pt-6 border-t border-slate-100">
            <div>
              <p className="text-2xl font-bold font-display text-slate-900">100%</p>
              <p className="text-xs text-slate-400 mt-0.5">Automated Tax Calculus</p>
            </div>
            <div className="h-8 w-[1px] bg-slate-200"></div>
            <div>
              <p className="text-2xl font-bold font-display text-slate-900">0.2s</p>
              <p className="text-xs text-slate-400 mt-0.5">Payslip PDF Generation</p>
            </div>
            <div className="h-8 w-[1px] bg-slate-200"></div>
            <div>
              <p className="text-2xl font-bold font-display text-slate-900">No-Code</p>
              <p className="text-xs text-slate-400 mt-0.5">CSV Attendance Imports</p>
            </div>
          </div>
        </div>

        {/* Live Salary Estimator Tool */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-2xl relative">
          <div className="absolute -top-3.5 -right-3 px-3.5 py-1 bg-amber-500 text-white text-[10px] font-bold tracking-wider uppercase rounded-lg shadow-md animate-bounce">
            Live Sandbox
          </div>
          <h3 className="font-display font-bold text-lg text-slate-900 mb-1">Payroll Calculator Engine</h3>
          <p className="text-xs text-slate-400 mb-6">Drag sliders to test instant net salary compliance formulas</p>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">Basic Monthly Component</span>
                <span className="text-slate-900">{formatCurrency(basic)}</span>
              </div>
              <input 
                id="estimator-basic-slider"
                type="range" 
                min={20000} 
                max={150000} 
                step={5000}
                value={basic}
                onChange={(e) => setBasic(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-100 rounded-lg appearance-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">Monthly Bonus</span>
                  <span className="text-slate-900 font-mono">{formatCurrency(bonus)}</span>
                </div>
                <input 
                  id="estimator-bonus-slider"
                  type="range" 
                  min={0} 
                  max={20000} 
                  step={500}
                  value={bonus}
                  onChange={(e) => setBonus(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-100 rounded-lg appearance-none"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">TA/Allowances</span>
                  <span className="text-slate-900 font-mono">{formatCurrency(allowance)}</span>
                </div>
                <input 
                  id="estimator-allowance-slider"
                  type="range" 
                  min={0} 
                  max={10000} 
                  step={500}
                  value={allowance}
                  onChange={(e) => setAllowance(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-100 rounded-lg appearance-none"
                />
              </div>
            </div>

            <div className="border-t border-dashed border-slate-100 pt-4 mt-6 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>HRA (House Rent Allowance 40%):</span>
                <span className="font-semibold text-slate-800">{formatCurrency(hra)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>DA (Dearness Allowance 10%):</span>
                <span className="font-semibold text-slate-800">{formatCurrency(da)}</span>
              </div>
              <div className="flex justify-between text-rose-500 font-medium">
                <span>PF Contribution Deduction (12%):</span>
                <span>-{formatCurrency(pf)}</span>
              </div>
              <div className="flex justify-between text-rose-500 font-medium">
                <span>ESI Health Scheme (0.75%):</span>
                <span>-{formatCurrency(esi)}</span>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-2xl p-4.5 mt-6 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-mono font-medium tracking-wider uppercase">NET TAKE-HOME SALARY</p>
                <p className="text-2xl font-bold font-display text-indigo-400 mt-0.5">{formatCurrency(netTakeHome)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-mono font-medium tracking-wider uppercase">GROSS EARNINGS</p>
                <p className="text-xs text-slate-200 mt-1">{formatCurrency(grossEarnings)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Modules Bento Grid */}
      <section className="bg-white py-24 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
            <h2 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              End-to-End Salary Administration
            </h2>
            <p className="text-slate-500 text-sm md:text-base leading-relaxed">
              Ditch fragile spreadsheets. Every single module is dynamically synced to prevent human calculation slip-ups.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-semibold"><Users size={20} /></div>
              <h3 className="text-base font-bold text-slate-900">Employee Profiles</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Log department hierarchies, bank transaction account codes, designation grades, and unique salary definitions easily.</p>
            </div>

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-semibold"><Calendar size={20} /></div>
              <h3 className="text-base font-bold text-slate-900">Attendance Manager</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Input daily check-ins, configure statutory national holidays, or drag-and-drop CSV biometric logs instantly.</p>
            </div>

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-semibold"><DollarSign size={20} /></div>
              <h3 className="text-base font-bold text-slate-900">Formula Payroll Engine</h3>
              <p className="text-xs text-slate-500 leading-relaxed">One-click bulk processing. Live previews of basic HRA, DA, PF, Professional taxes, and active Loss of Pay (LOP) calculations.</p>
            </div>

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-semibold"><FileText size={20} /></div>
              <h3 className="text-base font-bold text-slate-900">PDF Crypto-Payslips</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Render audit-ready layouts complete with dynamic authentication QR Codes, secure key hashes, and digital signature logs.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Footer CTA */}
      <section className="py-20 bg-slate-900 text-slate-100 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h2 className="font-display text-2xl md:text-4xl font-bold tracking-tight text-white">
            Ready to upgrade your enterprise salary processes?
          </h2>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            Configure your enterprise settings, register company portals, and issue verified tax slips in less than 5 minutes.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <button
              id="footer-cta-register"
              onClick={() => onGetStarted('register')}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg transition-all"
            >
              Start Free Company Registry
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
