import initSqlJs from 'sql.js';
import type { Database } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { WASM_BASE64 } from './wasmBase64';
import type { LabTest, Doctor, Patient, SavedVisitRecord, TestResultEntry, LabInfo, DbBackupSnapshot } from '../types/lab';
import { DEFAULT_LAB_INFO } from '../types/lab';
import { INITIAL_DOCTORS, INITIAL_TESTS } from './seedData';

let dbInstance: Database | null = null;
const STORAGE_KEY = 'medix_diagnostic_lab_db_v1';

/**
 * Initializes the SQLite database engine (via WebAssembly sql.js).
 * Uses embedded Base64 WASM for 100% offline execution without network or server file dependencies.
 */
export async function initDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  try {
    const SQL = await initSqlJs({
      locateFile: () => WASM_BASE64,
    });

    const savedDbBase64 = localStorage.getItem(STORAGE_KEY);

    if (savedDbBase64) {
      try {
        const binaryArray = Uint8Array.from(atob(savedDbBase64), (c) => c.charCodeAt(0));
        dbInstance = new SQL.Database(binaryArray);
      } catch (err) {
        console.error('Failed to parse saved database binary, creating new DB', err);
        dbInstance = new SQL.Database();
      }
    } else {
      dbInstance = new SQL.Database();
    }

    createSchema(dbInstance);
    seedInitialData(dbInstance);
    persistDatabase(dbInstance);

    return dbInstance;
  } catch (error) {
    console.error('Error initializing embedded WASM database, trying Vite URL fallback:', error);
    try {
      const SQL = await initSqlJs({
        locateFile: () => sqlWasmUrl,
      });
      dbInstance = new SQL.Database();
      createSchema(dbInstance);
      seedInitialData(dbInstance);
      return dbInstance;
    } catch (e2) {
      console.error('Fatal database initialization error:', e2);
      throw e2;
    }
  }
}

function persistDatabase(db: Database) {
  try {
    const binary = db.export();
    let binaryString = '';
    const bytes = new Uint8Array(binary);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binaryString += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binaryString);
    localStorage.setItem(STORAGE_KEY, base64);
  } catch (e) {
    console.error('Failed to persist SQLite database binary', e);
  }
}

function createSchema(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      lab_no TEXT UNIQUE NOT NULL,
      patient_name TEXT NOT NULL,
      age INTEGER NOT NULL,
      age_unit TEXT NOT NULL,
      gender TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      referred_by TEXT,
      visit_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tests (
      id TEXT PRIMARY KEY,
      test_name TEXT NOT NULL,
      category TEXT NOT NULL,
      sample_type TEXT NOT NULL,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS test_parameters (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      parameter_name TEXT NOT NULL,
      result_type TEXT NOT NULL,
      unit TEXT,
      reference_range TEXT,
      male_reference TEXT,
      female_reference TEXT,
      child_reference TEXT,
      critical_low REAL,
      critical_high REAL,
      normal_low REAL,
      normal_high REAL,
      options_json TEXT,
      display_order INTEGER,
      FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS patient_visits (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      lab_no TEXT UNIQUE NOT NULL,
      visit_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS test_results (
      id TEXT PRIMARY KEY,
      visit_id TEXT NOT NULL,
      test_id TEXT NOT NULL,
      parameter_id TEXT NOT NULL,
      result_value TEXT,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (visit_id) REFERENCES patient_visits(id)
    );
  `);
}

function seedInitialData(db: Database) {
  // Sync doctors
  const stmtDoc = db.prepare('INSERT OR IGNORE INTO doctors (id, name) VALUES (?, ?)');
  INITIAL_DOCTORS.forEach((doc) => stmtDoc.run([doc.id, doc.name]));
  stmtDoc.free();

  // Sync tests and test parameters (INSERT OR IGNORE guarantees newly added tests are synced into database)
  const testStmt = db.prepare(
    'INSERT OR IGNORE INTO tests (id, test_name, category, sample_type, active) VALUES (?, ?, ?, ?, ?)'
  );
  const paramStmt = db.prepare(`
    INSERT OR IGNORE INTO test_parameters 
    (id, test_id, parameter_name, result_type, unit, reference_range, male_reference, female_reference, child_reference, critical_low, critical_high, normal_low, normal_high, options_json, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  INITIAL_TESTS.forEach((t) => {
    testStmt.run([t.id, t.testName, t.category, t.sampleType, t.active ? 1 : 0]);
    t.parameters.forEach((p) => {
      paramStmt.run([
        p.id,
        p.testId,
        p.parameterName,
        p.resultType,
        p.unit || '',
        p.referenceRange || '',
        p.maleReference || null,
        p.femaleReference || null,
        p.childReference || null,
        p.criticalLow !== undefined ? p.criticalLow : null,
        p.criticalHigh !== undefined ? p.criticalHigh : null,
        p.normalLow !== undefined ? p.normalLow : null,
        p.normalHigh !== undefined ? p.normalHigh : null,
        p.optionsJson ? JSON.stringify(p.optionsJson) : null,
        p.displayOrder || 1,
      ]);
    });
  });

  testStmt.free();
  paramStmt.free();
}

// ---------------- PUBLIC API METHODS ----------------

export async function getDoctorsList(): Promise<Doctor[]> {
  try {
    const db = await initDatabase();
    const res = db.exec('SELECT id, name FROM doctors ORDER BY id ASC');
    if (!res.length || !res[0].values.length) return INITIAL_DOCTORS;
    return res[0].values.map((row) => ({
      id: row[0] as number,
      name: row[1] as string,
    }));
  } catch (err) {
    console.error('Failed to load doctors list:', err);
    return INITIAL_DOCTORS;
  }
}

export async function addDoctor(name: string): Promise<Doctor> {
  const db = await initDatabase();
  db.run('INSERT OR IGNORE INTO doctors (name) VALUES (?)', [name]);
  persistDatabase(db);
  const res = db.exec('SELECT id FROM doctors WHERE name = ?', [name]);
  const id = res.length > 0 ? (res[0].values[0][0] as number) : Date.now();
  return { id, name };
}

export async function getAllLabTests(includeInactive = false): Promise<LabTest[]> {
  try {
    const db = await initDatabase();
    const query = includeInactive
      ? 'SELECT id, test_name, category, sample_type, active FROM tests ORDER BY test_name ASC'
      : 'SELECT id, test_name, category, sample_type, active FROM tests WHERE active = 1 ORDER BY test_name ASC';
    const testsRes = db.exec(query);

    if (!testsRes.length || !testsRes[0].values.length) {
      return INITIAL_TESTS;
    }

    const tests: LabTest[] = [];
    const testRows = testsRes[0].values;

    const paramStmt = db.prepare(
      'SELECT id, test_id, parameter_name, result_type, unit, reference_range, male_reference, female_reference, child_reference, critical_low, critical_high, normal_low, normal_high, options_json, display_order FROM test_parameters WHERE test_id = ? ORDER BY display_order ASC'
    );

    for (const tRow of testRows) {
      const testId = tRow[0] as string;
      paramStmt.bind([testId]);
      const parameters = [];

      while (paramStmt.step()) {
        const pRow = paramStmt.get();
        parameters.push({
          id: pRow[0] as string,
          testId: pRow[1] as string,
          parameterName: pRow[2] as string,
          resultType: pRow[3] as any,
          unit: (pRow[4] as string) || '',
          referenceRange: (pRow[5] as string) || '',
          maleReference: (pRow[6] as string) || undefined,
          femaleReference: (pRow[7] as string) || undefined,
          childReference: (pRow[8] as string) || undefined,
          criticalLow: pRow[9] !== null ? (pRow[9] as number) : undefined,
          criticalHigh: pRow[10] !== null ? (pRow[10] as number) : undefined,
          normalLow: pRow[11] !== null ? (pRow[11] as number) : undefined,
          normalHigh: pRow[12] !== null ? (pRow[12] as number) : undefined,
          optionsJson: pRow[13] ? JSON.parse(pRow[13] as string) : undefined,
          displayOrder: pRow[14] as number,
        });
      }
      paramStmt.reset();

      tests.push({
        id: testId,
        testName: tRow[1] as string,
        category: tRow[2] as any,
        sampleType: tRow[3] as string,
        active: (tRow[4] as number) === 1,
        parameters,
      });
    }

    paramStmt.free();

    return tests.length > 0 ? tests : INITIAL_TESTS;
  } catch (err) {
    console.error('Error fetching lab tests from database, using fallback:', err);
    return INITIAL_TESTS;
  }
}

export async function addCustomTest(test: LabTest): Promise<void> {
  const db = await initDatabase();
  db.run('INSERT INTO tests (id, test_name, category, sample_type, active) VALUES (?, ?, ?, ?, ?)', [
    test.id,
    test.testName,
    test.category,
    test.sampleType,
    test.active ? 1 : 0,
  ]);

  const pStmt = db.prepare(`
    INSERT INTO test_parameters 
    (id, test_id, parameter_name, result_type, unit, reference_range, male_reference, female_reference, child_reference, critical_low, critical_high, normal_low, normal_high, options_json, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  test.parameters.forEach((p, idx) => {
    pStmt.run([
      p.id,
      test.id,
      p.parameterName,
      p.resultType,
      p.unit || '',
      p.referenceRange || '',
      p.maleReference || null,
      p.femaleReference || null,
      p.childReference || null,
      p.criticalLow !== undefined ? p.criticalLow : null,
      p.criticalHigh !== undefined ? p.criticalHigh : null,
      p.normalLow !== undefined ? p.normalLow : null,
      p.normalHigh !== undefined ? p.normalHigh : null,
      p.optionsJson ? JSON.stringify(p.optionsJson) : null,
      idx + 1,
    ]);
  });
  pStmt.free();

  persistDatabase(db);
}

export async function generateNextLabNo(): Promise<string> {
  try {
    const db = await initDatabase();
    const today = new Date();
    const yy = String(today.getFullYear()).slice(-2);
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const datePrefix = `MDL-${yy}${mm}${dd}-`;

    const res = db.exec(
      `SELECT lab_no FROM patients WHERE lab_no LIKE '${datePrefix}%' ORDER BY lab_no DESC LIMIT 1`
    );
    if (!res.length || !res[0].values.length) {
      return `${datePrefix}001`;
    }

    const lastLabNo = res[0].values[0][0] as string;
    const parts = lastLabNo.split('-');
    const seq = parseInt(parts[parts.length - 1], 10);
    const nextSeq = isNaN(seq) ? 1 : seq + 1;
    return `${datePrefix}${String(nextSeq).padStart(3, '0')}`;
  } catch (err) {
    const today = new Date();
    const yy = String(today.getFullYear()).slice(-2);
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `MDL-${yy}${mm}${dd}-001`;
  }
}

export async function savePatientVisitRecord(
  patient: Patient,
  selectedTests: LabTest[],
  results: TestResultEntry[]
): Promise<SavedVisitRecord> {
  const db = await initDatabase();
  const visitId = `visit-${Date.now()}`;
  const nowStr = new Date().toISOString();

  db.run(
    `
    INSERT OR REPLACE INTO patients 
    (id, lab_no, patient_name, age, age_unit, gender, phone, address, referred_by, visit_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    [
      patient.id,
      patient.labNo,
      patient.patientName,
      patient.age,
      patient.ageUnit,
      patient.gender,
      patient.phone || '',
      patient.address || '',
      patient.referredBy || '',
      patient.visitDate,
      nowStr,
    ]
  );

  db.run(
    `
    INSERT OR REPLACE INTO patient_visits (id, patient_id, lab_no, visit_date, created_at)
    VALUES (?, ?, ?, ?, ?)
  `,
    [visitId, patient.id, patient.labNo, patient.visitDate, nowStr]
  );

  const resStmt = db.prepare(`
    INSERT INTO test_results (id, visit_id, test_id, parameter_id, result_value, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  results.forEach((tResult) => {
    tResult.parameterResults.forEach((pResult) => {
      resStmt.run([
        `res-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        visitId,
        tResult.testId,
        pResult.parameterId,
        pResult.resultValue,
        pResult.status,
        nowStr,
      ]);
    });
  });
  resStmt.free();

  persistDatabase(db);

  return {
    id: visitId,
    patient,
    selectedTests,
    results,
    savedAt: nowStr,
  };
}

export async function getAllSavedVisits(): Promise<SavedVisitRecord[]> {
  try {
    const db = await initDatabase();
    const visitsRes = db.exec(`
      SELECT v.id, v.visit_date, v.created_at, p.id, p.lab_no, p.patient_name, p.age, p.age_unit, p.gender, p.phone, p.address, p.referred_by
      FROM patient_visits v
      JOIN patients p ON v.patient_id = p.id
      ORDER BY v.created_at DESC
    `);

    if (!visitsRes.length) return [];

    const records: SavedVisitRecord[] = [];
    const rows = visitsRes[0].values;

    for (const row of rows) {
      const visitId = row[0] as string;
      const patient: Patient = {
        id: row[3] as string,
        labNo: row[4] as string,
        patientName: row[5] as string,
        age: row[6] as number,
        ageUnit: row[7] as any,
        gender: row[8] as any,
        phone: row[9] as string,
        address: row[10] as string,
        referredBy: row[11] as string,
        visitDate: row[1] as string,
        createdAt: row[2] as string,
      };

      const resultsRes = db.exec(
        `
        SELECT tr.test_id, tr.parameter_id, tr.result_value, tr.status, tp.parameter_name, tp.unit, tp.reference_range, t.test_name, t.category, t.sample_type
        FROM test_results tr
        JOIN test_parameters tp ON tr.parameter_id = tp.id
        JOIN tests t ON tr.test_id = t.id
        WHERE tr.visit_id = ?
      `,
        [visitId]
      );

      const resultsMap: { [testId: string]: TestResultEntry } = {};
      const selectedTestsMap: { [testId: string]: LabTest } = {};

      if (resultsRes.length) {
        resultsRes[0].values.forEach((rRow) => {
          const testId = rRow[0] as string;
          const paramId = rRow[1] as string;
          const val = rRow[2] as string;
          const status = rRow[3] as any;
          const paramName = rRow[4] as string;
          const unit = rRow[5] as string;
          const refRange = rRow[6] as string;
          const testName = rRow[7] as string;
          const category = rRow[8] as any;
          const sampleType = rRow[9] as string;

          if (!resultsMap[testId]) {
            resultsMap[testId] = {
              testId,
              testName,
              category,
              sampleType,
              parameterResults: [],
            };
            selectedTestsMap[testId] = {
              id: testId,
              testName,
              category,
              sampleType,
              active: true,
              parameters: [],
            };
          }

          resultsMap[testId].parameterResults.push({
            parameterId: paramId,
            parameterName: paramName,
            resultValue: val,
            unit,
            referenceRange: refRange,
            status,
          });
        });
      }

      records.push({
        id: visitId,
        patient,
        selectedTests: Object.values(selectedTestsMap),
        results: Object.values(resultsMap),
        savedAt: row[2] as string,
      });
    }

    return records;
  } catch (err) {
    console.error('Failed to load saved visits:', err);
    return [];
  }
}

// ---------------- TEST CATALOG EDITING OPERATIONS ----------------

export async function updateLabTest(test: LabTest): Promise<void> {
  const db = await initDatabase();
  db.run('UPDATE tests SET test_name = ?, category = ?, sample_type = ?, active = ? WHERE id = ?', [
    test.testName,
    test.category,
    test.sampleType,
    test.active ? 1 : 0,
    test.id,
  ]);

  db.run('DELETE FROM test_parameters WHERE test_id = ?', [test.id]);

  const pStmt = db.prepare(`
    INSERT INTO test_parameters 
    (id, test_id, parameter_name, result_type, unit, reference_range, male_reference, female_reference, child_reference, critical_low, critical_high, normal_low, normal_high, options_json, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  test.parameters.forEach((p, idx) => {
    pStmt.run([
      p.id || `param-${test.id}-${idx}`,
      test.id,
      p.parameterName,
      p.resultType,
      p.unit || '',
      p.referenceRange || '',
      p.maleReference || null,
      p.femaleReference || null,
      p.childReference || null,
      p.criticalLow !== undefined && !isNaN(p.criticalLow) ? p.criticalLow : null,
      p.criticalHigh !== undefined && !isNaN(p.criticalHigh) ? p.criticalHigh : null,
      p.normalLow !== undefined && !isNaN(p.normalLow) ? p.normalLow : null,
      p.normalHigh !== undefined && !isNaN(p.normalHigh) ? p.normalHigh : null,
      p.optionsJson ? JSON.stringify(p.optionsJson) : null,
      p.displayOrder || idx + 1,
    ]);
  });
  pStmt.free();

  persistDatabase(db);
}

export async function deleteLabTest(testId: string): Promise<void> {
  const db = await initDatabase();
  db.run('DELETE FROM test_parameters WHERE test_id = ?', [testId]);
  db.run('DELETE FROM tests WHERE id = ?', [testId]);
  persistDatabase(db);
}

export async function toggleTestActive(testId: string, active: boolean): Promise<void> {
  const db = await initDatabase();
  db.run('UPDATE tests SET active = ? WHERE id = ?', [active ? 1 : 0, testId]);
  persistDatabase(db);
}

// ---------------- LAB INFORMATION MANAGEMENT ----------------



// ---------------- LAB INFORMATION & CREDENTIALS MANAGEMENT ----------------

const LAB_INFO_KEY = 'medix_diagnostic_lab_info_v1';
const CREDENTIALS_KEY = 'medix_custom_credentials_v1';

export interface CustomCredentials {
  username: string;
  password: string;
}

export const DEFAULT_CREDENTIALS: CustomCredentials = {
  username: 'admin',
  password: 'admin123',
};

export function getLabInfo(): LabInfo {
  try {
    const saved = localStorage.getItem(LAB_INFO_KEY);
    if (saved) {
      return { ...DEFAULT_LAB_INFO, ...JSON.parse(saved) };
    }
  } catch (err) {
    console.error('Failed to read lab info:', err);
  }
  return DEFAULT_LAB_INFO;
}

export function saveLabInfo(info: LabInfo): void {
  try {
    localStorage.setItem(LAB_INFO_KEY, JSON.stringify(info));
  } catch (err) {
    console.error('Failed to save lab info:', err);
  }
}

export function getCustomCredentials(): CustomCredentials {
  try {
    const saved = localStorage.getItem(CREDENTIALS_KEY);
    if (saved) {
      return { ...DEFAULT_CREDENTIALS, ...JSON.parse(saved) };
    }
  } catch (err) {
    console.error('Failed to read custom credentials:', err);
  }
  return DEFAULT_CREDENTIALS;
}

export function saveCustomCredentials(creds: CustomCredentials): void {
  try {
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(creds));
  } catch (err) {
    console.error('Failed to save custom credentials:', err);
  }
}

// ---------------- BACKUP & RESTORE SYSTEM ----------------

export async function exportDatabaseBinary(): Promise<Uint8Array> {
  const db = await initDatabase();
  return db.export();
}

export async function exportDatabaseJson(): Promise<string> {
  const doctors = await getDoctorsList();
  const tests = await getAllLabTests(true);
  const visits = await getAllSavedVisits();
  const labInfo = getLabInfo();

  const backupData = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    labInfo,
    doctors,
    tests,
    visits,
  };

  return JSON.stringify(backupData, null, 2);
}

export async function importDatabaseBinary(binaryArray: Uint8Array): Promise<void> {
  const SQL = await initSqlJs({
    locateFile: () => sqlWasmUrl,
  });
  dbInstance = new SQL.Database(binaryArray);
  createSchema(dbInstance);
  persistDatabase(dbInstance);
}

export async function importDatabaseJson(jsonStr: string): Promise<void> {
  const data = JSON.parse(jsonStr);
  if (data.labInfo) {
    saveLabInfo(data.labInfo);
  }

  const SQL = await initSqlJs({ locateFile: () => sqlWasmUrl });
  dbInstance = new SQL.Database();
  createSchema(dbInstance);

  if (Array.isArray(data.doctors)) {
    const stmtDoc = dbInstance.prepare('INSERT OR REPLACE INTO doctors (id, name) VALUES (?, ?)');
    data.doctors.forEach((d: Doctor) => stmtDoc.run([d.id, d.name]));
    stmtDoc.free();
  }

  if (Array.isArray(data.tests)) {
    for (const t of data.tests) {
      await updateLabTest(t);
    }
  }

  if (Array.isArray(data.visits)) {
    for (const v of data.visits) {
      if (v.patient && v.selectedTests && v.results) {
        await savePatientVisitRecord(v.patient, v.selectedTests, v.results);
      }
    }
  }

  persistDatabase(dbInstance);
}

const SNAPSHOTS_KEY = 'medix_lab_snapshots_gallery';

export async function getLocalSnapshots(): Promise<DbBackupSnapshot[]> {
  try {
    const saved = localStorage.getItem(SNAPSHOTS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (err) {
    return [];
  }
}

export async function createLocalSnapshot(customName?: string): Promise<DbBackupSnapshot> {
  const db = await initDatabase();
  const binary = db.export();
  let binaryString = '';
  const bytes = new Uint8Array(binary);
  for (let i = 0; i < bytes.length; i++) {
    binaryString += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binaryString);

  const stats = await getDatabaseStats();
  const snapshot: DbBackupSnapshot = {
    id: `snap-${Date.now()}`,
    name: customName || `Backup Snapshot ${new Date().toLocaleTimeString()} ${new Date().toLocaleDateString()}`,
    timestamp: new Date().toISOString(),
    sizeKb: Math.round(bytes.byteLength / 1024),
    patientsCount: stats.patientsCount,
    visitsCount: stats.visitsCount,
    dataBase64: base64,
  };

  const current = await getLocalSnapshots();
  const updated = [snapshot, ...current].slice(0, 10);
  localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated));
  return snapshot;
}

export async function restoreLocalSnapshot(snapshotId: string): Promise<void> {
  const snapshots = await getLocalSnapshots();
  const found = snapshots.find((s) => s.id === snapshotId);
  if (!found) throw new Error('Snapshot not found');

  const binaryArray = Uint8Array.from(atob(found.dataBase64), (c) => c.charCodeAt(0));
  await importDatabaseBinary(binaryArray);
}

export async function deleteLocalSnapshot(snapshotId: string): Promise<void> {
  const snapshots = await getLocalSnapshots();
  const updated = snapshots.filter((s) => s.id !== snapshotId);
  localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated));
}

export async function resetDatabaseToSeed(): Promise<void> {
  localStorage.removeItem(STORAGE_KEY);
  dbInstance = null;
  await initDatabase();
}

export async function getDatabaseStats(): Promise<{
  patientsCount: number;
  visitsCount: number;
  testsCount: number;
  parametersCount: number;
  dbSizeKb: number;
  lastBackupDate?: string;
}> {
  try {
    const db = await initDatabase();
    const patRes = db.exec('SELECT COUNT(*) FROM patients');
    const visRes = db.exec('SELECT COUNT(*) FROM patient_visits');
    const testRes = db.exec('SELECT COUNT(*) FROM tests');
    const paramRes = db.exec('SELECT COUNT(*) FROM test_parameters');

    const patientsCount = patRes.length && patRes[0].values.length ? (patRes[0].values[0][0] as number) : 0;
    const visitsCount = visRes.length && visRes[0].values.length ? (visRes[0].values[0][0] as number) : 0;
    const testsCount = testRes.length && testRes[0].values.length ? (testRes[0].values[0][0] as number) : 0;
    const parametersCount = paramRes.length && paramRes[0].values.length ? (paramRes[0].values[0][0] as number) : 0;

    const savedDbBase64 = localStorage.getItem(STORAGE_KEY) || '';
    const dbSizeKb = Math.round((savedDbBase64.length * 0.75) / 1024) || 12;

    const snapshots = await getLocalSnapshots();
    const lastBackupDate = snapshots.length > 0 ? snapshots[0].timestamp : undefined;

    return {
      patientsCount,
      visitsCount,
      testsCount,
      parametersCount,
      dbSizeKb,
      lastBackupDate,
    };
  } catch (err) {
    return {
      patientsCount: 0,
      visitsCount: 0,
      testsCount: 0,
      parametersCount: 0,
      dbSizeKb: 0,
    };
  }
}

export async function deletePatientVisitRecord(visitId: string): Promise<void> {
  const db = await initDatabase();
  db.run('DELETE FROM test_results WHERE visit_id = ?', [visitId]);
  db.run('DELETE FROM patient_visits WHERE id = ?', [visitId]);
  persistDatabase(db);
}


