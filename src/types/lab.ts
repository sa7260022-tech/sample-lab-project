export type Gender = 'Male' | 'Female' | 'Other';
export type AgeUnit = 'Years' | 'Months';

export type TestCategory = 
  | 'All Tests'
  | 'Hematology'
  | 'Biochemistry'
  | 'Serology'
  | 'Urine'
  | 'Microbiology'
  | 'Immunology'
  | 'Others';

export type ResultType = 'numeric' | 'dropdown' | 'text';

export type ResultStatus = 'Normal' | 'Low' | 'High' | 'Critical' | 'N/A';

export interface Doctor {
  id: number;
  name: string;
}

export interface Patient {
  id: string;
  labNo: string;
  patientName: string;
  age: number;
  ageUnit: AgeUnit;
  gender: Gender;
  phone: string;
  address: string;
  referredBy: string;
  visitDate: string;
  createdAt: string;
}

export interface TestParameter {
  id: string;
  testId: string;
  parameterName: string;
  resultType: ResultType;
  unit: string;
  referenceRange: string;
  maleReference?: string;
  femaleReference?: string;
  childReference?: string;
  criticalLow?: number;
  criticalHigh?: number;
  normalLow?: number;
  normalHigh?: number;
  optionsJson?: string[]; // For dropdown types e.g. ["Negative", "Positive"]
  displayOrder: number;
}

export interface LabTest {
  id: string;
  testName: string;
  category: TestCategory;
  sampleType: string;
  active: boolean;
  parameters: TestParameter[];
}

export interface ParameterResultInput {
  parameterId: string;
  parameterName: string;
  resultValue: string;
  unit: string;
  referenceRange: string;
  status: ResultStatus;
}

export interface TestResultEntry {
  testId: string;
  testName: string;
  category: string;
  sampleType: string;
  parameterResults: ParameterResultInput[];
}

export interface SavedVisitRecord {
  id: string;
  patient: Patient;
  selectedTests: LabTest[];
  results: TestResultEntry[];
  savedAt: string;
}

export interface LabInfo {
  labName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  licenseNo: string;
  pathologistName: string;
  pathologistTitle: string;
  technicianName: string;
  reportHeaderNote: string;
  disclaimerText: string;
}

export const DEFAULT_LAB_INFO: LabInfo = {
  labName: 'Medix Diagnostic Lab',
  tagline: 'Accurate Results, Better Health',
  phone: '+92 300 1234567',
  email: 'info@medixlab.com',
  address: 'Main Boulevard, Medical City, Phase 5',
  website: 'www.medixlab.com',
  licenseNo: 'MDL-88492',
  pathologistName: 'Dr. Tariq Mahmood',
  pathologistTitle: 'MBBS, FCPS (Pathology)',
  technicianName: 'Lab Technician',
  reportHeaderNote: 'ISO 9001:2015 CERTIFIED DIAGNOSTIC LABORATORY',
  disclaimerText:
    '1. Test results relate only to the submitted sample. 2. Please correlate laboratory findings with clinical symptoms. 3. Result values marked with an asterisk (*) fall outside normal reference limits.',
};

export interface DbBackupSnapshot {
  id: string;
  name: string;
  timestamp: string;
  sizeKb: number;
  patientsCount: number;
  visitsCount: number;
  dataBase64: string;
}

