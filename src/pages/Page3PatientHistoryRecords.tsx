import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Calendar,
  User,
  Printer,
  Download,
  Trash2,
  Eye,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Phone,
  Stethoscope,
  X,
  Plus,
  Table as TableIcon,
  LayoutGrid,
  Filter
} from 'lucide-react';
import type { SavedVisitRecord, TestCategory } from '../types/lab';
import { getAllSavedVisits, deletePatientVisitRecord } from '../db/database';
import { PrintReportModal } from '../components/PrintReportModal';

interface Page3Props {
  onSelectRecordForEdit: (record: SavedVisitRecord) => void;
  onStartNewPatient: () => void;
}

export const Page3PatientHistoryRecords: React.FC<Page3Props> = ({
  onSelectRecordForEdit,
  onStartNewPatient,
}) => {
  const [records, setRecords] = useState<SavedVisitRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [categoryFilter, setCategoryFilter] = useState<TestCategory>('All Tests');
  const [viewLayout, setViewLayout] = useState<'table' | 'cards'>('table');

  // Modal / Inspector State
  const [inspectRecord, setInspectRecord] = useState<SavedVisitRecord | null>(null);
  const [printRecord, setPrintRecord] = useState<SavedVisitRecord | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await getAllSavedVisits();
      setRecords(data);
    } catch (e) {
      console.error('Failed to load saved patient visits:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRecord = async (visitId: string) => {
    try {
      await deletePatientVisitRecord(visitId);
      setDeleteConfirmId(null);
      if (inspectRecord?.id === visitId) setInspectRecord(null);
      await loadRecords();
    } catch (e) {
      console.error('Failed to delete visit record:', e);
      alert('Failed to delete patient record.');
    }
  };

  // Filter Logic
  const filteredRecords = records.filter((rec) => {
    // 1. Text Search
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      rec.patient.patientName.toLowerCase().includes(query) ||
      rec.patient.labNo.toLowerCase().includes(query) ||
      (rec.patient.phone && rec.patient.phone.includes(query)) ||
      (rec.patient.referredBy && rec.patient.referredBy.toLowerCase().includes(query)) ||
      rec.selectedTests.some((t) => t.testName.toLowerCase().includes(query));

    if (!matchesSearch) return false;

    // 2. Category Filter
    if (categoryFilter !== 'All Tests') {
      const hasCategory = rec.selectedTests.some((t) => t.category === categoryFilter);
      if (!hasCategory) return false;
    }

    // 3. Date Filter
    if (dateFilter !== 'all') {
      const recDate = new Date(rec.patient.visitDate || rec.savedAt);
      const now = new Date();

      if (dateFilter === 'today') {
        const todayStr = now.toISOString().split('T')[0];
        const recDateStr = recDate.toISOString().split('T')[0];
        if (recDateStr !== todayStr) return false;
      } else if (dateFilter === 'week') {
        const sevenDaysAgo = new Date(now.setDate(now.getDate() - 7));
        if (recDate < sevenDaysAgo) return false;
      } else if (dateFilter === 'month') {
        const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));
        if (recDate < thirtyDaysAgo) return false;
      }
    }

    return true;
  });

  // Calculate Metrics
  const totalPatients = new Set(records.map((r) => r.patient.id)).size;
  const totalVisits = records.length;
  const totalTestsConducted = records.reduce((acc, r) => acc + r.selectedTests.length, 0);
  const criticalFindingsCount = records.reduce((acc, r) => {
    const hasCritical = r.results.some((t) =>
      t.parameterResults.some((p) => p.status === 'Critical')
    );
    return acc + (hasCritical ? 1 : 0);
  }, 0);

  // CSV Export Handler
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) {
      alert('No patient records to export.');
      return;
    }

    const headers = [
      'Lab No',
      'Patient Name',
      'Age',
      'Gender',
      'Phone',
      'Referred By',
      'Visit Date',
      'Tests Performed',
      'Parameters Count',
      'Abnormal Statuses',
      'Saved Timestamp',
    ];

    const rows = filteredRecords.map((rec) => {
      const testsStr = rec.selectedTests.map((t) => t.testName).join('; ');
      const totalParams = rec.results.reduce((acc, t) => acc + t.parameterResults.length, 0);
      const abnormalStatuses = rec.results
        .flatMap((t) => t.parameterResults)
        .filter((p) => p.status !== 'Normal' && p.status !== 'N/A')
        .map((p) => `${p.parameterName}: ${p.resultValue} (${p.status})`)
        .join('; ');

      return [
        `"${rec.patient.labNo}"`,
        `"${rec.patient.patientName}"`,
        `"${rec.patient.age} ${rec.patient.ageUnit}"`,
        `"${rec.patient.gender}"`,
        `"${rec.patient.phone || ''}"`,
        `"${rec.patient.referredBy || ''}"`,
        `"${rec.patient.visitDate}"`,
        `"${testsStr}"`,
        totalParams,
        `"${abnormalStatuses || 'All Normal'}"`,
        `"${new Date(rec.savedAt).toLocaleString()}"`,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `patient_records_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in">
      
      {/* 1. TOP TITLE & ACTION BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-600 border border-blue-200 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Patient Done Tests & Visit Records
              </h2>
              <p className="text-xs text-slate-500">
                Permanently stored offline SQLite patient records, performed tests, & diagnostic history
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl shadow-sm flex items-center space-x-1.5 transition"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={onStartNewPatient}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-md shadow-blue-600/20 flex items-center space-x-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Patient Test Registration</span>
          </button>
        </div>
      </div>

      {/* 2. SUMMARY METRICS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Patients</p>
            <p className="text-xl font-black text-slate-900">{totalPatients}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Visits Saved</p>
            <p className="text-xl font-black text-slate-900">{totalVisits}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tests Performed</p>
            <p className="text-xl font-black text-slate-900">{totalTestsConducted}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Critical Findings</p>
            <p className="text-xl font-black text-slate-900">{criticalFindingsCount}</p>
          </div>
        </div>
      </div>

      {/* 3. SEARCH & FILTERS BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          {/* Text Search input */}
          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Patient Name, Lab No (MDL-...), Phone, Doctor..."
              className="w-full pl-10 pr-4 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Date Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 lg:pb-0">
            <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center">
              <Filter className="w-3.5 h-3.5 mr-1 text-slate-400" />
              Date:
            </span>
            {(['all', 'today', 'week', 'month'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setDateFilter(filter)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition ${
                  dateFilter === filter
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {filter === 'all' ? 'All Time' : filter === 'today' ? 'Today' : filter === 'week' ? 'This Week' : 'This Month'}
              </button>
            ))}
          </div>

          {/* Category Filter & Layout Switcher */}
          <div className="flex items-center space-x-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as TestCategory)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white font-medium text-slate-700"
            >
              <option value="All Tests">All Categories</option>
              <option value="Hematology">Hematology</option>
              <option value="Biochemistry">Biochemistry</option>
              <option value="Serology">Serology</option>
              <option value="Urine">Urine</option>
              <option value="Microbiology">Microbiology</option>
              <option value="Immunology">Immunology</option>
              <option value="Others">Others</option>
            </select>

            <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
              <button
                onClick={() => setViewLayout('table')}
                className={`p-1 rounded-lg transition ${
                  viewLayout === 'table' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Table View"
              >
                <TableIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewLayout('cards')}
                className={`p-1 rounded-lg transition ${
                  viewLayout === 'cards' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Card Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* 4. MAIN RECORDS CONTAINER */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 space-y-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="font-semibold text-xs">Loading patient records from SQLite database...</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto stroke-[1.5]" />
          <h3 className="font-bold text-slate-700 text-base">No Matching Patient Records Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || dateFilter !== 'all' || categoryFilter !== 'All Tests'
              ? 'Try clearing your search query or filters to view all historical records.'
              : 'Registered patient visit records and completed tests will be stored permanently here.'}
          </p>
        </div>
      ) : viewLayout === 'table' ? (

        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase text-[11px] tracking-wider">
                  <th className="p-3.5 pl-4">Lab No / ID</th>
                  <th className="p-3.5">Patient Details</th>
                  <th className="p-3.5">Visit Date & Doctor</th>
                  <th className="p-3.5">Performed Tests</th>
                  <th className="p-3.5">Status Summary</th>
                  <th className="p-3.5 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRecords.map((rec) => {
                  const hasCritical = rec.results.some((t) =>
                    t.parameterResults.some((p) => p.status === 'Critical')
                  );
                  const hasAbnormal = rec.results.some((t) =>
                    t.parameterResults.some((p) => p.status === 'High' || p.status === 'Low')
                  );
                  const totalParamsCount = rec.results.reduce(
                    (acc, t) => acc + t.parameterResults.length,
                    0
                  );

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-blue-50/40 transition group cursor-pointer"
                      onClick={() => setInspectRecord(rec)}
                    >
                      <td className="p-3.5 pl-4 font-mono font-bold text-blue-950">
                        <span className="bg-blue-50 border border-blue-200 text-blue-900 px-2 py-1 rounded-lg">
                          {rec.patient.labNo}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <p className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition">
                          {rec.patient.patientName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {rec.patient.age} {rec.patient.ageUnit} • {rec.patient.gender} {rec.patient.phone ? `• Ph: ${rec.patient.phone}` : ''}
                        </p>
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center space-x-1 font-semibold text-slate-800">
                          <Calendar className="w-3.5 h-3.5 text-blue-500" />
                          <span>{rec.patient.visitDate}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Ref: <span className="font-medium text-slate-700">{rec.patient.referredBy || 'Self / Walk-in'}</span>
                        </p>
                      </td>

                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {rec.selectedTests.map((t) => (
                            <span
                              key={t.id}
                              className="bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-semibold px-2 py-0.5 rounded"
                            >
                              {t.testName}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center space-x-1.5">
                          {hasCritical ? (
                            <span className="bg-red-100 text-red-800 border border-red-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1 animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-red-600" />
                              <span>Critical Found</span>
                            </span>
                          ) : hasAbnormal ? (
                            <span className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Abnormal Values
                            </span>
                          ) : (
                            <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>All Normal</span>
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">({totalParamsCount} params)</span>
                        </div>
                      </td>

                      <td className="p-3.5 pr-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setInspectRecord(rec)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Inspect Test Results"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setPrintRecord(rec)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="Print Report / Save PDF"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onSelectRecordForEdit(rec)}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            title="Edit Results"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {deleteConfirmId === rec.id ? (
                            <div className="flex items-center space-x-1 bg-red-50 p-1 rounded-lg border border-red-200">
                              <button
                                onClick={() => handleDeleteRecord(rec.id)}
                                className="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded font-bold"
                              >
                                Delete
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="bg-slate-200 text-slate-700 text-[10px] px-1.5 py-0.5 rounded"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirmId(rec.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (

        /* CARD GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecords.map((rec) => {
            const hasCritical = rec.results.some((t) =>
              t.parameterResults.some((p) => p.status === 'Critical')
            );
            const hasAbnormal = rec.results.some((t) =>
              t.parameterResults.some((p) => p.status === 'High' || p.status === 'Low')
            );

            return (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md p-5 flex flex-col justify-between transition group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="font-mono font-bold text-xs bg-blue-50 text-blue-900 border border-blue-200 px-2 py-0.5 rounded-md">
                        {rec.patient.labNo}
                      </span>
                      <h3 className="font-bold text-base text-slate-900 mt-1.5 group-hover:text-blue-600 transition">
                        {rec.patient.patientName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rec.patient.age} {rec.patient.ageUnit} • {rec.patient.gender}
                      </p>
                    </div>

                    {hasCritical ? (
                      <span className="bg-red-100 text-red-800 border border-red-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1 animate-pulse">
                        <AlertTriangle className="w-3 h-3 text-red-600" />
                        <span>Critical</span>
                      </span>
                    ) : hasAbnormal ? (
                      <span className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Abnormal
                      </span>
                    ) : (
                      <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Normal
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                    <div className="flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span>{rec.patient.visitDate}</span>
                    </div>
                    {rec.patient.phone && (
                      <div className="flex items-center space-x-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{rec.patient.phone}</span>
                      </div>
                    )}
                    {rec.patient.referredBy && (
                      <div className="flex items-center space-x-1.5">
                        <Stethoscope className="w-3.5 h-3.5 text-slate-400" />
                        <span>{rec.patient.referredBy}</span>
                      </div>
                    )}
                  </div>

                  {/* Tests List */}
                  <div className="mt-3 border-t border-slate-100 pt-2 text-xs">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">
                      Done Tests ({rec.selectedTests.length}):
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {rec.selectedTests.map((t) => (
                        <span
                          key={t.id}
                          className="bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold px-2 py-0.5 rounded"
                        >
                          {t.testName}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => setInspectRecord(rec)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl flex items-center space-x-1 shadow-sm transition"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-400" />
                    <span>Inspect Results</span>
                  </button>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => setPrintRecord(rec)}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                      title="Print Report"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onSelectRecordForEdit(rec)}
                      className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                      title="Edit Results"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* 5. INLINE RESULT INSPECTION MODAL */}
      {inspectRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-6 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95">
            
            {/* Inspector Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-lg bg-blue-600/30 border border-blue-500/40 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold">
                    Patient Test Results — {inspectRecord.patient.patientName}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Lab No: <span className="font-mono text-blue-300 font-bold">{inspectRecord.patient.labNo}</span> • Date: {inspectRecord.patient.visitDate}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setPrintRecord(inspectRecord)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md flex items-center space-x-1.5 transition"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Report</span>
                </button>
                <button
                  onClick={() => setInspectRecord(null)}
                  className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Inspector Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs text-slate-700">
              
              {/* Patient Details Banner */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Patient Name</span>
                  <p className="font-bold text-slate-900 text-sm">{inspectRecord.patient.patientName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Age / Gender</span>
                  <p className="font-semibold text-slate-800">
                    {inspectRecord.patient.age} {inspectRecord.patient.ageUnit} / {inspectRecord.patient.gender}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Phone</span>
                  <p className="font-semibold text-slate-800">{inspectRecord.patient.phone || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Referred By Doctor</span>
                  <p className="font-semibold text-slate-800">{inspectRecord.patient.referredBy || 'Self / Walk-in'}</p>
                </div>
              </div>

              {/* Performed Test Breakdown Tables */}
              <div className="space-y-5">
                {inspectRecord.results.map((tResult) => (
                  <div key={tResult.testId} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between font-bold text-xs">
                      <span>{tResult.testName}</span>
                      <span className="text-[10px] font-normal text-slate-300">
                        Category: {tResult.category} • Sample: {tResult.sampleType}
                      </span>
                    </div>

                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-slate-600 border-b border-slate-200 text-[11px]">
                          <th className="p-2.5 pl-4">Parameter Name</th>
                          <th className="p-2.5">Result Value</th>
                          <th className="p-2.5">Unit</th>
                          <th className="p-2.5">Reference Range</th>
                          <th className="p-2.5 pr-4 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tResult.parameterResults.map((p) => {
                          const isCritical = p.status === 'Critical';
                          const isAbnormal = p.status === 'High' || p.status === 'Low';

                          return (
                            <tr key={p.parameterId} className={isCritical ? 'bg-red-50' : isAbnormal ? 'bg-amber-50/50' : ''}>
                              <td className="p-2.5 pl-4 font-semibold text-slate-900">{p.parameterName}</td>
                              <td className={`p-2.5 font-bold ${isCritical ? 'text-red-700' : isAbnormal ? 'text-amber-800' : 'text-slate-900'}`}>
                                {p.resultValue} {isAbnormal || isCritical ? '*' : ''}
                              </td>
                              <td className="p-2.5 text-slate-500">{p.unit || '—'}</td>
                              <td className="p-2.5 font-mono text-[11px] text-slate-600">{p.referenceRange || '—'}</td>
                              <td className="p-2.5 pr-4 text-center">
                                {p.status === 'Normal' && (
                                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded uppercase font-bold text-[10px]">Normal</span>
                                )}
                                {p.status === 'High' && (
                                  <span className="bg-amber-200 text-amber-900 px-2 py-0.5 rounded uppercase font-bold text-[10px]">High</span>
                                )}
                                {p.status === 'Low' && (
                                  <span className="bg-amber-200 text-amber-900 px-2 py-0.5 rounded uppercase font-bold text-[10px]">Low</span>
                                )}
                                {p.status === 'Critical' && (
                                  <span className="bg-red-200 text-red-900 px-2 py-0.5 rounded uppercase font-bold text-[10px] animate-pulse">Critical</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>

            </div>

          </div>
        </div>
      )}

      {/* 6. PRINT REPORT MODAL */}
      {printRecord && (
        <PrintReportModal
          isOpen={true}
          onClose={() => setPrintRecord(null)}
          patient={printRecord.patient}
          selectedTests={printRecord.selectedTests}
          results={printRecord.results}
        />
      )}

    </div>
  );
};
