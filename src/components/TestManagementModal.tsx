import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  CheckCircle2,
  FlaskConical,
  Search,
  Edit3,
  Power,
  ChevronDown,
  ChevronUp,
  Settings2,
  ArrowLeft
} from 'lucide-react';
import type { LabTest, TestCategory, ResultType, TestParameter } from '../types/lab';
import {
  getAllLabTests,
  addCustomTest,
  updateLabTest,
  deleteLabTest,
  toggleTestActive
} from '../db/database';

interface TestManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTestAdded: () => void;
  initialEditTestId?: string | null;
}

export const TestManagementModal: React.FC<TestManagementModalProps> = ({
  isOpen,
  onClose,
  onTestAdded,
  initialEditTestId = null,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'edit' | 'create'>('list');
  const [allTests, setAllTests] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TestCategory>('All Tests');

  // Edit / Create Form State
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [testName, setTestName] = useState('');
  const [category, setCategory] = useState<TestCategory>('Hematology');
  const [sampleType, setSampleType] = useState('Serum');
  const [isActive, setIsActive] = useState(true);
  const [parameters, setParameters] = useState<
    {
      id?: string;
      parameterName: string;
      resultType: ResultType;
      unit: string;
      referenceRange: string;
      maleReference: string;
      femaleReference: string;
      childReference: string;
      criticalLow: string;
      criticalHigh: string;
      normalLow: string;
      normalHigh: string;
      options: string;
      expanded: boolean;
    }[]
  >([]);

  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadCatalog();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && initialEditTestId && allTests.length > 0) {
      const target = allTests.find((t) => t.id === initialEditTestId);
      if (target) {
        startEditingTest(target);
      }
    }
  }, [initialEditTestId, allTests, isOpen]);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const tests = await getAllLabTests(true); // include inactive
      setAllTests(tests);
    } catch (err) {
      console.error('Failed to load tests catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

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

  const filteredTests = allTests.filter((t) => {
    const matchesCategory =
      selectedCategory === 'All Tests' || t.category === selectedCategory;
    const matchesSearch =
      t.testName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.parameters.some((p) =>
        p.parameterName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    return matchesCategory && matchesSearch;
  });

  const startCreateNewTest = () => {
    setEditingTestId(null);
    setTestName('');
    setCategory('Hematology');
    setSampleType('Serum');
    setIsActive(true);
    setParameters([
      {
        parameterName: '',
        resultType: 'numeric',
        unit: '',
        referenceRange: '',
        maleReference: '',
        femaleReference: '',
        childReference: '',
        criticalLow: '',
        criticalHigh: '',
        normalLow: '',
        normalHigh: '',
        options: '',
        expanded: false,
      },
    ]);
    setViewMode('create');
  };

  const startEditingTest = (test: LabTest) => {
    setEditingTestId(test.id);
    setTestName(test.testName);
    setCategory(test.category);
    setSampleType(test.sampleType);
    setIsActive(test.active);
    setParameters(
      test.parameters.map((p) => ({
        id: p.id,
        parameterName: p.parameterName,
        resultType: p.resultType,
        unit: p.unit || '',
        referenceRange: p.referenceRange || '',
        maleReference: p.maleReference || '',
        femaleReference: p.femaleReference || '',
        childReference: p.childReference || '',
        criticalLow: p.criticalLow !== undefined ? String(p.criticalLow) : '',
        criticalHigh: p.criticalHigh !== undefined ? String(p.criticalHigh) : '',
        normalLow: p.normalLow !== undefined ? String(p.normalLow) : '',
        normalHigh: p.normalHigh !== undefined ? String(p.normalHigh) : '',
        options: p.optionsJson ? p.optionsJson.join(', ') : '',
        expanded: false,
      }))
    );
    setViewMode('edit');
  };

  const handleToggleActive = async (test: LabTest, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await toggleTestActive(test.id, !test.active);
      await loadCatalog();
      onTestAdded();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTest = async (testId: string) => {
    try {
      await deleteLabTest(testId);
      setDeleteConfirmId(null);
      await loadCatalog();
      onTestAdded();
    } catch (err) {
      console.error(err);
      alert('Failed to delete test.');
    }
  };

  const handleAddParamRow = () => {
    setParameters([
      ...parameters,
      {
        parameterName: '',
        resultType: 'numeric',
        unit: '',
        referenceRange: '',
        maleReference: '',
        femaleReference: '',
        childReference: '',
        criticalLow: '',
        criticalHigh: '',
        normalLow: '',
        normalHigh: '',
        options: '',
        expanded: false,
      },
    ]);
  };

  const handleRemoveParamRow = (index: number) => {
    if (parameters.length === 1) return;
    setParameters(parameters.filter((_, idx) => idx !== index));
  };

  const handleParamChange = (index: number, field: string, value: any) => {
    const updated = [...parameters];
    updated[index] = { ...updated[index], [field]: value };
    setParameters(updated);
  };

  const toggleParamExpanded = (index: number) => {
    const updated = [...parameters];
    updated[index].expanded = !updated[index].expanded;
    setParameters(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName.trim()) {
      alert('Please enter a test name');
      return;
    }

    const validParams = parameters.filter((p) => p.parameterName.trim().length > 0);
    if (validParams.length === 0) {
      alert('Please add at least one valid parameter for this test.');
      return;
    }

    setSaving(true);
    try {
      const testId = editingTestId || `test-custom-${Date.now()}`;

      const preparedParams: TestParameter[] = validParams.map((p, idx) => ({
        id: p.id || `param-${testId}-${Date.now()}-${idx}`,
        testId: testId,
        parameterName: p.parameterName.trim(),
        resultType: p.resultType,
        unit: p.unit.trim(),
        referenceRange: p.referenceRange.trim(),
        maleReference: p.maleReference.trim() || undefined,
        femaleReference: p.femaleReference.trim() || undefined,
        childReference: p.childReference.trim() || undefined,
        criticalLow: p.criticalLow.trim() ? parseFloat(p.criticalLow) : undefined,
        criticalHigh: p.criticalHigh.trim() ? parseFloat(p.criticalHigh) : undefined,
        normalLow: p.normalLow.trim() ? parseFloat(p.normalLow) : undefined,
        normalHigh: p.normalHigh.trim() ? parseFloat(p.normalHigh) : undefined,
        optionsJson:
          p.resultType === 'dropdown' && p.options.trim()
            ? p.options.split(',').map((o) => o.trim())
            : undefined,
        displayOrder: idx + 1,
      }));

      const testData: LabTest = {
        id: testId,
        testName: testName.trim(),
        category,
        sampleType: sampleType.trim() || 'Serum',
        active: isActive,
        parameters: preparedParams,
      };

      if (editingTestId) {
        await updateLabTest(testData);
      } else {
        await addCustomTest(testData);
      }

      await loadCatalog();
      onTestAdded();
      setViewMode('list');
    } catch (err) {
      console.error('Failed to save test:', err);
      alert('Failed to save test.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-6 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            {viewMode !== 'list' && (
              <button
                onClick={() => setViewMode('list')}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="w-9 h-9 rounded-lg bg-blue-600/30 border border-blue-500/40 flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                {viewMode === 'list' && 'Laboratory Test Catalogue & Parameter Manager'}
                {viewMode === 'create' && 'Add New Diagnostic Test'}
                {viewMode === 'edit' && `Edit Test — ${testName}`}
              </h2>
              <p className="text-xs text-slate-400">
                {viewMode === 'list' && 'Manage diagnostic test definitions, active status, units & reference ranges'}
                {viewMode !== 'list' && 'Configure test metadata, parameters, units, reference limits, and status'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {viewMode === 'list' && (
              <button
                onClick={startCreateNewTest}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md flex items-center space-x-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Test</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Mode: CATALOG LIST */}
        {viewMode === 'list' && (
          <div className="p-6 flex-1 overflow-y-auto flex flex-col space-y-4">
            
            {/* Search & Category Filter */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search test or parameter..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition ${
                      selectedCategory === cat
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Test Cards List */}
            {loading ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                Loading test catalog...
              </div>
            ) : filteredTests.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <FlaskConical className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-medium">No tests found matching your criteria</p>
                <p className="text-xs text-slate-400">Try adjusting your search or add a new test.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredTests.map((test) => (
                  <div
                    key={test.id}
                    className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                      test.active
                        ? 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-md'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center space-x-2">
                            <h3 className="font-bold text-sm text-slate-900">{test.testName}</h3>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                test.active
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {test.active ? 'Active' : 'Disabled'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Category: <span className="font-medium text-slate-700">{test.category}</span> • Sample: <span className="font-medium text-slate-700">{test.sampleType}</span>
                          </p>
                        </div>
                      </div>

                      {/* Parameter Preview */}
                      <div className="mt-2 pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          Parameters ({test.parameters.length}):
                        </p>
                        <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                          {test.parameters.map((p) => (
                            <span
                              key={p.id}
                              className="bg-slate-100 text-slate-700 border border-slate-200 text-[11px] px-2 py-0.5 rounded"
                            >
                              {p.parameterName} {p.unit ? `(${p.unit})` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Actions Bar */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <button
                        onClick={(e) => handleToggleActive(test, e)}
                        className={`flex items-center space-x-1 font-medium ${
                          test.active
                            ? 'text-slate-500 hover:text-amber-600'
                            : 'text-emerald-600 hover:text-emerald-700 font-semibold'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{test.active ? 'Disable' : 'Enable Test'}</span>
                      </button>

                      <div className="flex items-center space-x-2">
                        {deleteConfirmId === test.id ? (
                          <div className="flex items-center space-x-1.5 bg-red-50 p-1 rounded-lg border border-red-200">
                            <span className="text-[10px] font-bold text-red-700">Confirm delete?</span>
                            <button
                              onClick={() => handleDeleteTest(test.id)}
                              className="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded font-bold hover:bg-red-700"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="bg-slate-200 text-slate-700 text-[10px] px-1.5 py-0.5 rounded hover:bg-slate-300"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => setDeleteConfirmId(test.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Delete Test"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => startEditingTest(test)}
                              className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg flex items-center space-x-1 transition shadow-sm"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                              <span>Edit Parameters</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* View Mode: CREATE OR EDIT FORM */}
        {viewMode !== 'list' && (
          <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto space-y-6 text-xs text-slate-700">
            
            {/* Top Metadata Box */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                <Settings2 className="w-4 h-4 text-blue-600" />
                <span>Test Definition Settings</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Test Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    placeholder="e.g. Complete Blood Count (CBC)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TestCategory)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                  >
                    <option value="Hematology">Hematology</option>
                    <option value="Biochemistry">Biochemistry</option>
                    <option value="Serology">Serology</option>
                    <option value="Urine">Urine</option>
                    <option value="Microbiology">Microbiology</option>
                    <option value="Immunology">Immunology</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Sample Type
                  </label>
                  <input
                    type="text"
                    value={sampleType}
                    onChange={(e) => setSampleType(e.target.value)}
                    placeholder="e.g. Whole Blood, Serum"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2 border-t border-slate-200">
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <label htmlFor="isActiveCheck" className="text-xs font-semibold text-slate-800 cursor-pointer">
                  Test is active and visible in patient visit test selection
                </label>
              </div>
            </div>

            {/* Test Parameters Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Test Parameters & Reference Limits</h3>
                  <p className="text-[11px] text-slate-500">
                    Define test components, units, default reference ranges, and critical status thresholds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddParamRow}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-1 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Parameter Row</span>
                </button>
              </div>

              <div className="space-y-3">
                {parameters.map((param, index) => (
                  <div
                    key={index}
                    className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-sm"
                  >
                    {/* Basic Line */}
                    <div className="p-3 grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-4">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">
                          Parameter Name *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Hemoglobin"
                          value={param.parameterName}
                          onChange={(e) => handleParamChange(index, 'parameterName', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 bg-white font-semibold"
                          required
                        />
                      </div>

                      <div className="col-span-3">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">
                          Input Type
                        </label>
                        <select
                          value={param.resultType}
                          onChange={(e) => handleParamChange(index, 'resultType', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 bg-white font-medium"
                        >
                          <option value="numeric">Numeric (Standard)</option>
                          <option value="dropdown">Dropdown Options</option>
                          <option value="text">Free Text / Notes</option>
                        </select>
                      </div>

                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">
                          Unit
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. g/dL"
                          value={param.unit}
                          onChange={(e) => handleParamChange(index, 'unit', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">
                          Display Range
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 13.5 - 17.5"
                          value={param.referenceRange}
                          onChange={(e) => handleParamChange(index, 'referenceRange', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>

                      <div className="col-span-1 flex items-center justify-end space-x-1 pt-4">
                        <button
                          type="button"
                          onClick={() => toggleParamExpanded(index)}
                          className={`p-1.5 rounded-lg border transition ${
                            param.expanded
                              ? 'bg-blue-100 text-blue-800 border-blue-300'
                              : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-100'
                          }`}
                          title="Toggle Detailed Limits"
                        >
                          {param.expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveParamRow(index)}
                          disabled={parameters.length === 1}
                          className="text-slate-400 hover:text-red-600 disabled:opacity-30 p-1.5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Dropdown Options Input */}
                      {param.resultType === 'dropdown' && (
                        <div className="col-span-12 mt-1 bg-blue-50/60 p-2 rounded-lg border border-blue-200">
                          <label className="block text-[10px] font-bold text-blue-900 uppercase mb-1">
                            Dropdown Options (Comma Separated):
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Negative, Positive, Trace, Reactive"
                            value={param.options}
                            onChange={(e) => handleParamChange(index, 'options', e.target.value)}
                            className="w-full px-2.5 py-1 text-xs border border-blue-300 rounded bg-white text-slate-800"
                          />
                        </div>
                      )}
                    </div>

                    {/* Expanded Reference Limits & Gender Thresholds */}
                    {param.expanded && (
                      <div className="bg-slate-100/70 border-t border-slate-200 p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                        <div>
                          <label className="block text-slate-600 font-medium mb-0.5">Male Ref. Range</label>
                          <input
                            type="text"
                            placeholder="13.5 - 17.5"
                            value={param.maleReference}
                            onChange={(e) => handleParamChange(index, 'maleReference', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 font-medium mb-0.5">Female Ref. Range</label>
                          <input
                            type="text"
                            placeholder="12.0 - 15.5"
                            value={param.femaleReference}
                            onChange={(e) => handleParamChange(index, 'femaleReference', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 font-medium mb-0.5">Normal Low (Min)</label>
                          <input
                            type="number"
                            step="any"
                            placeholder="13.5"
                            value={param.normalLow}
                            onChange={(e) => handleParamChange(index, 'normalLow', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 font-medium mb-0.5">Normal High (Max)</label>
                          <input
                            type="number"
                            step="any"
                            placeholder="17.5"
                            value={param.normalHigh}
                            onChange={(e) => handleParamChange(index, 'normalHigh', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-red-600 font-bold mb-0.5">Critical Low (&lt;)</label>
                          <input
                            type="number"
                            step="any"
                            placeholder="e.g. 7.0"
                            value={param.criticalLow}
                            onChange={(e) => handleParamChange(index, 'criticalLow', e.target.value)}
                            className="w-full px-2 py-1 border border-red-200 text-red-900 rounded bg-red-50/50"
                          />
                        </div>
                        <div>
                          <label className="block text-red-600 font-bold mb-0.5">Critical High (&gt;)</label>
                          <input
                            type="number"
                            step="any"
                            placeholder="e.g. 20.0"
                            value={param.criticalHigh}
                            onChange={(e) => handleParamChange(index, 'criticalHigh', e.target.value)}
                            className="w-full px-2 py-1 border border-red-200 text-red-900 rounded bg-red-50/50"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Form Action Buttons */}
            <div className="border-t border-slate-200 pt-4 flex items-center justify-between flex-shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Back to List
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md shadow-blue-600/20 flex items-center space-x-1.5 disabled:opacity-50 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? 'Saving Changes...' : 'Save Test to Catalogue'}</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
