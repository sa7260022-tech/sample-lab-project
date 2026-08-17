import React, { useState, useEffect } from 'react';
import { X, Search, FileText, Calendar, User, Printer } from 'lucide-react';
import type { SavedVisitRecord } from '../types/lab';
import { getAllSavedVisits } from '../db/database';

interface SavedReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRecord: (record: SavedVisitRecord) => void;
}

export const SavedReportsModal: React.FC<SavedReportsModalProps> = ({
  isOpen,
  onClose,
  onSelectRecord,
}) => {
  const [records, setRecords] = useState<SavedVisitRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadRecords();
    }
  }, [isOpen]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await getAllSavedVisits();
      setRecords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const filtered = records.filter(
    (r) =>
      r.patient.patientName.toLowerCase().includes(search.toLowerCase()) ||
      r.patient.labNo.toLowerCase().includes(search.toLowerCase()) ||
      (r.patient.phone && r.patient.phone.includes(search))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-8 animate-in fade-in zoom-in-95 flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-2.5">
            <FileText className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-lg font-bold">Saved Laboratory Reports</h2>
              <p className="text-xs text-slate-400">Records stored permanently in local SQLite database</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex-shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Patient Name, Lab No. (e.g. MDL-250517-001) or Phone..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>
        </div>

        {/* Body List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {loading ? (
            <div className="text-center py-12 text-slate-500">Loading saved reports from SQLite database...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <FileText className="w-12 h-12 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
              <p className="font-semibold text-slate-600">No report records found</p>
              <p className="text-xs mt-1">Saved reports will automatically appear here.</p>
            </div>
          ) : (
            filtered.map((rec) => (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md p-4 rounded-xl flex items-center justify-between transition group"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-3">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                      {rec.patient.labNo}
                    </span>
                    <h3 className="font-semibold text-slate-900 text-sm">{rec.patient.patientName}</h3>
                    <span className="text-xs text-slate-500">
                      ({rec.patient.age} {rec.patient.ageUnit} / {rec.patient.gender})
                    </span>
                  </div>

                  <div className="flex items-center space-x-4 text-xs text-slate-500">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{rec.patient.visitDate}</span>
                    </div>
                    {rec.patient.referredBy && (
                      <div className="flex items-center space-x-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>Ref: {rec.patient.referredBy}</span>
                      </div>
                    )}
                    <span className="text-slate-400">
                      {rec.selectedTests.length} Test(s)
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-1">
                    {rec.selectedTests.map((t) => (
                      <span
                        key={t.id}
                        className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 font-medium"
                      >
                        {t.testName}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => {
                      onSelectRecord(rec);
                      onClose();
                    }}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center space-x-1.5 transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Load & Print</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center flex-shrink-0 text-xs text-slate-500">
          <span>Total Saved Reports: {filtered.length}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-lg transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
