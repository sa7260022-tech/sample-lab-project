import React, { useState, useEffect } from 'react';
import {
  User,
  Phone,
  MapPin,
  Search,
  RotateCcw,
  ArrowRight,
  X,
  FlaskConical,
  AlertCircle,
  Check,
  Stethoscope,
  Edit3
} from 'lucide-react';
import type { Patient, LabTest, TestCategory, Gender, AgeUnit, Doctor } from '../types/lab';
import { getDoctorsList, addDoctor, generateNextLabNo } from '../db/database';

interface Page1Props {
  patient: Patient;
  setPatient: React.Dispatch<React.SetStateAction<Patient>>;
  selectedTests: LabTest[];
  setSelectedTests: React.Dispatch<React.SetStateAction<LabTest[]>>;
  availableTests: LabTest[];
  onNext: () => void;
  onOpenTestManager: () => void;
  onEditTest?: (testId: string) => void;
}

export const Page1PatientTestSelection: React.FC<Page1Props> = ({
  patient,
  setPatient,
  selectedTests,
  setSelectedTests,
  availableTests,
  onNext,
  onOpenTestManager,
  onEditTest,
}) => {
  const [activeCategory, setActiveCategory] = useState<TestCategory>('All Tests');
  const [searchQuery, setSearchQuery] = useState('');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [newDoctorName, setNewDoctorName] = useState('');
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);

  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    loadDoctors();
    if (!patient.labNo) {
      autoGenerateLabNo();
    }
  }, []);

  const autoGenerateLabNo = async () => {
    const nextLabNo = await generateNextLabNo();
    setPatient((prev) => ({ ...prev, labNo: nextLabNo }));
  };

  const loadDoctors = async () => {
    const list = await getDoctorsList();
    setDoctors(list);
  };

  const handleAddNewDoctor = async () => {
    if (!newDoctorName.trim()) return;
    const added = await addDoctor(newDoctorName.trim());
    setDoctors((prev) => [...prev, added]);
    setPatient((prev) => ({ ...prev, referredBy: added.name }));
    setNewDoctorName('');
    setIsAddingDoctor(false);
  };

  // Filter available tests
  const filteredTests = availableTests.filter((test) => {
    const matchesCategory =
      activeCategory === 'All Tests' || test.category === activeCategory;
    const matchesSearch =
      test.testName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories: TestCategory[] = [
    'All Tests',
    'Hematology',
    'Biochemistry',
    'Serology',
    'Urine',
    'Microbiology',
    'Immunology',
    'Others',
  ];

  const toggleTestSelection = (test: LabTest) => {
    const exists = selectedTests.some((t) => t.id === test.id);
    if (exists) {
      setSelectedTests(selectedTests.filter((t) => t.id !== test.id));
    } else {
      setSelectedTests([...selectedTests, test]);
    }
  };

  const removeSelectedTest = (testId: string) => {
    setSelectedTests(selectedTests.filter((t) => t.id !== testId));
  };

  const handleClearAllTests = () => {
    if (selectedTests.length === 0) return;
    if (window.confirm('Are you sure you want to clear all selected tests?')) {
      setSelectedTests([]);
    }
  };

  const handleResetForm = async () => {
    if (window.confirm('Are you sure you want to reset the current patient form?')) {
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
      setValidationErrors({});
    }
  };

  const handleNextSubmit = () => {
    const errors: { [key: string]: string } = {};

    if (!patient.patientName.trim()) {
      errors.patientName = 'Patient Name is required';
    }
    if (!patient.age || patient.age <= 0) {
      errors.age = 'Valid Age is required';
    }
    if (!patient.gender) {
      errors.gender = 'Please select Gender';
    }
    if (selectedTests.length === 0) {
      errors.tests = 'Please select at least one laboratory test';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    onNext();
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Page Title Header */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-md">
              1
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Patient & Test Selection
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 ml-9">
            Enter patient details and select the required laboratory tests
          </p>
        </div>

        <button
          onClick={onOpenTestManager}
          className="self-stretch md:self-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs border border-slate-300 flex items-center justify-center space-x-2 transition"
        >
          <FlaskConical className="w-4 h-4 text-blue-600" />
          <span>+ Add Custom Test</span>
        </button>
      </div>

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: PATIENT DETAILS CARD (Lg: 5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <User className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">Patient Details</h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Step 1 of 2
            </span>
          </div>

          <div className="space-y-4">
            {/* Lab No / Patient ID */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Lab No. / Patient ID
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={patient.labNo}
                  onChange={(e) => setPatient({ ...patient, labNo: e.target.value })}
                  placeholder="Enter Lab No. / Patient ID (e.g. MDL-250517-001)"
                  className="w-full pl-3 pr-20 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-bold text-blue-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
                <button
                  type="button"
                  onClick={autoGenerateLabNo}
                  className="absolute right-2 top-2 text-[10px] bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold px-2 py-1 rounded-lg transition"
                >
                  Auto-Gen
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Unique identifier generated for this visit.</p>
            </div>

            {/* Patient Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Patient Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={patient.patientName}
                onChange={(e) => setPatient({ ...patient, patientName: e.target.value })}
                placeholder="Enter Patient Full Name"
                className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition ${
                  validationErrors.patientName ? 'border-red-500 bg-red-50/50' : 'border-slate-300'
                }`}
              />
              {validationErrors.patientName && (
                <p className="text-xs text-red-600 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{validationErrors.patientName}</span>
                </p>
              )}
            </div>

            {/* Date & Age Grid */}
            <div className="grid grid-cols-2 gap-3">
              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={patient.visitDate}
                    onChange={(e) => setPatient({ ...patient, visitDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Age */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Age <span className="text-red-500">*</span>
                </label>
                <div className="flex">
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={patient.age}
                    onChange={(e) => setPatient({ ...patient, age: parseInt(e.target.value, 10) || 0 })}
                    className={`w-full px-3 py-2 border rounded-l-xl text-sm focus:ring-2 focus:ring-blue-500 ${
                      validationErrors.age ? 'border-red-500 bg-red-50' : 'border-slate-300'
                    }`}
                  />
                  <select
                    value={patient.ageUnit}
                    onChange={(e) => setPatient({ ...patient, ageUnit: e.target.value as AgeUnit })}
                    className="bg-slate-100 border border-l-0 border-slate-300 rounded-r-xl text-xs font-semibold px-2 text-slate-700 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Years">Years</option>
                    <option value="Months">Months</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Gender Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Gender <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['Male', 'Female', 'Other'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setPatient({ ...patient, gender: g })}
                    className={`py-2 rounded-xl text-xs font-bold transition border ${
                      patient.gender === g
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              {validationErrors.gender && (
                <p className="text-xs text-red-600 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{validationErrors.gender}</span>
                </p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={patient.phone}
                  onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                  placeholder="Enter Phone Number (e.g. 0300-1234567)"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Referred By */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Referred By
                </label>
                <button
                  type="button"
                  onClick={() => setIsAddingDoctor(!isAddingDoctor)}
                  className="text-[11px] font-semibold text-blue-600 hover:underline"
                >
                  {isAddingDoctor ? 'Cancel' : '+ New Doctor'}
                </button>
              </div>

              {isAddingDoctor ? (
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newDoctorName}
                    onChange={(e) => setNewDoctorName(e.target.value)}
                    placeholder="Dr. Full Name"
                    className="w-full px-3 py-2 border border-blue-300 rounded-xl text-xs bg-blue-50/40"
                  />
                  <button
                    type="button"
                    onClick={handleAddNewDoctor}
                    className="px-3 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Stethoscope className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <select
                    value={patient.referredBy}
                    onChange={(e) => setPatient({ ...patient, referredBy: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="">Select Doctor Name</option>
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.name}>
                        {doc.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Address
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <textarea
                  rows={2}
                  value={patient.address}
                  onChange={(e) => setPatient({ ...patient, address: e.target.value })}
                  placeholder="Enter Address"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: AVAILABLE & SELECTED TESTS (Lg: 7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* AVAILABLE TESTS CARD */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <FlaskConical className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">Available Tests</h3>
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search test name..."
                  className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Category Tabs */}
            <div className="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-thin">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    activeCategory === cat
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Test Selection Grid / Checkbox list */}
            <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
              {filteredTests.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No tests found matching search criteria.
                </p>
              ) : (
                filteredTests.map((test) => {
                  const isSelected = selectedTests.some((t) => t.id === test.id);

                  return (
                    <div
                      key={test.id}
                      onClick={() => toggleTestSelection(test)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-blue-50/80 border-blue-400 ring-1 ring-blue-400'
                          : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                            isSelected
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{test.testName}</p>
                          <p className="text-[11px] text-slate-500">
                            <span className="font-semibold text-slate-600">{test.category}</span> • Sample: {test.sampleType} ({test.parameters.length} Param)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {onEditTest && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTest(test.id);
                            }}
                            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-100/60 rounded-md transition"
                            title="Edit Test Parameters"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span className="text-[11px] text-blue-700 font-semibold px-2 py-0.5 bg-blue-100/60 rounded">
                          {test.parameters.length} {test.parameters.length === 1 ? 'Param' : 'Params'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* SELECTED TESTS CARD */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-base">
                  Selected Tests ({selectedTests.length})
                </h3>
              </div>
              {selectedTests.length > 0 && (
                <button
                  onClick={handleClearAllTests}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {validationErrors.tests && (
              <p className="text-xs text-red-600 flex items-center space-x-1 bg-red-50 p-2 rounded-lg border border-red-200">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{validationErrors.tests}</span>
              </p>
            )}

            {selectedTests.length === 0 ? (
              <div className="text-center py-6 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                <p className="text-xs">No tests selected yet.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Select tests from the Available Tests list above.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selectedTests.map((t) => (
                  <span
                    key={t.id}
                    className="inline-flex items-center space-x-1.5 bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-xl shadow-sm animate-in zoom-in-95"
                  >
                    <span>{t.testName}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSelectedTest(t.id);
                      }}
                      className="hover:bg-blue-700 p-0.5 rounded-full text-blue-100 hover:text-white transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* PAGE 1 ACTION BUTTONS */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between sticky bottom-4 z-20">
        <button
          onClick={handleResetForm}
          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center space-x-2 transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Form</span>
        </button>

        <button
          onClick={handleNextSubmit}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center space-x-2 transition transform active:scale-95"
        >
          <span>Next → Enter Results</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};
