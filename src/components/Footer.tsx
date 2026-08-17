import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { LabInfo } from '../types/lab';

interface FooterProps {
  labInfo?: LabInfo;
}

export const Footer: React.FC<FooterProps> = ({ labInfo }) => {
  const labName = labInfo?.labName || 'Medix Diagnostic Lab';

  return (
    <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 text-xs py-3 px-4 sm:px-6 lg:px-8 mt-auto no-print">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        {/* Left Side */}
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <span className="font-semibold text-slate-300">{labName} Management System</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-500 hidden sm:inline">v1.0.0 (SQLite WASM)</span>
        </div>

        {/* Right Side */}
        <div className="flex items-center space-x-2 bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-medium text-emerald-400 text-[11px]">Offline Mode</span>
        </div>
      </div>
    </footer>
  );
};
