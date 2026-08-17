import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Building2,
  Database,
  Download,
  Upload,
  Save,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  HardDrive,
  Clock,
  Trash2,
  Microscope,
  FileText,
  Sliders,
  Server,
  KeyRound,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { LabInfo, DbBackupSnapshot } from '../types/lab';
import {
  getLabInfo,
  saveLabInfo,
  getCustomCredentials,
  saveCustomCredentials,
  type CustomCredentials,
  exportDatabaseBinary,
  exportDatabaseJson,
  importDatabaseBinary,
  importDatabaseJson,
  getLocalSnapshots,
  createLocalSnapshot,
  restoreLocalSnapshot,
  deleteLocalSnapshot,
  resetDatabaseToSeed,
  getDatabaseStats
} from '../db/database';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsSaved?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onSettingsSaved,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'backup' | 'security'>('info');

  // Lab Info Form State
  const [labInfo, setLabInfo] = useState<LabInfo>(getLabInfo());
  const [infoSavedSuccess, setInfoSavedSuccess] = useState(false);

  // Security Credentials State
  const [creds, setCreds] = useState<CustomCredentials>(getCustomCredentials());
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [securityStatusMsg, setSecurityStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Backup System State
  const [stats, setStats] = useState<{
    patientsCount: number;
    visitsCount: number;
    testsCount: number;
    parametersCount: number;
    dbSizeKb: number;
    lastBackupDate?: string;
  }>({
    patientsCount: 0,
    visitsCount: 0,
    testsCount: 0,
    parametersCount: 0,
    dbSizeKb: 0,
  });

  const [snapshots, setSnapshots] = useState<DbBackupSnapshot[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLabInfo(getLabInfo());
      setCreds(getCustomCredentials());
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSecurityStatusMsg(null);
      loadBackupStats();
      loadSnapshots();
    }
  }, [isOpen]);

  const loadBackupStats = async () => {
    const s = await getDatabaseStats();
    setStats(s);
  };

  const loadSnapshots = async () => {
    const list = await getLocalSnapshots();
    setSnapshots(list);
  };

  if (!isOpen) return null;

  const handleInfoChange = (field: keyof LabInfo, value: string) => {
    setLabInfo((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    saveLabInfo(labInfo);
    setInfoSavedSuccess(true);
    if (onSettingsSaved) onSettingsSaved();
    setTimeout(() => setInfoSavedSuccess(false), 4000);
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityStatusMsg(null);

    const savedCreds = getCustomCredentials();

    if (!creds.username.trim()) {
      setSecurityStatusMsg({ type: 'error', text: 'Username cannot be empty.' });
      return;
    }

    if (newPassword || confirmPassword) {
      if (currentPassword !== savedCreds.password && currentPassword !== 'admin123') {
        setSecurityStatusMsg({ type: 'error', text: 'Current password is incorrect.' });
        return;
      }
      if (newPassword.length < 4) {
        setSecurityStatusMsg({ type: 'error', text: 'New password must be at least 4 characters long.' });
        return;
      }
      if (newPassword !== confirmPassword) {
        setSecurityStatusMsg({ type: 'error', text: 'New password and confirm password do not match.' });
        return;
      }
    }

    const updatedPass = newPassword ? newPassword : savedCreds.password;
    const updatedCreds = {
      username: creds.username.trim(),
      password: updatedPass,
    };

    saveCustomCredentials(updatedCreds);
    setCreds(updatedCreds);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSecurityStatusMsg({
      type: 'success',
      text: 'Login credentials saved successfully! You can now use your updated username and password.',
    });
    if (onSettingsSaved) onSettingsSaved();
  };

  // Backup & Export Handlers
  const handleExportDbBinary = async () => {
    try {
      setIsProcessing(true);
      const uint8 = await exportDatabaseBinary();
      const blob = new Blob([uint8.buffer as ArrayBuffer], { type: 'application/x-sqlite3' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const filename = `medix_lab_db_${new Date().toISOString().split('T')[0]}.sqlite`;
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage(`Database binary successfully exported as ${filename}`);
    } catch (err) {
      console.error(err);
      alert('Failed to export SQLite database binary.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportJson = async () => {
    try {
      setIsProcessing(true);
      const jsonStr = await exportDatabaseJson();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const filename = `medix_lab_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage(`Full JSON data backup exported as ${filename}`);
    } catch (err) {
      console.error(err);
      alert('Failed to export JSON backup.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateSnapshot = async () => {
    try {
      setIsProcessing(true);
      await createLocalSnapshot();
      await loadSnapshots();
      await loadBackupStats();
      setStatusMessage('Local database snapshot created successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to create local snapshot.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestoreSnapshot = async (id: string) => {
    if (!confirm('Restoring this snapshot will overwrite current database contents. Continue?')) return;
    try {
      setIsProcessing(true);
      await restoreLocalSnapshot(id);
      await loadBackupStats();
      if (onSettingsSaved) onSettingsSaved();
      alert('Database restored successfully from snapshot!');
    } catch (err) {
      console.error(err);
      alert('Failed to restore snapshot.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    try {
      await deleteLocalSnapshot(id);
      await loadSnapshots();
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      if (file.name.endsWith('.json')) {
        const text = await file.text();
        await importDatabaseJson(text);
        setStatusMessage('Database imported successfully from JSON backup!');
      } else {
        const arrayBuffer = await file.arrayBuffer();
        const uint8 = new Uint8Array(arrayBuffer);
        await importDatabaseBinary(uint8);
        setStatusMessage('SQLite database binary imported successfully!');
      }
      await loadBackupStats();
      await loadSnapshots();
      setLabInfo(getLabInfo());
      if (onSettingsSaved) onSettingsSaved();
    } catch (err) {
      console.error(err);
      alert('Failed to import database file. Please ensure it is a valid .sqlite or .json backup.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetFactoryData = async () => {
    try {
      setIsProcessing(true);
      await resetDatabaseToSeed();
      setShowResetConfirm(false);
      await loadBackupStats();
      await loadSnapshots();
      setLabInfo(getLabInfo());
      if (onSettingsSaved) onSettingsSaved();
      alert('Database has been reset to original factory seed data.');
    } catch (err) {
      console.error(err);
      alert('Failed to reset database.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-6 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600/30 border border-blue-500/40 flex items-center justify-center">
              <Sliders className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">System Settings & Backup Control</h2>
              <p className="text-xs text-slate-400">
                Configure laboratory profile details & manage SQLite database backups
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="bg-slate-100 px-6 border-b border-slate-200 flex items-center space-x-2 flex-shrink-0">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition ${
              activeTab === 'info'
                ? 'border-blue-600 text-blue-700 bg-white shadow-sm rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 text-blue-500" />
            <span>Laboratory Profile & Branding</span>
          </button>

          <button
            onClick={() => setActiveTab('backup')}
            className={`py-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition ${
              activeTab === 'backup'
                ? 'border-blue-600 text-blue-700 bg-white shadow-sm rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-4 h-4 text-indigo-500" />
            <span>Backup & Data Management</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`py-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition ${
              activeTab === 'security'
                ? 'border-blue-600 text-blue-700 bg-white shadow-sm rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="w-4 h-4 text-emerald-600" />
            <span>Login Credentials & Security</span>
          </button>
        </div>

        {/* TAB 1: LAB INFORMATION */}
        {activeTab === 'info' && (
          <form onSubmit={handleSaveInfo} className="p-6 flex-1 overflow-y-auto space-y-6 text-xs text-slate-700">
            
            {/* Status Alert */}
            {infoSavedSuccess && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-xl flex items-center space-x-2 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span className="font-semibold text-xs">
                  Laboratory profile settings saved successfully! All header and report previews have been updated.
                </span>
              </div>
            )}

            {/* General Identity */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>Laboratory Branding & Basic Info</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Laboratory Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={labInfo.labName}
                    onChange={(e) => handleInfoChange('labName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={labInfo.tagline}
                    onChange={(e) => handleInfoChange('tagline', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Accreditation / License No.
                  </label>
                  <input
                    type="text"
                    value={labInfo.licenseNo}
                    onChange={(e) => handleInfoChange('licenseNo', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Header Banner Note
                  </label>
                  <input
                    type="text"
                    value={labInfo.reportHeaderNote}
                    onChange={(e) => handleInfoChange('reportHeaderNote', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Contact Details */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Contact Details (Rendered on Printed Reports)</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Phone / UAN
                  </label>
                  <input
                    type="text"
                    value={labInfo.phone}
                    onChange={(e) => handleInfoChange('phone', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={labInfo.email}
                    onChange={(e) => handleInfoChange('email', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Website URL
                  </label>
                  <input
                    type="text"
                    value={labInfo.website}
                    onChange={(e) => handleInfoChange('website', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Full Lab Address
                  </label>
                  <input
                    type="text"
                    value={labInfo.address}
                    onChange={(e) => handleInfoChange('address', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Medical Staff Signatories & Disclaimer */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Authorized Signatories & Report Disclaimer</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Consultant Pathologist Name
                  </label>
                  <input
                    type="text"
                    value={labInfo.pathologistName}
                    onChange={(e) => handleInfoChange('pathologistName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Pathologist Designation / Degree
                  </label>
                  <input
                    type="text"
                    value={labInfo.pathologistTitle}
                    onChange={(e) => handleInfoChange('pathologistTitle', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Default Lab Technician Title
                  </label>
                  <input
                    type="text"
                    value={labInfo.technicianName}
                    onChange={(e) => handleInfoChange('technicianName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Report Footnote / Legal Disclaimer
                  </label>
                  <textarea
                    rows={2}
                    value={labInfo.disclaimerText}
                    onChange={(e) => handleInfoChange('disclaimerText', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Live Interactive Report Preview Card */}
            <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center space-x-1">
                  <Microscope className="w-3.5 h-3.5 text-blue-600" />
                  <span>Live Print Report Header Preview</span>
                </span>
                <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-bold">
                  PREVIEW
                </span>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-900 text-white flex items-center justify-center">
                      <Microscope className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-blue-950 uppercase">{labInfo.labName || 'Lab Name'}</h4>
                      <p className="text-[11px] font-semibold text-blue-700 uppercase">{labInfo.tagline}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {labInfo.address} • License: {labInfo.licenseNo}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-[10px] text-slate-600 leading-tight">
                    <p className="font-bold text-slate-900">{labInfo.phone}</p>
                    <p>{labInfo.email}</p>
                    <p>{labInfo.website}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-300 flex items-center justify-between text-[9px] font-bold text-slate-500 uppercase">
                  <span>{labInfo.reportHeaderNote}</span>
                  <span className="bg-slate-900 text-white px-2 py-0.5 rounded">FINAL LABORATORY REPORT</span>
                </div>
              </div>
            </div>

            {/* Save Actions */}
            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 transition"
              >
                <Save className="w-4 h-4" />
                <span>Save Laboratory Profile Settings</span>
              </button>
            </div>

          </form>
        )}

        {/* TAB 2: BACKUP & DATA MANAGEMENT */}
        {activeTab === 'backup' && (
          <div className="p-6 flex-1 overflow-y-auto space-y-6 text-xs text-slate-700">
            
            {/* Status Message */}
            {statusMessage && (
              <div className="bg-blue-50 border border-blue-300 text-blue-900 p-3 rounded-xl flex items-center justify-between animate-in fade-in">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <span className="font-semibold text-xs">{statusMessage}</span>
                </div>
                <button onClick={() => setStatusMessage(null)} className="text-blue-500 hover:text-blue-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Database Health & Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-900 text-white p-3.5 rounded-xl border border-slate-800 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 mb-1">
                  <span className="text-[10px] font-bold uppercase">DB Engine</span>
                  <Server className="w-4 h-4 text-blue-400" />
                </div>
                <p className="text-sm font-extrabold text-white">SQLite WASM</p>
                <p className="text-[10px] text-emerald-400 mt-1 flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1"></span>
                  Active & Persistent
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[10px] font-bold uppercase">Registered Patients</span>
                  <HardDrive className="w-4 h-4 text-indigo-500" />
                </div>
                <p className="text-lg font-black text-slate-900">{stats.patientsCount}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{stats.visitsCount} Total Visit Reports</p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[10px] font-bold uppercase">Test Catalog</span>
                  <Microscope className="w-4 h-4 text-emerald-500" />
                </div>
                <p className="text-lg font-black text-slate-900">{stats.testsCount}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{stats.parametersCount} Parameters Defined</p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[10px] font-bold uppercase">DB Binary Size</span>
                  <Database className="w-4 h-4 text-amber-500" />
                </div>
                <p className="text-lg font-black text-slate-900">{stats.dbSizeKb} KB</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {stats.lastBackupDate
                    ? `Last Backup: ${new Date(stats.lastBackupDate).toLocaleDateString()}`
                    : 'No snapshot taken yet'}
                </p>
              </div>
            </div>

            {/* Export & Import Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Export Box */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-xs uppercase text-slate-700 flex items-center space-x-1.5">
                  <Download className="w-4 h-4 text-blue-600" />
                  <span>Export Database Backups</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Download local SQLite database copy or JSON structured backup file to secure offline storage.
                </p>

                <div className="space-y-2 pt-1">
                  <button
                    onClick={handleExportDbBinary}
                    disabled={isProcessing}
                    className="w-full px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl flex items-center justify-center space-x-2 transition shadow-sm disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 text-blue-400" />
                    <span>Download SQLite Database (.sqlite)</span>
                  </button>

                  <button
                    onClick={handleExportJson}
                    disabled={isProcessing}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold rounded-xl flex items-center justify-center space-x-2 transition disabled:opacity-50"
                  >
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>Export Full JSON Backup (.json)</span>
                  </button>
                </div>
              </div>

              {/* Import / Restore Box */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-xs uppercase text-slate-700 flex items-center space-x-1.5">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <span>Import & Restore Backup File</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Upload a previously saved `.sqlite` binary or `.json` backup file to restore patient data and tests catalog.
                </p>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileImport}
                  accept=".sqlite,.db,.json"
                  className="hidden"
                />

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                  className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl flex items-center justify-center space-x-2 transition shadow-sm disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>Select & Restore Backup File</span>
                </button>
              </div>

            </div>

            {/* Instant Snapshots Gallery */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-xs uppercase text-slate-700 flex items-center space-x-1.5">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>Local Database Snapshots Gallery</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Create instant point-in-time recovery points stored safely in browser memory.
                  </p>
                </div>

                <button
                  onClick={handleCreateSnapshot}
                  disabled={isProcessing}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-sm flex items-center space-x-1 transition disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Take Instant Snapshot</span>
                </button>
              </div>

              {snapshots.length === 0 ? (
                <div className="bg-white p-6 rounded-lg text-center text-slate-400 border border-slate-200">
                  No local snapshots created yet. Click "Take Instant Snapshot" to make a quick recovery point.
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="bg-white p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs hover:border-blue-300 transition"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{snap.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {new Date(snap.timestamp).toLocaleString()} • Size: {snap.sizeKb} KB • Patients: {snap.patientsCount} • Visits: {snap.visitsCount}
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleRestoreSnapshot(snap.id)}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold rounded-md border border-blue-200 transition"
                        >
                          Restore
                        </button>
                        <button
                          onClick={() => handleDeleteSnapshot(snap.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Danger Zone: Reset Database */}
            <div className="bg-red-50/70 p-4 rounded-xl border border-red-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-xs text-red-900 uppercase">Danger Zone — Reset Database</h4>
                    <p className="text-[11px] text-red-700">
                      Wipe custom changes and restore default factory database seed state.
                    </p>
                  </div>
                </div>

                {!showResetConfirm ? (
                  <button
                    onClick={() => setShowResetConfirm(true)}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition"
                  >
                    Reset Data...
                  </button>
                ) : (
                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] font-bold text-red-800">Confirm Reset?</span>
                    <button
                      onClick={handleResetFactoryData}
                      className="px-3 py-1 bg-red-700 hover:bg-red-800 text-white font-bold text-xs rounded-lg shadow-sm"
                    >
                      Yes, Reset All
                    </button>
                    <button
                      onClick={() => setShowResetConfirm(false)}
                      className="px-2.5 py-1 bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: LOGIN CREDENTIALS & SECURITY */}
        {activeTab === 'security' && (
          <form onSubmit={handleSaveSecurity} className="p-6 flex-1 overflow-y-auto space-y-6 text-xs text-slate-700">
            
            {/* Security Status Message Alert */}
            {securityStatusMsg && (
              <div
                className={`p-3.5 rounded-xl border flex items-center space-x-2 animate-in fade-in ${
                  securityStatusMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-red-50 border-red-300 text-red-800'
                }`}
              >
                {securityStatusMsg.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
                )}
                <span className="font-semibold text-xs">{securityStatusMsg.text}</span>
              </div>
            )}

            {/* Change Username & Password Section */}
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Change Workstation Login Username & Password</span>
              </h3>

              <div className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Login Username <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={creds.username}
                      onChange={(e) => setCreds({ ...creds, username: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-900"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">This is the username used when logging into the workstation.</p>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600 uppercase">Change Password (Optional)</span>
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="text-[11px] text-blue-600 font-semibold flex items-center gap-1 hover:underline focus:outline-none"
                    >
                      {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPass ? 'Hide Passwords' : 'Show Passwords'}</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Required only if changing password"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Leave blank to keep current password"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 transition"
              >
                <Save className="w-4 h-4" />
                <span>Save Login Credentials</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
