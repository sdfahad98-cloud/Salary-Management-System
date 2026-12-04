import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu, 
  Bell, 
  ChevronDown, 
  Search, 
  Clock, 
  Shield, 
  Database,
  CheckCircle,
  HelpCircle,
  Sparkles,
  Command,
  X,
  Send,
  CornerDownLeft,
  ArrowRight,
  TrendingUp,
  FileText,
  Calendar,
  Settings as SettingsIcon,
  Plus
} from 'lucide-react';
import { User } from '../types';
import { useCurrency, CurrencyType } from './CurrencyContext';

interface HeaderProps {
  user: User;
  onMenuToggle: () => void;
  onLogout: () => void;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export default function Header({ user, onMenuToggle, onLogout, activeTab = 'dashboard', setActiveTab }: HeaderProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [time, setTime] = useState(new Date());
  
  // Cmd+K search state
  const [isOpenCmdK, setIsOpenCmdK] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiAnswer, setAiAnswer] = useState('');
  const [matchedEmployees, setMatchedEmployees] = useState<any[]>([]);
  const [quickActions, setQuickActions] = useState<any[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const { currency, setCurrency, formatCurrency } = useCurrency();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Time clock update
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Cmd+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpenCmdK(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Focus input when search modal opens
  useEffect(() => {
    if (isOpenCmdK) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
      // Reset search on open
      setSearchQuery('');
      setAiAnswer('');
      setMatchedEmployees([]);
      setQuickActions([]);
      setHasSearched(false);
    }
  }, [isOpenCmdK]);

  const [notifications, setNotifications] = useState([
    { id: 1, text: "Leave application submitted by Sophia Martinez", time: "10m ago", read: false, type: "leave" },
    { id: 2, text: "May 2026 Payroll confirmed and disbursed", time: "2h ago", read: true, type: "payroll" },
    { id: 3, text: "Security alert: Backup successfully created on disk", time: "1d ago", read: true, type: "system" }
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  // Trigger search via API
  const handleSearchSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, activeTab })
      });
      if (response.ok) {
        const data = await response.json();
        setAiAnswer(data.answer);
        setMatchedEmployees(data.employees || []);
        setQuickActions(data.actions || []);
        setHasSearched(true);
      }
    } catch (error) {
      console.error('Error asking AI:', error);
      setAiAnswer('An error occurred while communicating with the SalaryFlow Enterprise AI system.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleActionClick = (tabId: string) => {
    if (setActiveTab) {
      setActiveTab(tabId);
    }
    setIsOpenCmdK(false);
  };

  const currencies: { code: CurrencyType; name: string; symbol: string; region: string }[] = [
    { code: 'INR', name: 'Indian Rupee', symbol: '₹', region: 'India' },
  ];

  const activeCurrencyInfo = currencies.find(c => c.code === currency) || currencies[0];

  return (
    <>
      <header 
        id="app-header"
        className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-brand-border bg-brand-bg/80 px-6 backdrop-blur-md"
      >
        {/* Mobile Menu & Quick Search */}
        <div className="flex items-center gap-4">
          <button
            id="mobile-sidebar-toggle"
            onClick={onMenuToggle}
            className="rounded-xl p-2 text-slate-400 hover:bg-brand-card hover:text-slate-100 lg:hidden"
          >
            <Menu size={20} />
          </button>
          
          {/* Omnipresent Cmd+K Search trigger input */}
          <button
            id="header-cmdk-trigger"
            onClick={() => setIsOpenCmdK(true)}
            className="hidden md:flex items-center gap-2.5 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-indigo-500/30 px-3.5 py-1.5 text-xs text-slate-400 font-medium transition-all duration-150 text-left w-64 lg:w-80 group cursor-pointer"
          >
            <Search size={14} className="text-slate-400 group-hover:text-indigo-400 transition-colors" />
            <span className="flex-1 text-slate-400 group-hover:text-slate-300">Search roster, run payroll or ask AI...</span>
            <kbd className="hidden lg:inline-flex items-center gap-0.5 rounded border border-brand-border bg-brand-bg/50 px-1.5 py-0.5 text-[9px] font-mono text-slate-500 font-medium group-hover:text-slate-300 group-hover:border-slate-700">
              <span className="text-[10px]">⌘</span>K
            </kbd>
          </button>

          {/* Quick clock search visualization */}
          <div className="hidden lg:flex items-center gap-2 rounded-xl bg-brand-card border border-brand-border px-3.5 py-1.5 text-xs text-slate-400 font-medium">
            <Clock size={14} className="text-indigo-400" />
            <span className="font-mono text-indigo-300 font-semibold tracking-wide">
              {time.toLocaleTimeString()}
            </span>
            <span className="text-slate-700">|</span>
            <span className="text-slate-400">
              {time.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>

        {/* Profile & Notifications Actions */}
        <div className="flex items-center gap-3">
          
          {/* GLOBAL CURRENCY SELECTOR */}
          <div className="relative">
            <button
              id="global-currency-dropdown-btn"
              onClick={() => {
                setShowCurrencyMenu(!showCurrencyMenu);
                setShowNotifications(false);
                setShowProfileMenu(false);
              }}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-slate-700 text-xs font-semibold text-slate-200 transition-all duration-150 cursor-pointer"
            >
              <span className="font-mono text-indigo-400 text-sm">{activeCurrencyInfo.symbol}</span>
              <span className="font-mono">{activeCurrencyInfo.code}</span>
              <ChevronDown size={12} className="text-slate-500" />
            </button>

            {showCurrencyMenu && (
              <div 
                id="global-currency-dropdown"
                className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-brand-border bg-brand-card p-2 shadow-2xl ring-1 ring-black/20 animate-in fade-in slide-in-from-top-3 duration-200 z-50 text-slate-100"
              >
                <div className="px-3 py-2 border-b border-brand-border mb-1.5">
                  <p className="text-[10px] text-slate-400 font-mono font-semibold tracking-wider uppercase">Select base Currency</p>
                </div>
                <div className="space-y-0.5">
                  {currencies.map((cur) => (
                    <button
                      key={cur.code}
                      onClick={() => {
                        setCurrency(cur.code);
                        setShowCurrencyMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors cursor-pointer ${
                        currency === cur.code 
                          ? 'bg-indigo-600/10 text-indigo-300 font-semibold border border-indigo-500/30' 
                          : 'hover:bg-brand-card-hover text-slate-300 hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-semibold text-sm text-indigo-400 w-4 text-center">{cur.symbol}</span>
                        <div className="text-left">
                          <p className="font-semibold leading-tight">{cur.code}</p>
                          <p className="text-[10px] text-slate-500 font-medium leading-none mt-0.5">{cur.name}</p>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium font-mono bg-brand-bg px-1.5 py-0.5 rounded border border-brand-border">{cur.region}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* System Health / DB Online Indicator */}
          <div className="hidden md:flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400 tracking-wide font-mono">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>SYSTEM ONLINE</span>
          </div>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              id="notifications-bell-btn"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowProfileMenu(false);
                setShowCurrencyMenu(false);
              }}
              className="relative rounded-xl p-2 text-slate-400 hover:bg-brand-card hover:text-slate-100 transition-all duration-150 cursor-pointer"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white ring-2 ring-brand-bg animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div 
                id="notifications-dropdown"
                className="absolute right-0 mt-3.5 w-80 rounded-2xl border border-brand-border bg-brand-card p-4 shadow-2xl ring-1 ring-black/20 animate-in fade-in slide-in-from-top-3 duration-200 z-50 text-slate-100"
              >
                <div className="flex items-center justify-between border-b border-brand-border pb-3 mb-3">
                  <h3 className="text-sm font-semibold text-slate-200">Notifications</h3>
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllRead} 
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  {notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className={`flex gap-3 rounded-xl p-2.5 transition-colors border border-brand-border/40 ${notif.read ? 'bg-brand-bg/50' : 'bg-indigo-600/5 border-indigo-500/10'}`}
                    >
                      <div className="mt-0.5">
                        {notif.type === 'leave' ? (
                          <div className="rounded-full bg-amber-500/10 p-1.5 text-amber-400"><HelpCircle size={14} /></div>
                        ) : notif.type === 'payroll' ? (
                          <div className="rounded-full bg-emerald-500/10 p-1.5 text-emerald-400"><CheckCircle size={14} /></div>
                        ) : (
                          <div className="rounded-full bg-indigo-500/10 p-1.5 text-indigo-400"><Shield size={14} /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-300 leading-normal font-medium">{notif.text}</p>
                        <span className="text-[10px] text-slate-500 mt-1 block font-mono">{notif.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Account Dropdown */}
          <div className="relative">
            <button
              id="profile-dropdown-btn"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotifications(false);
                setShowCurrencyMenu(false);
              }}
              className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-brand-card border border-transparent hover:border-brand-border transition-all duration-150 cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/20 font-bold text-indigo-400 border border-indigo-500/30">
                {user.name.substring(0, 2).toUpperCase()}
              </div>
              <span className="hidden text-sm font-semibold text-slate-200 md:inline-block">
                {user.name}
              </span>
              <ChevronDown size={14} className="text-slate-500" />
            </button>

            {showProfileMenu && (
              <div 
                id="profile-dropdown"
                className="absolute right-0 mt-3.5 w-56 rounded-2xl border border-brand-border bg-brand-card p-2.5 shadow-2xl ring-1 ring-black/20 animate-in fade-in slide-in-from-top-3 duration-200 z-50 text-slate-100"
              >
                <div className="border-b border-brand-border px-3 py-2">
                  <p className="text-[9px] text-slate-400 font-mono font-semibold tracking-wider uppercase">LOGGED IN AS</p>
                  <p className="text-xs font-semibold text-slate-200 truncate mt-0.5">{user.email}</p>
                </div>
                <div className="py-1.5">
                  <div className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300">
                    <Shield size={14} className="text-indigo-400" />
                    <span>Role: {user.role}</span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300">
                    <Database size={14} className="text-slate-500" />
                    <span>Sandbox Database Live</span>
                  </div>
                </div>
                <div className="border-t border-brand-border pt-2 mt-1">
                  <button
                    id="profile-menu-logout-btn"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-all duration-150 cursor-pointer"
                  >
                    Sign Out of Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* FULL-FEATURED CMD+K AI-POWERED COMMAND BAR MODAL */}
      {isOpenCmdK && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-brand-bg/75 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-2xl rounded-2xl border border-brand-border bg-[#111726] shadow-2xl overflow-hidden shadow-indigo-950/20 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Bar */}
            <form onSubmit={handleSearchSubmit} className="flex items-center h-14 px-4 border-b border-brand-border gap-3">
              <Search size={18} className="text-indigo-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Ask AI, search staff roster, find payroll formulas, or locate features..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-none text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-0"
              />
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500 bg-brand-bg border border-brand-border px-2 py-1 rounded">
                <span className="text-xs">↵</span> ENTER
              </div>
              <button 
                type="button" 
                onClick={() => setIsOpenCmdK(false)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-brand-card"
              >
                <X size={16} />
              </button>
            </form>

            {/* Scrollable Results Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* If no search has been run yet, show beautiful starter suggestions */}
              {!hasSearched && !isSearching && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-[10px] font-mono text-indigo-400 font-semibold uppercase tracking-wider mb-2.5">Suggested Questions</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        "How many total staff do we manage?",
                        "How much has been disbursed on payroll?",
                        "Show failed compliance payroll runs",
                        "Show pending leave applications",
                      ].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setSearchQuery(q);
                            setTimeout(() => {
                              // Perform search directly
                              setIsSearching(true);
                              fetch('/api/ai/ask', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ query: q, activeTab })
                              })
                                .then(res => res.json())
                                .then(data => {
                                  setAiAnswer(data.answer);
                                  setMatchedEmployees(data.employees || []);
                                  setQuickActions(data.actions || []);
                                  setHasSearched(true);
                                  setIsSearching(false);
                                })
                                .catch(() => setIsSearching(false));
                            }, 50);
                          }}
                          className="flex items-center justify-between text-left rounded-xl px-3.5 py-2.5 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs text-slate-300 hover:text-slate-100 transition-all hover:translate-x-0.5 cursor-pointer"
                        >
                          <span>{q}</span>
                          <ArrowRight size={12} className="text-slate-500" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[10px] font-mono text-slate-400 font-semibold uppercase tracking-wider mb-2">Navigate To Module</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
                        { id: 'employees', label: 'Employees', icon: Menu },
                        { id: 'payroll', label: 'Payroll Engine', icon: Plus },
                        { id: 'settings', label: 'Settings', icon: SettingsIcon },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleActionClick(item.id)}
                          className="flex flex-col items-center justify-center p-3 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-slate-300 hover:text-slate-100 hover:border-indigo-500/30 text-center gap-1.5 transition-all cursor-pointer"
                        >
                          <item.icon size={16} className="text-slate-400" />
                          <span className="text-[10px] font-medium">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Loader during API fetches */}
              {isSearching && (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                  <div className="h-6 w-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                  <p className="text-xs text-slate-400 font-mono">Consulting Enterprise Knowledge Core...</p>
                </div>
              )}

              {/* Render Search Results */}
              {hasSearched && !isSearching && (
                <div className="space-y-4">
                  {/* AI Copilot Answer Box */}
                  <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 text-indigo-400/20">
                      <Sparkles size={40} />
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 mb-2">
                      <Sparkles size={14} className="animate-pulse" />
                      <span>Enterprise Intelligence Assistant</span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed font-sans">{aiAnswer}</p>
                  </div>

                  {/* Matching Actions */}
                  {quickActions.length > 0 && (
                    <div>
                      <h4 className="text-[10px] font-mono text-slate-400 font-semibold uppercase tracking-wider mb-2">Module Navigation Matching</h4>
                      <div className="space-y-1.5">
                        {quickActions.map((act) => (
                          <button
                            key={act.tab}
                            onClick={() => handleActionClick(act.tab)}
                            className="flex items-center w-full justify-between p-3 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-left transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                                {act.tab === 'payroll' ? <Plus size={14} /> : act.tab === 'employees' ? <Menu size={14} /> : <FileText size={14} />}
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-slate-200 group-hover:text-indigo-400 transition-colors">{act.label}</p>
                                <p className="text-[10px] text-slate-500 mt-0.5">{act.description}</p>
                              </div>
                            </div>
                            <ArrowRight size={14} className="text-slate-500 group-hover:text-indigo-400 transition-colors" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Employees */}
                  {matchedEmployees.length > 0 ? (
                    <div>
                      <h4 className="text-[10px] font-mono text-slate-400 font-semibold uppercase tracking-wider mb-2">Roster Match ({matchedEmployees.length})</h4>
                      <div className="space-y-1.5">
                        {matchedEmployees.map((emp) => (
                          <div 
                            key={emp.id}
                            className="flex items-center justify-between p-3 rounded-xl bg-brand-card border border-brand-border text-left"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold uppercase text-indigo-400">
                                {emp.name.substring(0, 2)}
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-slate-200">{emp.name}</p>
                                <p className="text-[10px] text-slate-500 mt-0.5">{emp.role} • {emp.dept}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-mono text-indigo-400 font-semibold">{formatCurrency(emp.salary)}</p>
                              <span className={`inline-block text-[9px] font-mono font-medium rounded-full px-2 py-0.5 mt-1 border ${
                                emp.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                              }`}>{emp.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : hasSearched && (
                    <div className="text-center py-4">
                      <p className="text-xs text-slate-500 font-mono">No direct personnel matching this specific text sequence.</p>
                    </div>
                  )}

                </div>
              )}
            </div>

            {/* Command Bar Footer Help */}
            <div className="h-10 bg-brand-bg px-4 border-t border-brand-border flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <div className="flex items-center gap-4">
                <span>↑↓ to navigate</span>
                <span>↵ to select</span>
                <span>esc to close</span>
              </div>
              <div className="flex items-center gap-1">
                <Sparkles size={11} className="text-indigo-400" />
                <span>Enterprise AI Core v1.2</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
