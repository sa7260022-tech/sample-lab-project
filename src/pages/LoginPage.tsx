import React, { useState } from 'react';
import {
  Microscope,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Activity,
  KeyRound,
  ArrowRight,
  Database,
  Cpu,
  Sparkles,
} from 'lucide-react';
import type { LabInfo } from '../types/lab';
import { PRESET_USERS, type User } from '../types/auth';
import { getCustomCredentials } from '../db/database';

interface LoginPageProps {
  labInfo: LabInfo;
  onLoginSuccess: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ labInfo, onLoginSuccess }) => {
  const [username, setUsername] = useState(() => getCustomCredentials().username);
  const [password, setPassword] = useState(() => getCustomCredentials().password);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    setTimeout(() => {
      const customCreds = getCustomCredentials();
      const inputUser = username.trim().toLowerCase();
      const inputPass = password.trim();

      // STRICT PASSWORD CHECKING
      if (inputUser === customCreds.username.toLowerCase() && inputPass === customCreds.password) {
        const authenticatedUser: User = {
          id: 'user-custom-admin',
          username: customCreds.username,
          name: customCreds.username.charAt(0).toUpperCase() + customCreds.username.slice(1),
          email: `${customCreds.username}@medixlab.com`,
          role: 'admin',
          roleTitle: 'System Administrator',
          avatarBg: 'bg-blue-600',
          lastLogin: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        };
        if (rememberMe) {
          localStorage.setItem('medix_auth_user', JSON.stringify(authenticatedUser));
        }
        setIsSubmitting(false);
        onLoginSuccess(authenticatedUser);
      } else {
        setIsSubmitting(false);
        setErrorMsg('Invalid username or password. Please enter your updated password.');
      }
    }, 400);
  };

  const handlePresetSelect = (_user: User) => {
    setErrorMsg('');
    const customCreds = getCustomCredentials();
    setUsername(customCreds.username);
    setPassword(customCreds.password);
  };



  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans selection:bg-blue-500 selection:text-white">
      {/* Background Decorative Glow Effects */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Top Header Bar */}
      <header className="w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between relative z-10">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25 ring-2 ring-blue-400/30">
            <Microscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              {labInfo.labName || 'Medix Diagnostic Lab'}
              <span className="text-[10px] bg-blue-500/20 text-blue-300 font-semibold px-2 py-0.5 rounded-full border border-blue-400/30 uppercase tracking-wide">
                v2.5 Enterprise
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              {labInfo.tagline || 'Accurate Results, Better Health'}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center space-x-3 text-xs text-slate-400 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-slate-800 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-slate-200">SQLite WASM System Active</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">{labInfo.licenseNo || 'MDL-88492'}</span>
        </div>
      </header>

      {/* Main Login Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12 relative z-10">
        
        {/* Left Side: Branding, Features & Quick Access Presets */}
        <div className="w-full lg:w-1/2 space-y-6 text-left">
          
          <div className="space-y-3">
            <div className="inline-flex items-center space-x-2 bg-blue-500/10 text-blue-400 text-xs font-semibold px-3 py-1 rounded-full border border-blue-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Laboratory Management Information System</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Secure Laboratory Workstation Authentication
            </h2>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              Sign in to manage patient registrations, enter pathology report test results, print certified lab reports, and manage test catalogues offline.
            </p>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 backdrop-blur-sm">
              <div className="flex items-center space-x-2 text-blue-400 mb-1">
                <Database className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Storage</span>
              </div>
              <p className="text-sm font-semibold text-slate-200">Offline SQLite</p>
              <p className="text-[11px] text-slate-500">100% Local Privacy</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 backdrop-blur-sm">
              <div className="flex items-center space-x-2 text-emerald-400 mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Compliance</span>
              </div>
              <p className="text-sm font-semibold text-slate-200">ISO 9001:2015</p>
              <p className="text-[11px] text-slate-500">Certified Standard</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 backdrop-blur-sm">
              <div className="flex items-center space-x-2 text-purple-400 mb-1">
                <Cpu className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Engine</span>
              </div>
              <p className="text-sm font-semibold text-slate-200">WASM Accelerated</p>
              <p className="text-[11px] text-slate-500">Instant Processing</p>
            </div>
          </div>

          {/* Single System Admin Account Access */}
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-400" />
              Authorized System Administrator Access
            </label>

            <div>
              {PRESET_USERS.map((preset) => {
                const customCreds = getCustomCredentials();
                const displayUser = {
                  ...preset,
                  username: customCreds.username,
                  name: customCreds.username.charAt(0).toUpperCase() + customCreds.username.slice(1),
                };
                return (
                  <button
                    key={displayUser.id}
                    onClick={() => handlePresetSelect(displayUser)}
                    disabled={isSubmitting}
                    className="w-full group relative bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-blue-500/50 p-3.5 rounded-xl text-left transition duration-200 shadow-md hover:shadow-blue-500/10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-md group-hover:scale-105 transition-transform">
                        {displayUser.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-100 truncate group-hover:text-blue-400 transition">
                          {displayUser.name} ({displayUser.username})
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {displayUser.roleTitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 font-semibold text-xs text-blue-400 bg-blue-500/10 px-3 py-1.5 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition">
                        <span>Quick Login</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Side: Credential Login Card */}
        <div className="w-full lg:w-[440px]">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-xl relative">
            
            {/* Top Card Icon & Title */}
            <div className="text-center space-y-2 mb-6">
              <div className="w-12 h-12 bg-blue-600/20 text-blue-400 rounded-2xl flex items-center justify-center mx-auto border border-blue-500/30 shadow-inner">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">Workstation Sign In</h3>
              <p className="text-xs text-slate-400">Enter your diagnostic lab credentials below</p>
            </div>

            {/* Error Alert */}
            {errorMsg && (
              <div className="mb-5 bg-red-500/10 border border-red-500/30 text-red-300 text-xs p-3 rounded-xl flex items-start space-x-2.5 animate-shake">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleManualLogin} className="space-y-4">
              
              {/* Username Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 text-left">
                  Username or Staff Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin or technician"
                    className="w-full bg-slate-950/80 text-white pl-9 pr-4 py-2.5 text-xs rounded-xl border border-slate-700/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition placeholder-slate-500 outline-none"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">Password</label>
                  <span className="text-[10px] text-slate-400">Enter your workstation password</span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950/80 text-white pl-9 pr-10 py-2.5 text-xs rounded-xl border border-slate-700/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition placeholder-slate-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition focus:outline-none"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500/30 focus:ring-offset-slate-900"
                  />
                  <span>Keep me logged in on this PC</span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 hover:shadow-blue-500/40 transition duration-200 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-400 text-xs tracking-wide"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Authenticating Workstation...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Sign In To Workstation</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-800 text-center">
              <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                Medix LIMS Diagnostic Engine v2.5
              </p>
            </div>

          </div>
        </div>

      </main>

      {/* Footer Disclaimer & Certifications */}
      <footer className="w-full border-t border-slate-900 bg-slate-950/80 py-4 px-6 relative z-10 text-slate-500 text-[11px]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{labInfo.reportHeaderNote || 'ISO 9001:2015 CERTIFIED DIAGNOSTIC LABORATORY'}</span>
          </div>
          <div>
            <span>Official Pathology System | Authorized Personnel Access Only</span>
          </div>
        </div>
      </footer>

    </div>
  );
};
export default LoginPage;
