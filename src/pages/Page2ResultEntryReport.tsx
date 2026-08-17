import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  Printer,
  UserPlus,
  CheckCircle2,
  FlaskConical,
  User
} from 'lucide-react';
import type {
  Patient,
  LabTest,
  TestResultEntry,
  ParameterResultInput,
  ResultStatus
} from '../types/lab';
import { savePatientVisitRecord } from '../db/database';
import { PrintReportModal } from '../components/PrintReportModal';

interface Page2Props {
  patient: Patient;
  selectedTests: LabTest[];
  onBack: () => void;
  onNewPatient: () => void;
}

export const Page2ResultEntryReport: React.FC<Page2Props> = ({
  patient,
  selectedTests,
  onBack,
  onNewPatient,
}) => {
  const [resultValues, setResultValues] = useState<{
    [paramId: string]: { value: string; status: ResultStatus };
  }>({});

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [compiledResults, setCompiledResults] = useState<TestResultEntry[]>([]);

  useEffect(() => {
    const initial: { [paramId: string]: { value: string; status: ResultStatus } } = {};

    selectedTests.forEach((test) => {
      test.parameters.forEach((param) => {
        const defaultValue = param.optionsJson ? param.optionsJson[0] : '';
        const initialStatus = calculateStatus(param, defaultValue);
        initial[param.id] = {
          value: defaultValue,
          status: initialStatus,
        };
      });
    });

    setResultValues(initial);
  }, [selectedTests]);

  const calculateStatus = (param: any, val: string): ResultStatus => {
    if (!val || val.trim() === '') return 'Normal';

    if (param.resultType === 'numeric') {
      const num = parseFloat(val);
      if (isNaN(num)) return 'Normal';

      if (param.criticalLow !== undefined && num <= param.criticalLow) return 'Critical';
      if (param.criticalHigh !== undefined && num >= param.criticalHigh) return 'Critical';

      if (param.normalLow !== undefined && num < param.normalLow) return 'Low';
      if (param.normalHigh !== undefined && num > param.normalHigh) return 'High';

      return 'Normal';
    }

    if (param.resultType === 'dropdown') {
      const lower = val.toLowerCase();
      if (lower.includes('positive') || lower.includes('reactive') || lower.includes('abnormal')) {
        return 'High';
      }
    }

    return 'Normal';
  };

  const handleInputChange = (param: any, value: string) => {
    const status = calculateStatus(param, value);
    setResultValues((prev) => ({
      ...prev,
      [param.id]: { value, status },
    }));
    setSavedSuccess(false);
  };

  const compileResultsData = (): TestResultEntry[] => {
    return selectedTests.map((test) => {
      const paramResults: ParameterResultInput[] = test.parameters.map((param) => {
        const entry = resultValues[param.id] || { value: '', status: 'Normal' };
        return {
          parameterId: param.id,
          parameterName: param.parameterName,
          resultValue: entry.value,
          unit: param.unit,
          referenceRange: param.referenceRange,
          status: entry.status,
        };
      });

      return {
        testId: test.id,
        testName: test.testName,
        category: test.category,
        sampleType: test.sampleType,
        parameterResults: paramResults,
      };
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const compiled = compileResultsData();
      await savePatientVisitRecord(patient, selectedTests, compiled);
      setCompiledResults(compiled);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 5000);
    } catch (err) {
      console.error(err);
      alert('Failed to save patient report into local SQLite database.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenPrint = () => {
    const compiled = compileResultsData();
    setCompiledResults(compiled);
    setShowPrintModal(true);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Top Banner Header */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-md">
              2
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Result Entry & Report
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 ml-9">
            Enter test results, save to SQLite database, and print official report
          </p>
        </div>

        <button
          onClick={onBack}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl border border-slate-300 flex items-center space-x-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Patient Details</span>
        </button>
      </div>

      {/* Save Success Toast Banner */}
      {savedSuccess && (
        <div className="bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-lg flex items-center justify-between animate-in slide-in-from-top duration-300">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-5 h-5" />
            <div>
              <p className="font-bold text-sm">Report saved successfully.</p>
              <p className="text-xs text-emerald-100">
                Patient visit record stored permanently in local SQLite database.
              </p>
            </div>
          </div>
          <button
            onClick={handleOpenPrint}
            className="px-3.5 py-1.5 bg-white text-emerald-800 rounded-xl text-xs font-bold shadow hover:bg-emerald-50 transition"
          >
            Print Report Now →
          </button>
        </div>
      )}

      {/* Top Section Cards: Patient Summary & Selected Tests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* PATIENT SUMMARY CARD (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <User className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">Patient Summary</h3>
            </div>
            <span className="text-xs font-mono font-bold bg-blue-100 text-blue-900 px-3 py-1 rounded-lg border border-blue-200">
              {patient.labNo}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Patient Name</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{patient.patientName}</p>
            </div>

            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Age / Gender</p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {patient.age} {patient.ageUnit} / {patient.gender}
              </p>
            </div>

            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Phone Number</p>
              <p className="font-semibold text-slate-800 mt-0.5">{patient.phone || 'N/A'}</p>
            </div>

            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Visit Date</p>
              <p className="font-semibold text-slate-800 mt-0.5">{patient.visitDate}</p>
            </div>

            <div className="col-span-2">
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Referred By</p>
              <p className="font-semibold text-slate-800 mt-0.5">{patient.referredBy || 'Self / Walk-in'}</p>
            </div>

            <div className="col-span-2">
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Address</p>
              <p className="font-medium text-slate-700 truncate mt-0.5">{patient.address || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* SELECTED TESTS SUMMARY CARD (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <FlaskConical className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">
                Selected Tests ({selectedTests.length})
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
            {selectedTests.map((t) => (
              <span
                key={t.id}
                className="bg-blue-50 text-blue-900 font-semibold text-xs px-3 py-1 rounded-xl border border-blue-200"
              >
                {t.testName}
              </span>
            ))}
          </div>
        </div>

      </div>

      {/* RESULT ENTRY SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">Enter Test Results</h3>
          <span className="text-xs text-slate-400 font-medium">
            Fill in values for each parameter. Status auto-calculates.
          </span>
        </div>

        <div className="space-y-8">
          {selectedTests.map((test, idx) => (
            <div
              key={test.id}
              className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
            >
              {/* Test Header Bar */}
              <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h4 className="font-bold text-sm tracking-wide uppercase">{test.testName}</h4>
                  <span className="text-xs text-blue-300 bg-blue-900/60 px-2 py-0.5 rounded border border-blue-800">
                    {test.category}
                  </span>
                </div>
                <span className="text-xs text-slate-400">Sample: {test.sampleType}</span>
              </div>

              {/* Parameter Entry Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-3.5 w-4/12">Test Parameter</th>
                      <th className="p-3.5 w-3/12">Result</th>
                      <th className="p-3.5 w-1/12">Unit</th>
                      <th className="p-3.5 w-3/12">Reference Range</th>
                      <th className="p-3.5 w-1/12 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {test.parameters.map((param) => {
                      const currentEntry = resultValues[param.id] || {
                        value: '',
                        status: 'Normal',
                      };

                      return (
                        <tr key={param.id} className="hover:bg-slate-50/70 transition">
                          {/* Parameter Name */}
                          <td className="p-3.5 font-semibold text-slate-900">
                            {param.parameterName}
                          </td>

                          {/* Result Input Field */}
                          <td className="p-3.5">
                            {param.resultType === 'dropdown' ? (
                              <select
                                value={currentEntry.value}
                                onChange={(e) => handleInputChange(param, e.target.value)}
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 bg-white"
                              >
                                {param.optionsJson?.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : param.resultType === 'text' ? (
                              <input
                                type="text"
                                value={currentEntry.value}
                                onChange={(e) => handleInputChange(param, e.target.value)}
                                placeholder="Enter result text..."
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                              />
                            ) : (
                              <input
                                type="text"
                                value={currentEntry.value}
                                onChange={(e) => handleInputChange(param, e.target.value)}
                                placeholder="Enter value..."
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500"
                              />
                            )}
                          </td>

                          {/* Unit */}
                          <td className="p-3.5 text-slate-500 font-medium">
                            {param.unit || '—'}
                          </td>

                          {/* Reference Range */}
                          <td className="p-3.5 text-slate-600 font-mono text-[11px]">
                            {param.referenceRange || '—'}
                          </td>

                          {/* Status Badge */}
                          <td className="p-3.5 text-center">
                            {currentEntry.status === 'Normal' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Normal
                              </span>
                            )}
                            {currentEntry.status === 'High' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                                High
                              </span>
                            )}
                            {currentEntry.status === 'Low' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                                Low
                              </span>
                            )}
                            {currentEntry.status === 'Critical' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 animate-pulse">
                                Critical
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PAGE 2 BOTTOM ACTION BAR */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky bottom-4 z-20">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center space-x-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            onClick={() => {
              if (window.confirm('Start a new patient record? Unsaved changes will be cleared.')) {
                onNewPatient();
              }
            }}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center space-x-1.5 transition"
          >
            <UserPlus className="w-4 h-4 text-blue-600" />
            <span>New Patient</span>
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-blue-400" />
            <span>{isSaving ? 'Saving...' : 'Save to Database'}</span>
          </button>

          <button
            onClick={handleOpenPrint}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center space-x-2 transition transform active:scale-95"
          >
            <Printer className="w-4.5 h-4.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* A4 Print Report Modal */}
      <PrintReportModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        patient={patient}
        selectedTests={selectedTests}
        results={compiledResults.length > 0 ? compiledResults : compileResultsData()}
      />

    </div>
  );
};
