import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { User } from '../types';

interface LayoutProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({ user, activeTab, setActiveTab, onLogout, children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div id="layout-container" className="flex min-h-screen bg-brand-bg text-slate-100 font-sans antialiased selection:bg-indigo-500/20 selection:text-indigo-200">
      {/* Sidebar Navigation */}
      <Sidebar 
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        onLogout={onLogout}
      />

      {/* Main Panel Frame */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <Header 
          user={user}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          onLogout={onLogout}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
        
        {/* Dynamic Content Page Body */}
        <main id="main-content-area" className="flex-1 overflow-x-hidden p-6 md:p-8">
          <div className="mx-auto max-w-7xl animate-in fade-in duration-300">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
