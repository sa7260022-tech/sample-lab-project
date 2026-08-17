import React, { useState, useEffect } from 'react';
import {
  Microscope,
  User as UserIcon,
  Calendar,
  Clock,
  ChevronDown,
  Database,
  FileText,
  Settings,
  FlaskConical,
  ClipboardCheck,
  FolderKanban,
  LogOut
} from 'lucide-react';
import type { LabInfo } from '../types/lab';
import type { User } from '../types/auth';

interface HeaderProps {
  labInfo?: LabInfo;
  currentUser?: User | null;
  currentPage?: 1 | 2 | 3;
  onNavigatePage?: (page: 1 | 2 | 3) => void;
  onOpenHistory?: () => void;
  onOpenTestManager?: () => void;
  onOpenSettings?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  labInfo,
  currentUser,
  currentPage = 1,
  onNavigatePage,
  onOpenHistory,
  onOpenTestManager,
  onOpenSettings,
  onLogout,
}) => {
  const [currentDate, setCurrentDate] = useState('');
  const [currentDay, setCurrentDay] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentDate(
        now.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })
      );
      setCurrentDay(now.toLocaleDateString('en-US', { weekday: 'long' }));
      setCurrentTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const labName = labInfo?.labName || 'Medix Diagnostic Lab';
  const tagline = labInfo?.tagline || 'Accurate Results, Better Health';

  return (
    <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 sticky top-0 z-30 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Left Side: Laboratory Branding */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30 ring-2 ring-blue-400/20">
            <Microscope className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold tracking-tight text-white font-sans truncate max-w-[200px] sm:max-w-md">
                {labName}
              </h1>
              <span className="bg-blue-500/20 text-blue-300 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full border border-blue-400/30 hidden xl:inline-block">
                Offline Edition
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium truncate max-w-[200px] sm:max-w-md">
              {tagline}
            </p>
          </div>
        </div>

        {/* Center Navigation Bar */}
        {onNavigatePage && (
          <div className="hidden md:flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700 space-x-1">
            <button
              onClick={() => onNavigatePage(1)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
                currentPage === 1
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>New Patient Test</span>
            </button>

            <button
              onClick={() => onNavigatePage(2)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
                currentPage === 2
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Result Entry</span>
            </button>

            <button
              onClick={() => onNavigatePage(3)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
                currentPage === 3
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Done Tests & Records</span>
            </button>
          </div>
        )}

        {/* Right Side: Date, Time, Navigation Buttons & User Dropdown */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          
          {/* System Date & Time */}
          <div className="hidden xl:flex items-center space-x-4 border-r border-slate-700 pr-4 text-xs text-slate-300">
            <div className="flex items-center space-x-1.5">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span className="font-semibold text-slate-100">{currentDate}</span>
              <span className="text-slate-400">({currentDay})</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-slate-400" />
              <span>{currentTime}</span>
            </div>
          </div>

          {/* Quick Settings Button */}
          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              title="Lab Settings & Backup System"
            >
              <Settings className="w-4 h-4 text-blue-400" />
              <span className="hidden sm:inline">Settings & Backup</span>
            </button>
          )}

          {/* User Profile & Dropdown */}
          <div className="relative">
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700/80 text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-700 transition duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <div className={`w-7 h-7 rounded-full ${currentUser?.avatarBg || 'bg-blue-600/30'} text-white border border-blue-500/40 flex items-center justify-center font-bold text-xs shadow-inner`}>
                {currentUser?.name ? currentUser.name.charAt(0) : <UserIcon className="w-4 h-4" />}
              </div>
              <div className="text-left text-xs hidden sm:block">
                <p className="font-semibold text-slate-100 leading-tight">
                  {currentUser?.name || 'Admin User'}
                </p>
                <p className="text-[10px] text-slate-400">
                  {currentUser?.roleTitle || 'Lab Technician'}
                </p>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${userDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-slate-800 rounded-xl shadow-xl border border-slate-700 py-1.5 text-slate-200 text-xs z-50 animate-in fade-in slide-in-from-top-2">
                
                {/* User Info Header */}
                <div className="px-3.5 py-2.5 border-b border-slate-700 bg-slate-850/50">
                  <p className="font-semibold text-slate-100">{currentUser?.name || 'Active Session'}</p>
                  <p className="text-[11px] text-slate-400 truncate">{currentUser?.email || 'authenticated'}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px]">
                    <span className="bg-blue-500/20 text-blue-300 font-semibold px-2 py-0.5 rounded uppercase tracking-wider">
                      {currentUser?.role || 'admin'}
                    </span>
                    <span className="text-emerald-400 flex items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1 animate-ping"></span>
                      SQLite Active
                    </span>
                  </div>
                </div>

                {onNavigatePage && (
                  <div className="md:hidden border-b border-slate-700 py-1">
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onNavigatePage(1);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-700 flex items-center space-x-2 text-slate-300"
                    >
                      <FlaskConical className="w-4 h-4 text-blue-400" />
                      <span>New Patient Registration</span>
                    </button>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onNavigatePage(2);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-700 flex items-center space-x-2 text-slate-300"
                    >
                      <ClipboardCheck className="w-4 h-4 text-indigo-400" />
                      <span>Result Entry & Report</span>
                    </button>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onNavigatePage(3);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-700 flex items-center space-x-2 text-slate-300"
                    >
                      <FolderKanban className="w-4 h-4 text-emerald-400" />
                      <span>Done Tests & History</span>
                    </button>
                  </div>
                )}

                {onOpenSettings && (
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-700 flex items-center space-x-2 text-slate-300 hover:text-white"
                  >
                    <Settings className="w-4 h-4 text-blue-400" />
                    <span>Lab Info & Backup System</span>
                  </button>
                )}

                {onOpenTestManager && (
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onOpenTestManager();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-700 flex items-center space-x-2 text-slate-300 hover:text-white"
                  >
                    <Database className="w-4 h-4 text-indigo-400" />
                    <span>Manage Tests Catalogue</span>
                  </button>
                )}

                {onOpenHistory && (
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onOpenHistory();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-700 flex items-center space-x-2 text-slate-300 hover:text-white"
                  >
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>View Saved Patient Reports</span>
                  </button>
                )}

                {/* Logout Action Button */}
                {onLogout && (
                  <div className="pt-1 mt-1 border-t border-slate-700/80">
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-red-500/20 text-red-300 hover:text-red-200 flex items-center space-x-2 transition font-medium"
                    >
                      <LogOut className="w-4 h-4 text-red-400" />
                      <span>Sign Out / Log Out</span>
                    </button>
                  </div>
                )}

              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
};
