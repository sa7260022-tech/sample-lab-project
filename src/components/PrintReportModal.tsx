import React from 'react';
import { X, Printer, Microscope, ShieldCheck } from 'lucide-react';
import type { Patient, LabTest, TestResultEntry, LabInfo } from '../types/lab';
import { getLabInfo } from '../db/database';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient;
  selectedTests: LabTest[];
  results: TestResultEntry[];
  labInfo?: LabInfo;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  patient,
  results,
  labInfo: propsLabInfo,
}) => {
  if (!isOpen) return null;

  const info: LabInfo = propsLabInfo || getLabInfo();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-200 rounded-2xl shadow-2xl border border-slate-300 w-full max-w-4xl overflow-hidden my-4 flex flex-col max-h-[95vh]">
        
        {/* Floating Action Bar (Hidden when printing) */}
        <div className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between no-print flex-shrink-0">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-blue-400" />
            <h2 className="text-sm sm:text-base font-bold">
              Print Preview — {info.labName} Report
            </h2>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-md flex items-center space-x-1.5 transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Report Container (Scrollable Preview in Modal, Full width in Print) */}
        <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-200">
          
          <div className="print-container max-w-[210mm] mx-auto bg-white p-8 rounded-lg shadow-xl text-slate-900 font-sans border border-slate-300 print:shadow-none print:border-none print:p-0">
            
            {/* 1. LABORATORY REPORT HEADER */}
            <div className="border-b-2 border-slate-900 pb-4 mb-6">
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-900 text-white flex items-center justify-center shadow-md">
                    <Microscope className="w-7 h-7 text-blue-400" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-blue-950 uppercase">
                      {info.labName}
                    </h1>
                    <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
                      {info.tagline}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {info.address} {info.licenseNo ? `• License # ${info.licenseNo}` : ''}
                    </p>
                  </div>
                </div>

                <div className="text-right text-xs text-slate-600 leading-tight">
                  <p className="font-bold text-slate-900">{info.phone}</p>
                  <p>Email: {info.email}</p>
                  <p>Web: {info.website}</p>
                </div>
              </div>

              {/* Title Banner */}
              <div className="mt-4 pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  {info.reportHeaderNote}
                </span>
                <span className="bg-slate-900 text-white text-xs font-bold px-3 py-1 rounded tracking-wider uppercase">
                  FINAL LABORATORY REPORT
                </span>
              </div>
            </div>

            {/* 2. PATIENT INFORMATION CARD */}
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-4 text-xs">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500">Lab No. / Patient ID</p>
                <p className="font-mono font-bold text-blue-950 text-sm">{patient.labNo}</p>
              </div>

              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500">Patient Name</p>
                <p className="font-bold text-slate-900 text-sm">{patient.patientName}</p>
              </div>

              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500">Age / Gender</p>
                <p className="font-semibold text-slate-800">
                  {patient.age} {patient.ageUnit} / {patient.gender}
                </p>
              </div>

              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500">Report Date</p>
                <p className="font-semibold text-slate-800">{patient.visitDate}</p>
              </div>

              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500">Phone Number</p>
                <p className="font-semibold text-slate-800">{patient.phone || 'N/A'}</p>
              </div>

              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500">Referred By</p>
                <p className="font-semibold text-slate-800">{patient.referredBy || 'Self / Walk-in'}</p>
              </div>

              <div className="col-span-2">
                <p className="text-[10px] uppercase font-bold text-slate-500">Address</p>
                <p className="font-medium text-slate-700 truncate">{patient.address || 'N/A'}</p>
              </div>
            </div>

            {/* 3. TEST RESULTS TABLES */}
            <div className="space-y-6 min-h-[350px]">
              {results.map((testResult, idx) => (
                <div key={testResult.testId || idx} className="print-page-break">
                  
                  {/* Test Category Header */}
                  <div className="bg-slate-900 text-white px-3 py-1.5 rounded-t-lg flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                    <span>{testResult.testName}</span>
                    <span className="text-[10px] font-normal text-slate-300">
                      Sample: {testResult.sampleType || 'Blood'}
                    </span>
                  </div>

                  {/* Results Table */}
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 text-left">
                        <th className="p-2 border-r border-slate-300 w-5/12">TEST PARAMETER</th>
                        <th className="p-2 border-r border-slate-300 w-2/12">RESULT</th>
                        <th className="p-2 border-r border-slate-300 w-2/12">UNIT</th>
                        <th className="p-2 border-r border-slate-300 w-2/12">REFERENCE RANGE</th>
                        <th className="p-2 w-1/12 text-center">STATUS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {testResult.parameterResults.map((param, pIdx) => {
                        const isAbnormal = param.status === 'High' || param.status === 'Low' || param.status === 'Critical';
                        const isCritical = param.status === 'Critical';

                        return (
                          <tr key={param.parameterId || pIdx} className={isCritical ? 'bg-red-50' : isAbnormal ? 'bg-amber-50/50' : ''}>
                            <td className="p-2 font-medium text-slate-900 border-r border-slate-300">
                              {param.parameterName}
                            </td>
                            <td className={`p-2 font-bold border-r border-slate-300 ${isCritical ? 'text-red-700' : isAbnormal ? 'text-amber-800' : 'text-slate-900'}`}>
                              {param.resultValue} {isAbnormal ? '*' : ''}
                            </td>
                            <td className="p-2 text-slate-600 border-r border-slate-300">
                              {param.unit || '—'}
                            </td>
                            <td className="p-2 text-slate-600 border-r border-slate-300 font-mono text-[11px]">
                              {param.referenceRange || '—'}
                            </td>
                            <td className="p-2 text-center font-bold text-[10px]">
                              {param.status === 'Normal' && (
                                <span className="text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded uppercase">Normal</span>
                              )}
                              {param.status === 'High' && (
                                <span className="text-amber-800 bg-amber-200 px-1.5 py-0.5 rounded uppercase">High</span>
                              )}
                              {param.status === 'Low' && (
                                <span className="text-amber-800 bg-amber-200 px-1.5 py-0.5 rounded uppercase">Low</span>
                              )}
                              {param.status === 'Critical' && (
                                <span className="text-red-800 bg-red-200 px-1.5 py-0.5 rounded uppercase animate-pulse">Critical</span>
                              )}
                              {param.status === 'N/A' && (
                                <span className="text-slate-500">—</span>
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

            {/* 4. FOOTER & AUTHORIZED SIGNATURES */}
            <div className="mt-12 pt-6 border-t-2 border-slate-300 print-page-break">
              
              <div className="grid grid-cols-3 gap-6 text-center text-xs mb-8">
                <div>
                  <div className="h-12 flex items-end justify-center mb-1">
                    <span className="font-serif italic text-slate-400 text-sm">Signed Electronically</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <p className="font-bold text-slate-900">{info.technicianName || 'Lab Technician'}</p>
                    <p className="text-[10px] text-slate-500">{info.labName}</p>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center">
                  <div className="w-16 h-16 border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center bg-slate-50 mb-1">
                    <ShieldCheck className="w-8 h-8 text-blue-900/40" />
                  </div>
                  <p className="text-[9px] font-mono text-slate-400">VERIFIED REPORT</p>
                </div>

                <div>
                  <div className="h-12 flex items-end justify-center mb-1">
                    <span className="font-serif italic text-slate-400 text-sm">{info.pathologistName}</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <p className="font-bold text-slate-900">{info.pathologistName}</p>
                    <p className="text-[10px] text-slate-500">{info.pathologistTitle}</p>
                  </div>
                </div>
              </div>

              {/* Legal Disclaimer */}
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[10px] text-slate-500 text-center leading-tight">
                <p className="font-semibold text-slate-700">Note & Disclaimer:</p>
                <p>{info.disclaimerText}</p>
              </div>

              <div className="mt-3 flex justify-between items-center text-[10px] text-slate-400 border-t border-slate-100 pt-2">
                <span>{info.labName} • Computer Generated Diagnostic Report</span>
                <span>Page 1 of 1</span>
              </div>

            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
