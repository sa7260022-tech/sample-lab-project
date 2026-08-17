import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Page1PatientTestSelection } from './pages/Page1PatientTestSelection';
import { Page2ResultEntryReport } from './pages/Page2ResultEntryReport';
import { Page3PatientHistoryRecords } from './pages/Page3PatientHistoryRecords';
import { LoginPage } from './pages/LoginPage';
import { TestManagementModal } from './components/TestManagementModal';
import { SavedReportsModal } from './components/SavedReportsModal';
import { SettingsModal } from './components/SettingsModal';
import type { Patient, LabTest, SavedVisitRecord, LabInfo } from './types/lab';
import type { User } from './types/auth';
import { getAllLabTests, generateNextLabNo, initDatabase, getLabInfo } from './db/database';

export function App() {
  const [currentPage, setCurrentPage] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(true);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('medix_auth_user');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && parsed.username) {
        return parsed;
      }
    } catch {
      localStorage.removeItem('medix_auth_user');
    }
    return null;
  });

  // Available tests catalogue from database
  const [availableTests, setAvailableTests] = useState<LabTest[]>([]);

  // Lab Profile Settings State
  const [labInfo, setLabInfo] = useState<LabInfo>(getLabInfo());

  // Current Patient Session Data
  const [patient, setPatient] = useState<Patient>({
    id: `pat-${Date.now()}`,
    labNo: '',
    patientName: '',
    age: 30,
    ageUnit: 'Years',
    gender: 'Male',
    phone: '',
    address: '',
    referredBy: '',
    visitDate: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString(),
  });

  const [selectedTests, setSelectedTests] = useState<LabTest[]>([]);

  // Modal states
  const [testManagerOpen, setTestManagerOpen] = useState(false);
  const [savedReportsOpen, setSavedReportsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editTestTargetId, setEditTestTargetId] = useState<string | null>(null);

  useEffect(() => {
    loadDatabaseData();
  }, []);

  const loadDatabaseData = async () => {
    setIsLoading(true);
    try {
      await initDatabase();
      const tests = await getAllLabTests();
      setAvailableTests(tests);
      setLabInfo(getLabInfo());

      const labNo = await generateNextLabNo();
      setPatient((prev) => ({ ...prev, labNo }));
    } catch (e) {
      console.error('Failed to initialize database:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('medix_auth_user');
    setCurrentUser(null);
  };

  const handleReloadTests = async () => {
    const tests = await getAllLabTests();
    setAvailableTests(tests);
  };

  const handleSettingsSaved = async () => {
    setLabInfo(getLabInfo());
    await handleReloadTests();
  };

  const handleOpenEditTest = (testId: string) => {
    setEditTestTargetId(testId);
    setTestManagerOpen(true);
  };

  const handleStartNewPatient = async () => {
    const nextLabNo = await generateNextLabNo();
    setPatient({
      id: `pat-${Date.now()}`,
      labNo: nextLabNo,
      patientName: '',
      age: 30,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '',
      address: '',
      referredBy: '',
      visitDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    });
    setSelectedTests([]);
    setCurrentPage(1);
  };

  const handleSelectHistoricalRecord = (record: SavedVisitRecord) => {
    setPatient(record.patient);
    setSelectedTests(record.selectedTests);
    setCurrentPage(2);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-semibold text-sm tracking-wide">
          Initializing Diagnostic Lab SQLite WASM Engine...
        </p>
      </div>
    );
  }

  // If not authenticated, present the secure Login Page
  if (!currentUser) {
    return (
      <LoginPage
        labInfo={labInfo}
        onLoginSuccess={(user) => setCurrentUser(user)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* Global Header */}
      <Header
        labInfo={labInfo}
        currentUser={currentUser}
        currentPage={currentPage}
        onNavigatePage={(p) => setCurrentPage(p)}
        onOpenHistory={() => setSavedReportsOpen(true)}
        onOpenTestManager={() => {
          setEditTestTargetId(null);
          setTestManagerOpen(true);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Working View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {currentPage === 1 && (
          <Page1PatientTestSelection
            patient={patient}
            setPatient={setPatient}
            selectedTests={selectedTests}
            setSelectedTests={setSelectedTests}
            availableTests={availableTests}
            onNext={() => setCurrentPage(2)}
            onOpenTestManager={() => {
              setEditTestTargetId(null);
              setTestManagerOpen(true);
            }}
            onEditTest={handleOpenEditTest}
          />
        )}

        {currentPage === 2 && (
          <Page2ResultEntryReport
            patient={patient}
            selectedTests={selectedTests}
            onBack={() => setCurrentPage(1)}
            onNewPatient={handleStartNewPatient}
          />
        )}

        {currentPage === 3 && (
          <Page3PatientHistoryRecords
            onSelectRecordForEdit={handleSelectHistoricalRecord}
            onStartNewPatient={handleStartNewPatient}
          />
        )}
      </main>

      {/* Global Footer */}
      <Footer labInfo={labInfo} />

      {/* Modals */}
      <TestManagementModal
        isOpen={testManagerOpen}
        onClose={() => {
          setTestManagerOpen(false);
          setEditTestTargetId(null);
        }}
        onTestAdded={handleReloadTests}
        initialEditTestId={editTestTargetId}
      />

      <SavedReportsModal
        isOpen={savedReportsOpen}
        onClose={() => setSavedReportsOpen(false)}
        onSelectRecord={handleSelectHistoricalRecord}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSettingsSaved={handleSettingsSaved}
      />

    </div>
  );
}

export default App;
