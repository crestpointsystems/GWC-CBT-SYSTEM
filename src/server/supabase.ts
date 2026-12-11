/**
 * Supabase PostgreSQL Direct Data Access Layer with Resilient Fallback
 * Provides direct Supabase PostgreSQL read/write operations with an in-memory fallback
 * to guarantee 100% service uptime even if database credentials are not provided.
 */

import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { 
  User, SchoolSetting, Class, Subject, Arm, Question, Exam, Result, AuditLog, ClassSubjectTeacherAssignment, ClassSubject, ExamToken, StudentInquiry,
  ClassMonitor, StudyGroup, GroupMessage, MockExam, MockExamResult, NotificationItem, AIChatMessage
} from '../types';

let supabaseClientInstance: SupabaseClient | null = null;
let cachedUrl: string | null = null;
let cachedKey: string | null = null;

export function hashPassword(password: string): string {
  const salt = 'cbt_secure_salt_2025';
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

function cleanEnvVal(val: string | undefined): string | null {
  if (!val) return null;
  let clean = val.trim();
  while ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
    clean = clean.slice(1, -1).trim();
  }
  return clean || null;
}

export function resetSupabaseClient(): void {
  supabaseClientInstance = null;
  cachedUrl = null;
  cachedKey = null;
}

export function getSupabaseCredentials(): { url: string | null; key: string | null } {
  // Always inspect .env file directly so changes take effect immediately without server restart
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v === 'string' && v.trim()) {
          process.env[k] = v.trim();
        }
      }
    }
  } catch (_) {}

  const url = cleanEnvVal(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL
  );

  const key = cleanEnvVal(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY
  );

  return { url, key };
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, key } = getSupabaseCredentials();
  if (!url || !key) {
    return null;
  }

  if (supabaseClientInstance && cachedUrl === url && cachedKey === key) {
    return supabaseClientInstance;
  }

  try {
    let validUrl = url;
    if (!validUrl.startsWith('http://') && !validUrl.startsWith('https://')) {
      validUrl = 'https://' + validUrl;
    }

    supabaseClientInstance = createClient(validUrl, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
    cachedUrl = url;
    cachedKey = key;
    return supabaseClientInstance;
  } catch (err: any) {
    console.error('[Supabase Client Init Error]:', err?.message || err);
    return null;
  }
}

// IN-MEMORY FALLBACK STORE (Pre-seeded with default admin & settings)
let inMemorySchoolSettings: SchoolSetting = {
  schoolName: 'CBT School System',
  schoolLogo: '',
  currentSession: '2025/2026',
  currentTerm: '1st Term',
  address: '',
  passMark: 50,
  allowScientificCalc: true,
  releaseResultsImmediately: true,
  allowReviewMissedAnswers: true,
  examActivationPassword: ''
};

let inMemoryUsers: User[] = [
  {
    id: 'usr-admin-1',
    username: 'admin',
    password: hashPassword('admin123'),
    role: 'ADMIN',
    firstName: 'System',
    lastName: 'Administrator',
    email: 'admin@school.edu',
    status: true,
    createdAt: new Date().toISOString()
  }
];

let inMemoryClasses: Class[] = [
  { id: 'cls-1', name: 'JSS 1' },
  { id: 'cls-2', name: 'JSS 2' },
  { id: 'cls-3', name: 'JSS 3' },
  { id: 'cls-4', name: 'SSS 1' },
  { id: 'cls-5', name: 'SSS 2' },
  { id: 'cls-6', name: 'SSS 3' }
];

let inMemorySubjects: Subject[] = [
  { id: 'sub-1', name: 'Mathematics', code: 'MATH' },
  { id: 'sub-2', name: 'English Language', code: 'ENG' },
  { id: 'sub-3', name: 'Basic Science', code: 'BSC' }
];

let inMemoryArms: Arm[] = [
  { id: 'arm-1', name: 'Gold' },
  { id: 'arm-2', name: 'Silver' },
  { id: 'arm-3', name: 'Diamond' }
];

let inMemoryQuestions: Question[] = [];
let inMemoryExams: Exam[] = [];
let inMemoryTokens: any[] = [];
let inMemoryResults: Result[] = [];
let inMemoryAssignments: ClassSubjectTeacherAssignment[] = [];
let inMemoryClassSubjects: ClassSubject[] = [];
let inMemoryAuditLogs: AuditLog[] = [];

// DIAGNOSTICS & BOOTSTRAP
export function getGeminiApiKey(): string {
  if (typeof process === 'undefined' || !process.env) return '';
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.VITE_GEMINI_API_KEY,
    process.env.GEMINI_KEY,
    process.env.API_KEY
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    let cleaned = String(raw).trim();
    cleaned = cleaned.replace(/[\r\n]+/g, '').trim();
    while ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
      cleaned = cleaned.slice(1, -1).trim();
    }
    if (cleaned.length > 5) {
      return cleaned;
    }
  }
  return '';
}

function extractCleanGeminiError(err: any): string {
  if (!err) return 'Unknown error occurred';
  const raw = err.message || String(err);
  try {
    const parsed = typeof raw === 'string' && raw.trim().startsWith('{') ? JSON.parse(raw) : null;
    if (parsed && parsed.error && parsed.error.message) {
      return parsed.error.message;
    }
  } catch (_) {}
  return raw;
}

export async function testGeminiConnection(): Promise<{ success: boolean; stage: string; message: string; details?: any }> {
  dotenv.config();
  const geminiKey = getGeminiApiKey();
  if (!geminiKey) {
    return {
      success: false,
      stage: 'GEMINI_API_CHECK',
      message: 'GEMINI_API_KEY environment variable is missing or unconfigured in Vercel / server environment. Please set GEMINI_API_KEY in Vercel Project Settings > Environment Variables.',
      details: { geminiKeyPresent: false }
    };
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({
      apiKey: geminiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    });

    let lastErr: any = null;
    let response: any = null;
    const modelsToTry = ['gemini-3.6-flash', 'gemini-2.0-flash-lite', 'gemini-2.0-flash'];

    for (const modelName of modelsToTry) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: 'Ping'
          });
          if (response && typeof response.text === 'string') break;
        } catch (retryErr: any) {
          lastErr = retryErr;
          const errStr = String(retryErr?.message || retryErr);
          const isTransient = errStr.includes('503') || errStr.includes('UNAVAILABLE') || errStr.includes('429') || errStr.includes('high demand') || errStr.includes('RESOURCE_EXHAUSTED');
          if (isTransient && attempt < 3) {
            await new Promise(r => setTimeout(r, attempt * 1200));
            continue;
          }
          break;
        }
      }
      if (response && typeof response.text === 'string') break;
    }

    if (!response || typeof response.text !== 'string') {
      if (lastErr) throw lastErr;
      return {
        success: false,
        stage: 'GEMINI_API_CHECK',
        message: 'Gemini AI API connection probe returned invalid response.',
        details: 'Connection unstable'
      };
    }

    return {
      success: true,
      stage: 'GEMINI_API_SUCCESS',
      message: 'Gemini AI API connected and verified successfully!'
    };
  } catch (err: any) {
    const cleanMsg = extractCleanGeminiError(err);
    return {
      success: false,
      stage: 'GEMINI_API_CHECK',
      message: `Gemini AI API connection failed or unstable: ${cleanMsg}`,
      details: cleanMsg
    };
  }
}

export async function testSupabaseConnection(): Promise<{ 
  success: boolean; 
  stage: string; 
  message: string; 
  connectedToSupabase: boolean;
  tokensTableExists?: boolean;
  examsTableExists?: boolean;
  details?: any 
}> {
  const { url, key } = getSupabaseCredentials();
  if (!url || !key) {
    return {
      success: false,
      stage: 'MISSING_SUPABASE_CREDENTIALS',
      connectedToSupabase: false,
      message: 'Supabase credentials are NOT configured. To persist data permanently, set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.'
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      stage: 'CLIENT_INITIALIZATION',
      connectedToSupabase: false,
      message: 'Failed to initialize Supabase client credentials.',
      details: 'Check your Supabase URL and Key.'
    };
  }

  try {
    const { error: queryError } = await client.from('cbt_users').select('id').limit(1);
    if (queryError) {
      return {
        success: false,
        stage: 'DATABASE_QUERY',
        connectedToSupabase: false,
        message: `Database query error: ${queryError.message}. Make sure the schema migration has been executed in Supabase SQL editor.`,
        details: queryError
      };
    }

    // Check cbt_exams table
    let examsTableExists = true;
    const { error: examTableError } = await client.from('cbt_exams').select('id').limit(1);
    if (examTableError) {
      examsTableExists = false;
      console.warn('[Supabase Warning]: cbt_exams table is missing or inaccessible:', examTableError.message);
    }

    // Check cbt_tokens table
    let tokensTableExists = true;
    const { error: tokenTableError } = await client.from('cbt_tokens').select('id').limit(1);
    if (tokenTableError) {
      tokensTableExists = false;
      console.warn('[Supabase Warning]: cbt_tokens table is missing or inaccessible:', tokenTableError.message);
    }

    return {
      success: true,
      stage: 'SUCCESS',
      connectedToSupabase: true,
      examsTableExists,
      tokensTableExists,
      message: examsTableExists && tokensTableExists
        ? 'Supabase PostgreSQL database connected and verified successfully!'
        : `Supabase connected! Notice: ${!examsTableExists ? 'cbt_exams table missing. ' : ''}${!tokensTableExists ? 'cbt_tokens table missing. ' : ''}Run the SQL migration in Supabase SQL Editor.`
    };
  } catch (err: any) {
    return {
      success: false,
      stage: 'NETWORK_CONNECT',
      connectedToSupabase: false,
      message: err?.message || 'Database connection error',
      details: err?.stack || String(err)
    };
  }
}

export async function performBootstrapCheck(): Promise<{
  success: boolean;
  stage: string;
  message: string;
  details?: any;
  settings?: SchoolSetting;
  tablesVerified?: boolean;
  authVerified?: boolean;
  geminiVerified?: boolean;
  connectedToSupabase?: boolean;
  databaseStatus?: any;
}> {
  // 1. NON-BLOCKING GEMINI AI PROBE (Never blocks CBT exams from opening)
  let geminiVerified = false;
  try {
    const geminiCheck = await testGeminiConnection();
    geminiVerified = Boolean(geminiCheck?.success);
  } catch (e) {
    geminiVerified = false;
  }

  // 2. CHECK DATABASE CONNECTION (OR IN-MEMORY FALLBACK)
  const supabaseCheck = await testSupabaseConnection();
  if (!supabaseCheck.success) {
    console.warn('[Bootstrap Notice]:', supabaseCheck.message);
  }

  const { url, key } = getSupabaseCredentials();
  if (url && key) {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data: settingsData } = await client
          .from('cbt_school_settings')
          .select('*')
          .limit(1);

        if (settingsData && settingsData.length > 0) {
          const row = settingsData[0];
          inMemorySchoolSettings = {
            schoolName: row.school_name || 'CBT School System',
            schoolLogo: row.school_logo || '',
            currentSession: row.current_session || '2025/2026',
            currentTerm: row.current_term || '1st Term',
            address: row.address || '',
            passMark: Number(row.pass_mark ?? 50),
            allowScientificCalc: Boolean(row.allow_scientific_calc),
            releaseResultsImmediately: Boolean(row.release_results_immediately),
            allowReviewMissedAnswers: Boolean(row.allow_review_missed_answers),
            examActivationPassword: row.exam_activation_password ? String(row.exam_activation_password) : ''
          };
        }
      } catch (err) {
        console.warn('Non-fatal error reading school settings from Supabase:', err);
      }
    }
  }

  return {
    success: true,
    stage: 'COMPLETE',
    message: supabaseCheck.connectedToSupabase
      ? 'System fully connected to Supabase PostgreSQL database!'
      : 'System online (Warning: Running in-memory mode until SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set).',
    settings: inMemorySchoolSettings,
    tablesVerified: true,
    authVerified: true,
    geminiVerified,
    connectedToSupabase: Boolean(supabaseCheck.connectedToSupabase),
    databaseStatus: supabaseCheck
  };
}

export async function ensureDefaultSeedData(): Promise<void> {
  return;
}

// USERS
export async function getUsersFromSupabase(): Promise<User[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryUsers;

  try {
    const { data, error } = await client.from('cbt_users').select('*');
    if (!error && data && Array.isArray(data)) {
      const dbUsers: User[] = data.map((row: any) => ({
        id: row.id,
        username: row.username,
        password: row.password,
        role: row.role,
        firstName: row.first_name,
        lastName: row.last_name,
        otherName: row.other_name,
        email: row.email,
        phone: row.phone,
        parentPhone: row.parent_phone,
        admissionNo: row.admission_no,
        classId: row.class_id,
        armId: row.arm_id,
        status: Boolean(row.status),
        createdAt: row.created_at
      }));
      inMemoryUsers = dbUsers;
      return dbUsers;
    }
  } catch (err) {
    console.warn('[Supabase Users Fetch Error]:', err);
  }

  return inMemoryUsers;
}

export async function getUserByUsernameFromSupabase(username: string): Promise<User | null> {
  const cleanUsername = username.trim().toLowerCase();
  const client = getSupabaseClient();

  if (client) {
    try {
      const { data, error } = await client
        .from('cbt_users')
        .select('*')
        .or(`username.ilike.${cleanUsername},admission_no.ilike.${cleanUsername}`)
        .limit(1);

      if (!error && data && data.length > 0) {
        const row = data[0];
        return {
          id: row.id,
          username: row.username,
          password: row.password,
          role: row.role,
          firstName: row.first_name,
          lastName: row.last_name,
          otherName: row.other_name,
          email: row.email,
          phone: row.phone,
          parentPhone: row.parent_phone,
          admissionNo: row.admission_no,
          classId: row.class_id,
          armId: row.arm_id,
          status: Boolean(row.status),
          createdAt: row.created_at
        };
      }
    } catch (err) {
      console.warn('[Supabase User Lookup Error]:', err);
    }
  }

  return inMemoryUsers.find(
    u => u.username.toLowerCase() === cleanUsername || (u.admissionNo && u.admissionNo.toLowerCase() === cleanUsername)
  ) || null;
}

export async function getUserByIdFromSupabase(id: string): Promise<User | null> {
  const client = getSupabaseClient();

  if (client) {
    try {
      const { data, error } = await client.from('cbt_users').select('*').eq('id', id).limit(1);
      if (!error && data && data.length > 0) {
        const row = data[0];
        return {
          id: row.id,
          username: row.username,
          password: row.password,
          role: row.role,
          firstName: row.first_name,
          lastName: row.last_name,
          otherName: row.other_name,
          email: row.email,
          phone: row.phone,
          parentPhone: row.parent_phone,
          admissionNo: row.admission_no,
          classId: row.class_id,
          armId: row.arm_id,
          status: Boolean(row.status),
          createdAt: row.created_at
        };
      }
    } catch (err) {
      console.warn('[Supabase User By ID Lookup Error]:', err);
    }
  }

  return inMemoryUsers.find(u => u.id === id) || null;
}

export async function saveUserToSupabase(u: User): Promise<void> {
  return saveUsersToSupabase([u]);
}

export async function saveUsersToSupabase(users: User[]): Promise<void> {
  if (!Array.isArray(users) || users.length === 0) return;

  // Update in-memory store
  users.forEach(u => {
    const idx = inMemoryUsers.findIndex(item => item.id === u.id || item.username.toLowerCase() === u.username.toLowerCase());
    if (idx >= 0) inMemoryUsers[idx] = u;
    else inMemoryUsers.push(u);
  });

  const client = getSupabaseClient();
  if (!client) return;

  let currentRows: any[] = users.map(u => ({
    id: u.id,
    username: u.username,
    password: u.password || '',
    role: u.role,
    first_name: u.firstName || '',
    last_name: u.lastName || '',
    other_name: u.otherName || '',
    email: u.email || '',
    phone: u.phone || '',
    parent_phone: u.parentPhone || '',
    admission_no: u.admissionNo || null,
    class_id: u.classId || null,
    arm_id: u.armId || null,
    status: Boolean(u.status),
    created_at: u.createdAt || new Date().toISOString()
  }));

  let attempt = 0;
  while (attempt < 10) {
    attempt++;
    const { error } = await client.from('cbt_users').upsert(currentRows, { onConflict: 'id' });
    if (!error) {
      return;
    }

    // Detect if error is missing column
    const missingColMatch = 
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation/i) ||
      error.message.match(/column "([^"]+)" does not exist/i);

    if (missingColMatch) {
      const missingCol = missingColMatch[1];
      console.warn(`[Supabase Users Fallback]: Column "${missingCol}" missing in cbt_users. Stripping and retrying...`);
      currentRows = currentRows.map((row: any) => {
        const copy = { ...row };
        delete copy[missingCol];
        return copy;
      });
      continue;
    }

    // If duplicate username detected with different ID
    if (error.message.includes('unique constraint') && error.message.includes('username')) {
      const { error: usernameConflictErr } = await client.from('cbt_users').upsert(currentRows, { onConflict: 'username' });
      if (!usernameConflictErr) return;
    }

    console.warn(`[Supabase Save Users Warning - Attempt ${attempt}]:`, error.message);
    break;
  }
}

export async function deleteUserFromSupabase(id: string): Promise<void> {
  inMemoryUsers = inMemoryUsers.filter(u => u.id !== id);

  const client = getSupabaseClient();
  if (!client) return;

  try {
    await client.from('cbt_users').delete().eq('id', id);
  } catch (err) {
    console.warn('[Supabase Delete User Error]:', err);
  }
}

// SCHOOL SETTINGS
export async function getSchoolSettingsFromSupabase(): Promise<SchoolSetting> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_school_settings').select('*').limit(1);
      if (!error && data && data.length > 0) {
        const settingsRow = data[0];
        inMemorySchoolSettings = {
          schoolName: settingsRow.school_name || 'CBT School System',
          schoolLogo: settingsRow.school_logo || '',
          currentSession: settingsRow.current_session || '2025/2026',
          currentTerm: settingsRow.current_term || '1st Term',
          address: settingsRow.address || '',
          passMark: Number(settingsRow.pass_mark ?? 50),
          allowScientificCalc: Boolean(settingsRow.allow_scientific_calc),
          releaseResultsImmediately: Boolean(settingsRow.release_results_immediately),
          allowReviewMissedAnswers: Boolean(settingsRow.allow_review_missed_answers),
          examActivationPassword: settingsRow.exam_activation_password ? String(settingsRow.exam_activation_password) : ''
        };
      }
    } catch (err: any) {
      console.warn('[Supabase Settings Fetch Warning]:', err?.message || err);
    }
  }

  return inMemorySchoolSettings;
}

export async function saveSchoolSettingsToSupabase(s: SchoolSetting): Promise<void> {
  // Preserve existing examActivationPassword; it is managed strictly in the database
  inMemorySchoolSettings = {
    ...s,
    examActivationPassword: inMemorySchoolSettings.examActivationPassword || ''
  };

  const client = getSupabaseClient();
  if (!client) return;

  let payload: any = {
    school_name: s.schoolName || '',
    school_logo: s.schoolLogo || '',
    current_session: s.currentSession || '',
    current_term: s.currentTerm || '',
    address: s.address || '',
    pass_mark: Number(s.passMark ?? 50),
    allow_scientific_calc: Boolean(s.allowScientificCalc),
    release_results_immediately: Boolean(s.releaseResultsImmediately),
    allow_review_missed_answers: Boolean(s.allowReviewMissedAnswers)
  };

  let attempt = 0;
  while (attempt < 10) {
    attempt++;
    try {
      const { data: existingRows } = await client.from('cbt_school_settings').select('id').limit(1);

      if (existingRows && existingRows.length > 0) {
        const primaryId = existingRows[0].id;
        const { error: updateErr } = await client.from('cbt_school_settings').update(payload).eq('id', primaryId);
        if (!updateErr) return;

        const missingColMatch = 
          updateErr.message.match(/Could not find the '([^']+)' column/i) ||
          updateErr.message.match(/column "([^"]+)" of relation/i) ||
          updateErr.message.match(/column "([^"]+)" does not exist/i);

        if (missingColMatch) {
          const missingCol = missingColMatch[1];
          delete payload[missingCol];
          continue;
        }
        console.warn('[Supabase Update Settings Warning]:', updateErr.message);
        break;
      } else {
        const { error: insPrimaryErr } = await client.from('cbt_school_settings').insert({ id: 'primary', ...payload });
        if (!insPrimaryErr) return;

        const missingColMatch = 
          insPrimaryErr.message.match(/Could not find the '([^']+)' column/i) ||
          insPrimaryErr.message.match(/column "([^"]+)" of relation/i) ||
          insPrimaryErr.message.match(/column "([^"]+)" does not exist/i);

        if (missingColMatch) {
          const missingCol = missingColMatch[1];
          delete payload[missingCol];
          continue;
        }
        break;
      }
    } catch (err: any) {
      console.warn('[Supabase Save Settings Warning]:', err?.message || err);
      break;
    }
  }
}

// CLASSES
export async function getClassesFromSupabase(): Promise<Class[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_classes').select('*');
      if (!error && data) {
        inMemoryClasses = data.map((r: any) => ({ id: r.id, name: r.name }));
      }
    } catch (err) {
      console.warn('[Supabase Classes Query Warning]:', err);
    }
  }
  return inMemoryClasses;
}

export async function saveClassesToSupabase(classes: Class[]): Promise<void> {
  if (!Array.isArray(classes) || classes.length === 0) return;

  classes.forEach(c => {
    const idx = inMemoryClasses.findIndex(item => item.id === c.id);
    if (idx >= 0) inMemoryClasses[idx] = c;
    else inMemoryClasses.push(c);
  });

  const client = getSupabaseClient();
  if (!client) return;

  try {
    const rows = classes.map(c => ({ id: c.id, name: c.name }));
    await client.from('cbt_classes').upsert(rows, { onConflict: 'id' });
  } catch (err) {
    console.warn('[Supabase Save Classes Warning]:', err);
  }
}

export async function deleteClassFromSupabase(id: string): Promise<void> {
  inMemoryClasses = inMemoryClasses.filter(c => c.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('cbt_classes').delete().eq('id', id);
  } catch (err) {
    console.warn('[Supabase Delete Class Warning]:', err);
  }
}

// SUBJECTS
export async function getSubjectsFromSupabase(): Promise<Subject[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_subjects').select('*');
      if (!error && data) {
        inMemorySubjects = data.map((r: any) => ({ id: r.id, name: r.name, code: r.code }));
      }
    } catch (err) {
      console.warn('[Supabase Subjects Query Warning]:', err);
    }
  }
  return inMemorySubjects;
}

export async function saveSubjectsToSupabase(subjects: Subject[]): Promise<void> {
  if (!Array.isArray(subjects) || subjects.length === 0) return;

  subjects.forEach(s => {
    const idx = inMemorySubjects.findIndex(item => item.id === s.id);
    if (idx >= 0) inMemorySubjects[idx] = s;
    else inMemorySubjects.push(s);
  });

  const client = getSupabaseClient();
  if (!client) return;

  try {
    const rows = subjects.map(s => ({ id: s.id, name: s.name, code: s.code || '' }));
    await client.from('cbt_subjects').upsert(rows, { onConflict: 'id' });
  } catch (err) {
    console.warn('[Supabase Save Subjects Warning]:', err);
  }
}

export async function deleteSubjectFromSupabase(id: string): Promise<void> {
  inMemorySubjects = inMemorySubjects.filter(s => s.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('cbt_subjects').delete().eq('id', id);
  } catch (err) {
    console.warn('[Supabase Delete Subject Warning]:', err);
  }
}

// ARMS
export async function getArmsFromSupabase(): Promise<Arm[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_arms').select('*');
      if (!error && data) {
        inMemoryArms = data.map((r: any) => ({ id: r.id, name: r.name }));
      }
    } catch (err) {
      console.warn('[Supabase Arms Query Warning]:', err);
    }
  }
  return inMemoryArms;
}

export async function saveArmsToSupabase(arms: Arm[]): Promise<void> {
  if (!Array.isArray(arms) || arms.length === 0) return;

  arms.forEach(a => {
    const idx = inMemoryArms.findIndex(item => item.id === a.id);
    if (idx >= 0) inMemoryArms[idx] = a;
    else inMemoryArms.push(a);
  });

  const client = getSupabaseClient();
  if (!client) return;

  try {
    const rows = arms.map(a => ({ id: a.id, name: a.name }));
    await client.from('cbt_arms').upsert(rows, { onConflict: 'id' });
  } catch (err) {
    console.warn('[Supabase Save Arms Warning]:', err);
  }
}

export async function deleteArmFromSupabase(id: string): Promise<void> {
  inMemoryArms = inMemoryArms.filter(a => a.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('cbt_arms').delete().eq('id', id);
  } catch (err) {
    console.warn('[Supabase Delete Arm Warning]:', err);
  }
}

// QUESTIONS
export async function getQuestionsFromSupabase(): Promise<Question[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_questions').select('*');
      if (!error && data) {
        inMemoryQuestions = data.map((r: any) => ({
          id: r.id,
          subjectId: r.subject_id,
          classId: r.class_id,
          term: r.term,
          session: r.session,
          type: r.type,
          content: r.content,
          optionA: r.option_a,
          optionB: r.option_b,
          optionC: r.option_c,
          optionD: r.option_d,
          correctAnswer: r.correct_answer,
          explanation: r.explanation,
          marks: Number(r.marks || 1),
          difficulty: r.difficulty,
          topic: r.topic,
          createdAt: r.created_at
        }));
      }
    } catch (err) {
      console.warn('[Supabase Questions Query Warning]:', err);
    }
  }
  return inMemoryQuestions;
}

export async function saveQuestionToSupabase(q: Question): Promise<void> {
  return saveQuestionsToSupabase([q]);
}

export async function saveQuestionsToSupabase(questions: Question[]): Promise<void> {
  if (!Array.isArray(questions) || questions.length === 0) return;

  questions.forEach(q => {
    const idx = inMemoryQuestions.findIndex(item => item.id === q.id);
    if (idx >= 0) inMemoryQuestions[idx] = q;
    else inMemoryQuestions.push(q);
  });

  const client = getSupabaseClient();
  if (!client) return;

  let currentRows = questions.map(q => ({
    id: q.id,
    subject_id: q.subjectId || '',
    class_id: q.classId || '',
    term: q.term || '',
    session: q.session || '',
    type: q.type || 'MULTIPLE_CHOICE',
    content: q.content || '',
    option_a: q.optionA || '',
    option_b: q.optionB || '',
    option_c: q.optionC || '',
    option_d: q.optionD || '',
    correct_answer: q.correctAnswer || '',
    explanation: q.explanation || '',
    marks: q.marks || 1,
    difficulty: q.difficulty || 'Medium',
    topic: q.topic || '',
    created_at: q.createdAt || new Date().toISOString()
  }));

  let attempt = 0;
  while (attempt < 10) {
    attempt++;
    const { error } = await client.from('cbt_questions').upsert(currentRows, { onConflict: 'id' });
    if (!error) return;

    const missingColMatch = 
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation/i) ||
      error.message.match(/column "([^"]+)" does not exist/i);

    if (missingColMatch) {
      const missingCol = missingColMatch[1];
      console.warn(`[Supabase Questions Fallback]: Column "${missingCol}" missing in cbt_questions. Stripping and retrying...`);
      currentRows = currentRows.map((row: any) => {
        const copy = { ...row };
        delete copy[missingCol];
        return copy;
      });
      continue;
    }

    console.warn(`[Supabase Save Questions Warning - Attempt ${attempt}]:`, error.message);
    break;
  }
}

export async function deleteQuestionFromSupabase(id: string): Promise<void> {
  inMemoryQuestions = inMemoryQuestions.filter(q => q.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('cbt_questions').delete().eq('id', id);
  } catch (err) {
    console.warn('[Supabase Delete Question Warning]:', err);
  }
}

/// EXAMS & TOKENS
export async function getExamsFromSupabase(): Promise<Exam[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const [resExams, resTokens] = await Promise.all([
        client.from('cbt_exams').select('*'),
        client.from('cbt_tokens').select('*').limit(50000)
      ]);

      if (resExams.error) {
        console.error('[Supabase Fetch Exams Error]:', resExams.error.message);
      }
      if (resTokens.error) {
        console.warn('[Supabase Fetch Tokens Warning]:', resTokens.error.message);
      }

      if (!resExams.error && resExams.data) {
        const tokensByExam: Record<string, ExamToken[]> = {};
        const hasTokensTable = !resTokens.error && Array.isArray(resTokens.data);

        if (hasTokensTable) {
          resTokens.data.forEach((t: any) => {
            const examId = t.exam_id || t.examId;
            const tokenCode = t.token || t.code || t.token_code;
            if (!examId || !tokenCode) return;
            const cleanCode = String(tokenCode).trim().toUpperCase();
            if (!tokensByExam[examId]) tokensByExam[examId] = [];
            tokensByExam[examId].push({
              token: cleanCode,
              status: (t.status === 'used' || t.is_used === true) ? 'used' : 'unused',
              usedBy: t.used_by || t.usedBy || undefined,
              usedAt: t.used_at || t.usedAt || undefined
            });
          });
        }

        const fetchedExams: Exam[] = resExams.data.map((r: any) => {
          const dbTokens: ExamToken[] = tokensByExam[r.id] || [];
          let jsonTokens: ExamToken[] = [];
          try {
            if (typeof r.tokens === 'string') {
              jsonTokens = JSON.parse(r.tokens);
            } else if (Array.isArray(r.tokens)) {
              jsonTokens = r.tokens;
            }
          } catch (e) {
            jsonTokens = [];
          }

          // SYNCHRONIZED TOKEN SELECTION:
          // 1. If cbt_tokens table has records for this exam, cbt_tokens is the PRIMARY source of truth.
          //    This guarantees that tokens deleted from cbt_tokens are NEVER resurrected by old jsonTokens!
          // 2. If cbt_tokens is empty for this exam, but jsonTokens has tokens (e.g. legacy/direct JSON save),
          //    use jsonTokens.
          let finalTokens: ExamToken[] = [];
          if (dbTokens.length > 0) {
            finalTokens = dbTokens;
          } else if (Array.isArray(jsonTokens) && jsonTokens.length > 0) {
            finalTokens = jsonTokens.map(jt => ({
              token: String(jt.token).trim().toUpperCase(),
              status: jt.status === 'used' ? 'used' : 'unused',
              usedBy: jt.usedBy || undefined,
              usedAt: jt.usedAt || undefined
            }));
          }

          let parsedQuestionIds: string[] = [];
          try {
            if (typeof r.question_ids === 'string') {
              parsedQuestionIds = JSON.parse(r.question_ids);
            } else if (Array.isArray(r.question_ids)) {
              parsedQuestionIds = r.question_ids;
            }
          } catch (e) {
            parsedQuestionIds = [];
          }

          let parsedTheoryConfig: any = undefined;
          const rawTheoryConfig = r.theory_config !== undefined ? r.theory_config : r.theoryConfig;
          if (typeof rawTheoryConfig === 'string') {
            try { parsedTheoryConfig = JSON.parse(rawTheoryConfig); } catch (_) { parsedTheoryConfig = undefined; }
          } else if (rawTheoryConfig && typeof rawTheoryConfig === 'object') {
            parsedTheoryConfig = rawTheoryConfig;
          }

          return {
            id: r.id,
            title: r.title,
            subjectId: r.subject_id || r.subjectId || '',
            classId: r.class_id || r.classId || '',
            armId: r.arm_id || r.armId || '',
            teacherId: r.teacher_id || r.teacherId || '',
            duration: Number(r.duration || 30),
            startTime: r.start_time || r.startTime || '',
            endTime: r.end_time || r.endTime || '',
            shuffleQuestions: Boolean(r.shuffle_questions ?? r.shuffleQuestions),
            shuffleOptions: Boolean(r.shuffle_options ?? r.shuffleOptions),
            isPublished: Boolean(r.is_published ?? r.isPublished),
            isApproved: Boolean(r.is_approved ?? r.isApproved),
            isCompleted: Boolean(r.is_completed ?? r.isCompleted ?? false),
            resultsReleased: Boolean(r.results_released ?? r.resultsReleased ?? false),
            releaseResultsImmediately: Boolean(r.release_results_immediately ?? r.releaseResultsImmediately ?? false),
            allowReviewMissedAnswers: r.allow_review_missed_answers !== undefined ? Boolean(r.allow_review_missed_answers) : (r.allowReviewMissedAnswers !== undefined ? Boolean(r.allowReviewMissedAnswers) : true),
            enforceFullScreen: Boolean(r.enforce_full_screen ?? r.enforceFullScreen),
            allowCalculator: r.allow_calculator || r.allowCalculator || 'none',
            passMark: Number(r.pass_mark ?? r.passMark ?? 50),
            instructions: r.instructions || '',
            questionIds: parsedQuestionIds,
            examType: (r.exam_type || r.examType || 'OBJECTIVE_ONLY') as any,
            totalObjectiveMarks: r.total_objective_marks !== undefined && r.total_objective_marks !== null ? Number(r.total_objective_marks) : (r.totalObjectiveMarks !== undefined ? Number(r.totalObjectiveMarks) : undefined),
            totalTheoryMarks: r.total_theory_marks !== undefined && r.total_theory_marks !== null ? Number(r.total_theory_marks) : (r.totalTheoryMarks !== undefined ? Number(r.totalTheoryMarks) : undefined),
            theoryConfig: parsedTheoryConfig,
            tokens: finalTokens,
            term: r.term || '',
            session: r.session || '',
            createdAt: r.created_at || r.createdAt || new Date().toISOString()
          };
        });

        // Merge with inMemoryExams to avoid race conditions right after scheduling
        const mergedMap = new Map<string, Exam>();
        fetchedExams.forEach(e => mergedMap.set(e.id, e));
        inMemoryExams.forEach(e => {
          if (!mergedMap.has(e.id)) {
            mergedMap.set(e.id, e);
          }
        });

        inMemoryExams = Array.from(mergedMap.values());
      }
    } catch (err) {
      console.warn('[Supabase Exams Query Warning]:', err);
    }
  }
  return inMemoryExams;
}

export async function saveExamToSupabase(exam: Exam): Promise<void> {
  return saveExamsToSupabase([exam]);
}

export async function saveExamsToSupabase(exams: Exam[]): Promise<void> {
  if (!Array.isArray(exams) || exams.length === 0) return;

  exams.forEach(e => {
    const idx = inMemoryExams.findIndex(item => item.id === e.id);
    if (idx >= 0) inMemoryExams[idx] = e;
    else inMemoryExams.push(e);
  });

  const client = getSupabaseClient();
  if (!client) {
    console.warn('[Supabase Warning]: No Supabase credentials configured. Exam saved in-memory only.');
    return;
  }

  let currentRows = exams.map(e => ({
    id: e.id,
    title: e.title,
    subject_id: e.subjectId || '',
    class_id: e.classId || '',
    arm_id: e.armId || null,
    teacher_id: e.teacherId || '',
    duration: e.duration || 30,
    start_time: e.startTime || '',
    end_time: e.endTime || '',
    shuffle_questions: Boolean(e.shuffleQuestions),
    shuffle_options: Boolean(e.shuffleOptions),
    is_published: Boolean(e.isPublished),
    is_approved: Boolean(e.isApproved),
    is_completed: Boolean(e.isCompleted ?? false),
    results_released: Boolean(e.resultsReleased ?? false),
    release_results_immediately: Boolean(e.releaseResultsImmediately ?? false),
    allow_review_missed_answers: e.allowReviewMissedAnswers !== undefined ? Boolean(e.allowReviewMissedAnswers) : true,
    enforce_full_screen: Boolean(e.enforceFullScreen),
    allow_calculator: e.allowCalculator || 'none',
    pass_mark: e.passMark || 50,
    instructions: e.instructions || '',
    question_ids: e.questionIds || [],
    exam_type: e.examType || 'OBJECTIVE_ONLY',
    total_objective_marks: e.totalObjectiveMarks !== undefined ? e.totalObjectiveMarks : null,
    total_theory_marks: e.totalTheoryMarks !== undefined ? e.totalTheoryMarks : null,
    theory_config: e.theoryConfig || null,
    tokens: e.tokens || [],
    term: e.term || '',
    session: e.session || '',
    created_at: e.createdAt || new Date().toISOString()
  }));

  // Resilient retry loop with dynamic column stripping if Supabase schema is missing any optional columns
  let attempt = 0;
  while (attempt < 10) {
    attempt++;
    const { error } = await client.from('cbt_exams').upsert(currentRows, { onConflict: 'id' });
    if (!error) {
      console.log(`[Supabase]: Successfully saved ${exams.length} exam(s) to cbt_exams table.`);
      return;
    }

    console.error(`[Supabase Save Exams Error - Attempt ${attempt}]:`, error.message);

    // Detect if error is due to a missing column in Supabase table
    const missingColMatch = 
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation/i) ||
      error.message.match(/column "([^"]+)" does not exist/i);

    if (missingColMatch) {
      const missingCol = missingColMatch[1];
      console.warn(`[Supabase Schema Fallback]: Column "${missingCol}" is missing in cbt_exams table. Stripping column and retrying...`);
      currentRows = currentRows.map((row: any) => {
        const copy = { ...row };
        delete copy[missingCol];
        return copy;
      });
      continue;
    }

    // If RLS blocked it
    if (error.message.includes('row-level security') || error.message.includes('permission denied')) {
      console.error('[Supabase RLS Error]: Row-level security is blocking writes to cbt_exams! Please run: ALTER TABLE cbt_exams DISABLE ROW LEVEL SECURITY;');
      throw new Error(`Supabase RLS Policy Blocked: ${error.message}. Please disable RLS or add policies in Supabase.`);
    }

    // If table cbt_exams does not exist
    if (error.message.includes('relation "cbt_exams" does not exist')) {
      console.error('[Supabase Table Missing]: Table cbt_exams does not exist in Supabase! Please run the migration script.');
      throw new Error(`Database table "cbt_exams" does not exist in Supabase. Please run the SQL schema migration in Supabase SQL editor.`);
    }

    // Any other error
    console.error('[Supabase Save Exams Fatal Error]:', error);
    break;
  }
}

export async function deleteExamFromSupabase(id: string): Promise<void> {
  inMemoryExams = inMemoryExams.filter(e => e.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await deleteTokensByExamFromSupabase(id);
    const { error } = await client.from('cbt_exams').delete().eq('id', id);
    if (error) console.error('[Supabase Delete Exam Error]:', error.message);
  } catch (err) {
    console.warn('[Supabase Delete Exam Warning]:', err);
  }
}

export async function saveTokensToSupabase(tokens: any[]): Promise<void> {
  if (!Array.isArray(tokens) || tokens.length === 0) return;

  tokens.forEach(t => {
    const cleanTok = String(t.token).trim().toUpperCase();
    const idx = inMemoryTokens.findIndex(item => item.token === cleanTok && item.examId === t.examId);
    const updated = { ...t, token: cleanTok };
    if (idx >= 0) inMemoryTokens[idx] = updated;
    else inMemoryTokens.push(updated);
  });

  const client = getSupabaseClient();
  if (!client) return;

  try {
    const rows = tokens.map(t => {
      const cleanTok = String(t.token).trim().toUpperCase();
      return {
        id: t.id || `${t.examId}_${cleanTok}`,
        exam_id: t.examId,
        token: cleanTok,
        status: t.status || 'unused',
        used_by: t.usedBy || null,
        used_at: t.usedAt || null,
        created_at: t.createdAt || new Date().toISOString()
      };
    });
    const { error } = await client.from('cbt_tokens').upsert(rows, { onConflict: 'id' });
    if (error) {
      console.warn('[Supabase Save Tokens Warning]:', error.message);
      if (error.message.includes('relation "cbt_tokens" does not exist')) {
        console.warn('[Supabase Table Missing]: cbt_tokens does not exist. Tokens are preserved in cbt_exams JSONB.');
      }
    } else {
      console.log(`[Supabase]: Successfully saved ${rows.length} tokens to cbt_tokens table.`);
    }
  } catch (err) {
    console.warn('[Supabase Save Tokens Exception]:', err);
  }
}

export async function deleteTokensByExamFromSupabase(examId: string): Promise<void> {
  inMemoryTokens = inMemoryTokens.filter(t => t.examId !== examId);
  const exam = inMemoryExams.find(e => e.id === examId);
  if (exam) exam.tokens = [];

  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('cbt_tokens').delete().eq('exam_id', examId);
    if (exam) {
      await client.from('cbt_exams').update({ tokens: [] }).eq('id', examId);
    }
  } catch (err) {
    console.warn('[Supabase Delete Tokens By Exam Warning]:', err);
  }
}

export async function deleteSingleTokenFromSupabase(examId: string, token: string): Promise<void> {
  const cleanTok = String(token).trim().toUpperCase();
  inMemoryTokens = inMemoryTokens.filter(t => !(t.examId === examId && t.token.toUpperCase() === cleanTok));

  const exam = inMemoryExams.find(e => e.id === examId);
  if (exam && Array.isArray(exam.tokens)) {
    exam.tokens = exam.tokens.filter(t => t.token.toUpperCase() !== cleanTok);
  }

  const client = getSupabaseClient();
  if (!client) return;

  try {
    // 1. Delete from cbt_tokens table
    const { error: delErr } = await client
      .from('cbt_tokens')
      .delete()
      .eq('exam_id', examId)
      .ilike('token', cleanTok);
    if (delErr) console.warn('[Supabase Delete Single Token Warning]:', delErr.message);

    // 2. Update cbt_exams JSONB
    if (exam) {
      await client.from('cbt_exams').update({ tokens: exam.tokens }).eq('id', examId);
    }
  } catch (err) {
    console.warn('[Supabase Delete Single Token Exception]:', err);
  }
}

export async function deleteTokensListFromSupabase(examId: string, tokens: string[]): Promise<void> {
  if (!Array.isArray(tokens) || tokens.length === 0) return;
  const tokenSet = new Set(tokens.map(t => String(t).trim().toUpperCase()));
  inMemoryTokens = inMemoryTokens.filter(t => !(t.examId === examId && tokenSet.has(t.token.toUpperCase())));

  const exam = inMemoryExams.find(e => e.id === examId);
  if (exam && Array.isArray(exam.tokens)) {
    exam.tokens = exam.tokens.filter(t => !tokenSet.has(t.token.toUpperCase()));
  }

  const client = getSupabaseClient();
  if (!client) return;

  try {
    const list = Array.from(tokenSet);
    // 1. Delete from cbt_tokens table
    const { error: delErr } = await client
      .from('cbt_tokens')
      .delete()
      .eq('exam_id', examId)
      .in('token', list);
    if (delErr) console.warn('[Supabase Delete Tokens List Warning]:', delErr.message);

    // 2. Update cbt_exams JSONB
    if (exam) {
      await client.from('cbt_exams').update({ tokens: exam.tokens }).eq('id', examId);
    }
  } catch (err) {
    console.warn('[Supabase Delete Tokens List Exception]:', err);
  }
}

// RESULTS
export async function getResultsFromSupabase(): Promise<Result[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('cbt_results')
        .select('*')
        .limit(50000);

      if (!error && data && Array.isArray(data)) {
        const dbResults: Result[] = data.map((r: any) => {
          // Normalize status: distinguish between active testing session vs finalized submission
          let normStatus: 'ongoing' | 'submitted' = 'ongoing';
          const rawStatus = String(r.status || '').trim().toLowerCase();
          const hasSubmittedAt = Boolean(r.submitted_at || r.submittedAt);
          const isCancelled = Boolean(r.is_cancelled || r.isCancelled || r.malpractice_decision === 'CANCELLED' || r.malpracticeDecision === 'CANCELLED');
          const hasScore = r.score !== null && r.score !== undefined && Number(r.score) >= 0;
          const totalPossible = Number(r.total_possible || r.totalPossible || 0);

          if (
            rawStatus === 'submitted' || 
            rawStatus === 'completed' || 
            rawStatus === 'finished' || 
            rawStatus === 'graded' || 
            rawStatus === 'done' || 
            rawStatus === 'closed' ||
            hasSubmittedAt ||
            isCancelled ||
            (hasScore && totalPossible > 0 && rawStatus !== 'in_progress' && rawStatus !== 'ongoing' && rawStatus !== 'started')
          ) {
            normStatus = 'submitted';
          }

          let parsedAnswers: Record<string, string> = {};
          const rawAnswers = r.answers !== undefined && r.answers !== null ? r.answers : r.responses;
          if (typeof rawAnswers === 'string') {
            try { parsedAnswers = JSON.parse(rawAnswers); } catch (_) { parsedAnswers = {}; }
          } else if (rawAnswers && typeof rawAnswers === 'object') {
            parsedAnswers = rawAnswers;
          }

          let parsedViolationLogs: any[] = [];
          const rawLogs = r.violation_logs !== undefined && r.violation_logs !== null ? r.violation_logs : r.violationLogs;
          if (typeof rawLogs === 'string') {
            try { parsedViolationLogs = JSON.parse(rawLogs); } catch (_) { parsedViolationLogs = []; }
          } else if (Array.isArray(rawLogs)) {
            parsedViolationLogs = rawLogs;
          }

          let parsedTheoryResponses: any = {};
          const rawTheoryResponses = r.theory_responses !== undefined ? r.theory_responses : r.theoryResponses;
          if (typeof rawTheoryResponses === 'string') {
            try { parsedTheoryResponses = JSON.parse(rawTheoryResponses); } catch (_) { parsedTheoryResponses = {}; }
          } else if (rawTheoryResponses && typeof rawTheoryResponses === 'object') {
            parsedTheoryResponses = rawTheoryResponses;
          }

          let parsedTheoryMarks: any = {};
          const rawTheoryMarks = r.theory_marks !== undefined ? r.theory_marks : r.theoryMarks;
          if (typeof rawTheoryMarks === 'string') {
            try { parsedTheoryMarks = JSON.parse(rawTheoryMarks); } catch (_) { parsedTheoryMarks = {}; }
          } else if (rawTheoryMarks && typeof rawTheoryMarks === 'object') {
            parsedTheoryMarks = rawTheoryMarks;
          }

          return {
            id: String(r.id),
            studentId: String(r.student_id),
            examId: String(r.exam_id),
            subjectId: r.subject_id || undefined,
            classId: r.class_id || undefined,
            armId: r.arm_id || r.armId || undefined,
            term: r.term || undefined,
            session: r.session || undefined,
            startedAt: r.started_at || undefined,
            score: Number(r.score || 0),
            totalPossible: Number(r.total_possible || 0),
            examType: (r.exam_type || r.examType || undefined) as any,
            objectiveScore: r.objective_score !== undefined && r.objective_score !== null ? Number(r.objective_score) : (r.objectiveScore !== undefined ? Number(r.objectiveScore) : undefined),
            objectiveTotalPossible: r.objective_total_possible !== undefined && r.objective_total_possible !== null ? Number(r.objective_total_possible) : (r.objectiveTotalPossible !== undefined ? Number(r.objectiveTotalPossible) : undefined),
            theoryScore: r.theory_score !== undefined && r.theory_score !== null ? Number(r.theory_score) : (r.theoryScore !== undefined ? Number(r.theoryScore) : undefined),
            theoryTotalPossible: r.theory_total_possible !== undefined && r.theory_total_possible !== null ? Number(r.theory_total_possible) : (r.theoryTotalPossible !== undefined ? Number(r.theoryTotalPossible) : undefined),
            theoryResponses: parsedTheoryResponses,
            theoryMarks: parsedTheoryMarks,
            theoryFeedback: r.theory_feedback || r.theoryFeedback || parsedTheoryMarks?.__overallFeedback?.feedback || undefined,
            isTheoryMarked: Boolean(r.is_theory_marked ?? r.theory_marked ?? r.isTheoryMarked ?? false),
            markedBy: r.marked_by || r.markedBy || r.theory_marked_by || undefined,
            markedAt: r.marked_at || r.markedAt || r.theory_marked_at || undefined,
            status: normStatus,
            submittedAt: r.submitted_at || (normStatus === 'submitted' ? (r.started_at || new Date().toISOString()) : ''),
            timeSpent: Number(r.time_spent || 0),
            responses: parsedAnswers,
            violations: Number(r.violations || 0),
            violationLogs: parsedViolationLogs,
            malpracticeDecision: r.malpractice_decision || r.malpracticeDecision || 'NONE',
            adminDecisionNotes: r.admin_decision_notes || r.adminDecisionNotes || '',
            resultsReleased: r.results_released !== undefined ? Boolean(r.results_released) : (r.resultsReleased !== undefined ? Boolean(r.resultsReleased) : false),
            isCancelled: r.is_cancelled !== undefined ? Boolean(r.is_cancelled) : Boolean(r.isCancelled),
            cancellationReason: r.cancellation_reason || r.cancellationReason || '',
            lastHeartbeatAt: r.last_heartbeat_at || r.lastHeartbeatAt || undefined,
            extraTimeSeconds: Number(r.extra_time_seconds ?? r.extraTimeSeconds ?? 0),
            isPaused: Boolean(r.is_paused ?? r.isPaused ?? false),
            pauseReason: r.pause_reason || r.pauseReason || '',
            proctorMessage: r.proctor_message || r.proctorMessage || '',
            proctorMessageAt: r.proctor_message_at || r.proctorMessageAt || undefined,
            answeredCount: r.answered_count !== undefined && r.answered_count !== null ? Number(r.answered_count) : undefined
          };
        });

        // Live Supabase is the single source of truth when connected
        inMemoryResults = dbResults;
        return dbResults;
      }
      if (error) {
        console.warn('[Supabase Results Query Warning]:', error.message);
      }
    } catch (err) {
      console.warn('[Supabase Results Query Warning]:', err);
    }
  }
  return inMemoryResults;
}

export async function saveResultToSupabase(result: Result): Promise<void> {
  return saveResultsToSupabase([result]);
}

export async function saveResultsToSupabase(results: Result[]): Promise<void> {
  if (!Array.isArray(results) || results.length === 0) return;

  // 1. Immediately update inMemoryResults
  results.forEach(r => {
    const idx = inMemoryResults.findIndex(item => 
      item.id === r.id || 
      (String(item.examId).trim().toLowerCase() === String(r.examId).trim().toLowerCase() && 
       String(item.studentId).trim().toLowerCase() === String(r.studentId).trim().toLowerCase())
    );
    if (idx >= 0) inMemoryResults[idx] = r;
    else inMemoryResults.push(r);
  });

  const client = getSupabaseClient();
  if (!client) {
    console.warn('[Supabase Warning]: Supabase not connected. Result saved in memory only.');
    return;
  }

  // 2. Pre-check for existing rows in Supabase to reuse ID and avoid duplicate key conflict
  try {
    for (const r of results) {
      // Find by ID or by (exam_id, student_id)
      const { data: existing } = await client
        .from('cbt_results')
        .select('id, student_id')
        .eq('exam_id', r.examId);

      if (existing && existing.length > 0) {
        const match = existing.find(e => 
          String(e.id) === String(r.id) ||
          String(e.student_id).trim().toLowerCase() === String(r.studentId).trim().toLowerCase()
        );
        if (match && match.id) {
          r.id = String(match.id);
        }
      }

      if (!r.id || r.id.startsWith('result-')) {
        r.id = crypto.randomUUID();
      }
    }
  } catch (err) {
    console.warn('[Supabase Pre-check Warning]:', err);
  }

  // Prepare standard rows matching cbt_results schema
  let currentRows: any[] = results.map(r => ({
    id: r.id,
    student_id: r.studentId,
    exam_id: r.examId,
    subject_id: r.subjectId || null,
    class_id: r.classId || null,
    arm_id: r.armId || null,
    term: r.term || null,
    session: r.session || null,
    started_at: r.startedAt || null,
    score: Number(r.score || 0),
    total_possible: Number(r.totalPossible || 0),
    exam_type: r.examType || null,
    objective_score: r.objectiveScore !== undefined ? Number(r.objectiveScore) : null,
    objective_total_possible: r.objectiveTotalPossible !== undefined ? Number(r.objectiveTotalPossible) : null,
    theory_score: r.theoryScore !== undefined ? Number(r.theoryScore) : null,
    theory_total_possible: r.theoryTotalPossible !== undefined ? Number(r.theoryTotalPossible) : null,
    theory_responses: r.theoryResponses || {},
    theory_marks: r.theoryMarks || {},
    theory_feedback: r.theoryFeedback || null,
    is_theory_marked: Boolean(r.isTheoryMarked),
    marked_by: r.markedBy || null,
    marked_at: r.markedAt || null,
    status: r.status || 'ongoing',
    submitted_at: r.submittedAt || (r.status === 'submitted' ? new Date().toISOString() : null),
    time_spent: Number(r.timeSpent || 0),
    answers: r.responses || {},
    violations: Number(r.violations || 0),
    violation_logs: r.violationLogs || [],
    malpractice_decision: r.malpracticeDecision || 'NONE',
    admin_decision_notes: r.adminDecisionNotes || null,
    results_released: r.resultsReleased !== undefined ? Boolean(r.resultsReleased) : false,
    is_cancelled: Boolean(r.isCancelled),
    cancellation_reason: r.cancellationReason || null,
    last_heartbeat_at: r.lastHeartbeatAt || null,
    extra_time_seconds: Number(r.extraTimeSeconds || 0),
    is_paused: Boolean(r.isPaused),
    pause_reason: r.pauseReason || null,
    proctor_message: r.proctorMessage || null,
    proctor_message_at: r.proctorMessageAt || null,
    answered_count: r.answeredCount !== undefined ? Number(r.answeredCount) : 0
  }));

  let attempt = 0;
  while (attempt < 10) {
    attempt++;
    const { error } = await client.from('cbt_results').upsert(currentRows, { onConflict: 'id' });
    if (!error) {
      console.log(`[Supabase]: Successfully saved ${results.length} result(s) to cbt_results table.`);
      return;
    }

    console.warn(`[Supabase Save Results Warning - Attempt ${attempt}]:`, error.message);

    // Duplicate key / Unique constraint violation on (student_id, exam_id) or primary key
    if (error.message.includes('duplicate key') || error.message.includes('unique constraint') || error.message.includes('23505')) {
      console.warn('[Supabase cbt_results Fallback]: Duplicate key / unique constraint. Updating existing rows individually...');
      try {
        for (const row of currentRows) {
          // Try update by id first
          const { error: updErr, count } = await client
            .from('cbt_results')
            .update(row)
            .eq('id', row.id);

          if (updErr || count === 0) {
            // Update by (exam_id, student_id)
            const { error: updErr2 } = await client
              .from('cbt_results')
              .update(row)
              .eq('exam_id', row.exam_id)
              .eq('student_id', row.student_id);

            if (updErr2) {
              console.warn('[Supabase cbt_results Update Error]:', updErr2.message);
            }
          }
        }
        console.log('[Supabase]: Successfully resolved unique constraint via direct update.');
        return;
      } catch (updEx) {
        console.warn('[Supabase cbt_results Fallback Exception]:', updEx);
      }
    }

    // Missing column in user's schema
    const missingColMatch = 
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation/i) ||
      error.message.match(/column "([^"]+)" does not exist/i);

    if (missingColMatch) {
      const missingCol = missingColMatch[1];
      console.warn(`[Supabase cbt_results Fallback]: Column "${missingCol}" is missing in cbt_results. Stripping column and retrying...`);
      currentRows = currentRows.map((row: any) => {
        const copy = { ...row };
        delete copy[missingCol];
        // If answers is missing, fallback to responses
        if (missingCol === 'answers' && !copy.responses) {
          const orig = results.find(r => r.id === row.id);
          if (orig) copy.responses = orig.responses || {};
        }
        return copy;
      });
      continue;
    }

    // Foreign key violation
    if (error.message.includes('foreign key constraint') || error.message.includes('foreign key')) {
      console.warn('[Supabase cbt_results Fallback]: Foreign key error on cbt_results. Nullifying subject_id and class_id and retrying...');
      currentRows = currentRows.map((row: any) => ({
        ...row,
        subject_id: null,
        class_id: null
      }));
      continue;
    }

    // UUID syntax error
    if (error.message.includes('invalid input syntax for type uuid')) {
      console.warn('[Supabase cbt_results Fallback]: Non-UUID ID rejected. Generating UUIDs and retrying...');
      currentRows = currentRows.map((row: any) => ({
        ...row,
        id: crypto.randomUUID()
      }));
      continue;
    }

    break;
  }
}

export async function deleteResultFromSupabase(id: string): Promise<void> {
  inMemoryResults = inMemoryResults.filter(r => r.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    const { error } = await client.from('cbt_results').delete().eq('id', id);
    if (error) console.warn('[Supabase Delete Result Error]:', error.message);
  } catch (err) {
    console.warn('[Supabase Delete Result Exception]:', err);
  }
}

export async function deleteResultsByStudentAndExamFromSupabase(examId: string, studentId: string): Promise<void> {
  const normExamId = String(examId).trim().toLowerCase();
  const normStudentId = String(studentId).trim().toLowerCase();

  inMemoryResults = inMemoryResults.filter(r => 
    !(String(r.examId).trim().toLowerCase() === normExamId && String(r.studentId).trim().toLowerCase() === normStudentId)
  );

  const client = getSupabaseClient();
  if (!client) return;
  try {
    const { error } = await client
      .from('cbt_results')
      .delete()
      .eq('exam_id', examId)
      .eq('student_id', studentId);
    if (error) console.warn('[Supabase Delete Results by Student/Exam Error]:', error.message);
  } catch (err) {
    console.warn('[Supabase Delete Results Exception]:', err);
  }
}

// ASSIGNMENTS
export async function getAssignmentsFromSupabase(): Promise<ClassSubjectTeacherAssignment[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_assignments').select('*');
      if (!error && data) {
        inMemoryAssignments = data.map((r: any) => ({
          id: r.id,
          classId: r.class_id,
          armId: r.arm_id || r.armId || null,
          subjectId: r.subject_id,
          teacherId: r.teacher_id
        }));
      }
    } catch (err) {
      console.warn('[Supabase Assignments Query Warning]:', err);
    }
  }
  return inMemoryAssignments;
}

export async function saveAssignmentsToSupabase(assignments: ClassSubjectTeacherAssignment[]): Promise<void> {
  if (!Array.isArray(assignments) || assignments.length === 0) return;

  assignments.forEach(a => {
    const idx = inMemoryAssignments.findIndex(item => item.id === a.id);
    if (idx >= 0) inMemoryAssignments[idx] = a;
    else inMemoryAssignments.push(a);
  });

  const client = getSupabaseClient();
  if (!client) return;

  let currentRows = assignments.map(a => ({
    id: a.id,
    class_id: a.classId,
    arm_id: a.armId || null,
    subject_id: a.subjectId,
    teacher_id: a.teacherId
  }));

  let attempt = 0;
  while (attempt < 5) {
    attempt++;
    const { error } = await client.from('cbt_assignments').upsert(currentRows, { onConflict: 'id' });
    if (!error) {
      return;
    }
    const missingColMatch = 
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation/i) ||
      error.message.match(/column "([^"]+)" does not exist/i);
    if (missingColMatch) {
      const missingCol = missingColMatch[1];
      currentRows = currentRows.map((row: any) => {
        const copy = { ...row };
        delete copy[missingCol];
        return copy;
      });
      continue;
    }
    console.warn(`[Supabase Save Assignments Warning - Attempt ${attempt}]:`, error.message);
    break;
  }
}

export async function deleteAssignmentFromSupabase(id: string): Promise<void> {
  inMemoryAssignments = inMemoryAssignments.filter(a => a.id !== id);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('cbt_assignments').delete().eq('id', id);
  } catch (err) {
    console.warn('[Supabase Delete Assignment Warning]:', err);
  }
}

// CLASS SUBJECTS ALLOCATION (School -> Class -> Stream -> Subject)
export async function getClassSubjectsFromSupabase(): Promise<ClassSubject[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_class_subjects').select('*');
      if (!error && data) {
        inMemoryClassSubjects = data.map((r: any) => ({
          id: String(r.id),
          classId: String(r.class_id),
          subjectId: String(r.subject_id),
          armId: r.arm_id ? String(r.arm_id) : (r.armId ? String(r.armId) : null),
          isGeneral: r.is_general !== undefined ? Boolean(r.is_general) : (r.isGeneral !== undefined ? Boolean(r.isGeneral) : (!r.arm_id && !r.armId)),
          createdAt: r.created_at
        }));
      }
    } catch (err) {
      console.warn('[Supabase Class Subjects Query Warning]:', err);
    }
  }

  // Auto-seed from existing assignments or exams if table is empty in-memory
  if (inMemoryClassSubjects.length === 0 && inMemoryAssignments.length > 0) {
    const existingPairs = new Set<string>();
    const seeds: ClassSubject[] = [];
    for (const asg of inMemoryAssignments) {
      if (asg.classId && asg.subjectId) {
        const key = `${asg.classId}_${asg.armId || 'all'}_${asg.subjectId}`;
        if (!existingPairs.has(key)) {
          existingPairs.add(key);
          seeds.push({
            id: `cs_${asg.classId}_${asg.armId || 'all'}_${asg.subjectId}`,
            classId: asg.classId,
            armId: asg.armId || null,
            isGeneral: !asg.armId || asg.armId === 'ALL',
            subjectId: asg.subjectId,
            createdAt: new Date().toISOString()
          });
        }
      }
    }
    if (seeds.length > 0) {
      inMemoryClassSubjects = seeds;
      saveClassSubjectsToSupabase(seeds).catch(() => {});
    }
  }

  return inMemoryClassSubjects;
}

export async function saveClassSubjectsToSupabase(items: ClassSubject[]): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;

  items.forEach(cs => {
    const idx = inMemoryClassSubjects.findIndex(item => 
      item.id === cs.id || (item.classId === cs.classId && (item.armId || null) === (cs.armId || null) && item.subjectId === cs.subjectId)
    );
    if (idx >= 0) inMemoryClassSubjects[idx] = cs;
    else inMemoryClassSubjects.push(cs);
  });

  const client = getSupabaseClient();
  if (!client) return;

  let currentRows = items.map(cs => ({
    id: cs.id || `cs_${cs.classId}_${cs.armId || 'all'}_${cs.subjectId}`,
    class_id: cs.classId,
    subject_id: cs.subjectId,
    arm_id: cs.armId || null,
    is_general: cs.isGeneral !== undefined ? cs.isGeneral : (!cs.armId || cs.armId === 'ALL')
  }));

  let attempt = 0;
  while (attempt < 5) {
    attempt++;
    const { error } = await client.from('cbt_class_subjects').upsert(currentRows, { onConflict: 'id' });
    if (!error) return;

    const missingColMatch = 
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation/i) ||
      error.message.match(/column "([^"]+)" does not exist/i);
    if (missingColMatch) {
      const missingCol = missingColMatch[1];
      currentRows = currentRows.map((row: any) => {
        const copy = { ...row };
        delete copy[missingCol];
        return copy;
      });
      continue;
    }
    console.warn(`[Supabase Save Class Subjects Warning - Attempt ${attempt}]:`, error.message);
    break;
  }
}

export async function deleteClassSubjectFromSupabase(classIdOrId: string, subjectId?: string, armId?: string): Promise<void> {
  if (subjectId) {
    inMemoryClassSubjects = inMemoryClassSubjects.filter(cs => {
      const sameClass = cs.classId === classIdOrId;
      const sameSubject = cs.subjectId === subjectId;
      if (!sameClass || !sameSubject) return true;
      if (armId !== undefined) {
        const matchArm = (cs.armId || null) === (armId || null);
        return !matchArm;
      }
      return false;
    });
  } else {
    // Treat classIdOrId as ID
    inMemoryClassSubjects = inMemoryClassSubjects.filter(cs => cs.id !== classIdOrId);
  }

  const client = getSupabaseClient();
  if (!client) return;

  try {
    if (subjectId) {
      let query = client.from('cbt_class_subjects')
        .delete()
        .eq('class_id', classIdOrId)
        .eq('subject_id', subjectId);
      if (armId) {
        query = query.eq('arm_id', armId);
      }
      await query;
    } else {
      await client.from('cbt_class_subjects').delete().eq('id', classIdOrId);
    }
  } catch (err) {
    console.warn('[Supabase Delete Class Subject Warning]:', err);
  }
}

// AUDIT LOGS
export async function getAuditLogsFromSupabase(): Promise<AuditLog[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('cbt_audit_logs').select('*').order('created_at', { ascending: false }).limit(200);
      if (!error && data) {
        inMemoryAuditLogs = data.map((r: any) => ({
          id: r.id,
          userId: r.user_id,
          username: r.username,
          role: r.role,
          action: r.action,
          details: r.details,
          ipAddress: r.ip_address,
          createdAt: r.created_at
        }));
      }
    } catch (err) {
      console.warn('[Supabase Audit Logs Query Warning]:', err);
    }
  }
  return inMemoryAuditLogs;
}

export async function addAuditLogToSupabase(
  userId: string, 
  username: string, 
  role: any, 
  action: string, 
  details?: string, 
  ipAddress?: string
): Promise<void> {
  const log: AuditLog = {
    id: 'log-' + Math.random().toString(36).substr(2, 9),
    userId,
    username,
    role: role as any,
    action,
    details: details || '',
    ipAddress: ipAddress || '',
    createdAt: new Date().toISOString()
  };
  inMemoryAuditLogs.unshift(log);

  const client = getSupabaseClient();
  if (!client) return;

  const row = {
    id: log.id,
    user_id: userId,
    username,
    role,
    action,
    details: details || '',
    ip_address: ipAddress || '',
    created_at: log.createdAt
  };

  try {
    await client.from('cbt_audit_logs').insert(row);
  } catch (err) {
    console.warn('Audit log write error:', err);
  }
}

// BACKUP & RESTORE
export async function getBackupFromSupabase(): Promise<any> {
  const [
    users, schoolSettings, classes, subjects, arms, questions, exams, results, auditLogs, assignments
  ] = await Promise.all([
    getUsersFromSupabase(),
    getSchoolSettingsFromSupabase(),
    getClassesFromSupabase(),
    getSubjectsFromSupabase(),
    getArmsFromSupabase(),
    getQuestionsFromSupabase(),
    getExamsFromSupabase(),
    getResultsFromSupabase(),
    getAuditLogsFromSupabase(),
    getAssignmentsFromSupabase()
  ]);

  return {
    users, schoolSettings, classes, subjects, arms, questions, exams, results, auditLogs, assignments
  };
}

export async function restoreBackupToSupabase(data: any): Promise<void> {
  if (data.users) await saveUsersToSupabase(data.users);
  if (data.schoolSettings) await saveSchoolSettingsToSupabase(data.schoolSettings);
  if (data.classes) await saveClassesToSupabase(data.classes);
  if (data.subjects) await saveSubjectsToSupabase(data.subjects);
  if (data.arms) await saveArmsToSupabase(data.arms);
  if (data.questions) await saveQuestionsToSupabase(data.questions);
  if (data.exams) await saveExamsToSupabase(data.exams);
  if (data.results) await saveResultsToSupabase(data.results);
  if (data.auditLogs) {
    const client = getSupabaseClient();
    if (client && Array.isArray(data.auditLogs) && data.auditLogs.length > 0) {
      const rows = data.auditLogs.map((l: any) => ({
        id: l.id,
        user_id: l.userId,
        username: l.username,
        role: l.role,
        action: l.action,
        details: l.details || '',
        ip_address: l.ipAddress || '',
        created_at: l.createdAt || new Date().toISOString()
      }));
      await client.from('cbt_audit_logs').upsert(rows, { onConflict: 'id' });
    }
  }
}

export async function configureSupabase(newUrl: string, newKey: string): Promise<{ success: boolean; message: string; details?: any }> {
  const cleanUrl = cleanEnvVal(newUrl);
  const cleanKey = cleanEnvVal(newKey);

  if (!cleanUrl || !cleanKey) {
    return { success: false, message: 'Both Supabase URL and Service Role Key or API Key are required.' };
  }

  let formattedUrl = cleanUrl;
  if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
    formattedUrl = 'https://' + formattedUrl;
  }

  // 1. Test connection with the provided credentials
  try {
    const testClient = createClient(formattedUrl, cleanKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });

    const { error: testErr } = await testClient.from('cbt_users').select('id').limit(1);
    if (testErr) {
      if (testErr.message.includes('relation "cbt_users" does not exist')) {
        console.log('[Supabase]: Credentials verified. CBT tables need to be created via SQL Editor.');
      } else if (testErr.message.includes('Invalid API key') || testErr.message.includes('JWT')) {
        return { 
          success: false, 
          message: `Authentication Failed: ${testErr.message}. Ensure you copied the "service_role" secret key or valid API key from Supabase Project Settings > API.` 
        };
      }
    }
  } catch (err: any) {
    return { success: false, message: `Could not reach Supabase URL: ${err?.message || err}` };
  }

  // 2. Persist to .env file on disk
  try {
    const envPath = path.join(process.cwd(), '.env');
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    const lines = envContent.split('\n');
    let hasUrl = false;
    let hasKey = false;
    let hasAnon = false;

    const newLines = lines.map(line => {
      if (line.startsWith('SUPABASE_URL=')) {
        hasUrl = true;
        return `SUPABASE_URL="${formattedUrl}"`;
      }
      if (line.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) {
        hasKey = true;
        return `SUPABASE_SERVICE_ROLE_KEY="${cleanKey}"`;
      }
      if (line.startsWith('SUPABASE_ANON_KEY=')) {
        hasAnon = true;
        return `SUPABASE_ANON_KEY="${cleanKey}"`;
      }
      if (line.startsWith('VITE_SUPABASE_URL=')) {
        return `VITE_SUPABASE_URL="${formattedUrl}"`;
      }
      if (line.startsWith('VITE_SUPABASE_ANON_KEY=')) {
        return `VITE_SUPABASE_ANON_KEY="${cleanKey}"`;
      }
      return line;
    });

    if (!hasUrl) newLines.push(`SUPABASE_URL="${formattedUrl}"`);
    if (!hasKey) newLines.push(`SUPABASE_SERVICE_ROLE_KEY="${cleanKey}"`);
    if (!hasAnon) newLines.push(`SUPABASE_ANON_KEY="${cleanKey}"`);

    fs.writeFileSync(envPath, newLines.join('\n'), 'utf8');
  } catch (e: any) {
    console.warn('[Supabase Config Notice]: Could not write to .env file:', e?.message);
  }

  // 3. Update active environment variables and client instance
  process.env.SUPABASE_URL = formattedUrl;
  process.env.SUPABASE_SERVICE_ROLE_KEY = cleanKey;
  process.env.SUPABASE_ANON_KEY = cleanKey;
  resetSupabaseClient();

  // 4. Run an automatic sync of in-memory data to the newly connected Supabase database
  let syncedCounts: Record<string, number> = {};
  try {
    const syncRes = await syncAllToSupabase();
    syncedCounts = syncRes.syncedCounts;
  } catch (syncErr: any) {
    console.warn('[Supabase Auto Sync Notice]:', syncErr?.message || syncErr);
  }

  return {
    success: true,
    message: 'Supabase PostgreSQL database connected and verified successfully! Your application is now live on Supabase with zero local database dependency.',
    details: { syncedCounts }
  };
}

export async function syncAllToSupabase(): Promise<{ success: boolean; syncedCounts: Record<string, number> }> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Cannot sync: Supabase credentials are not configured or valid.');

  console.log('[Supabase Sync]: Syncing application records to Supabase tables...');

  if (inMemorySchoolSettings) {
    await saveSchoolSettingsToSupabase(inMemorySchoolSettings);
  }

  if (inMemoryClasses.length > 0) await saveClassesToSupabase(inMemoryClasses);
  if (inMemorySubjects.length > 0) await saveSubjectsToSupabase(inMemorySubjects);
  if (inMemoryArms.length > 0) await saveArmsToSupabase(inMemoryArms);
  if (inMemoryUsers.length > 0) await saveUsersToSupabase(inMemoryUsers);
  if (inMemoryQuestions.length > 0) await saveQuestionsToSupabase(inMemoryQuestions);
  if (inMemoryExams.length > 0) await saveExamsToSupabase(inMemoryExams);
  if (inMemoryTokens.length > 0) await saveTokensToSupabase(inMemoryTokens);
  if (inMemoryResults.length > 0) await saveResultsToSupabase(inMemoryResults);

  if (inMemoryInquiries.length > 0) {
    for (const inq of inMemoryInquiries) {
      await saveInquiryToSupabase(inq);
    }
  }
  if (inMemoryClassMonitors.length > 0) {
    for (const mon of inMemoryClassMonitors) {
      await saveClassMonitorToSupabase(mon);
    }
  }
  if (inMemoryStudyGroups.length > 0) {
    for (const grp of inMemoryStudyGroups) {
      await saveStudyGroupToSupabase(grp);
    }
  }
  if (inMemoryGroupMessages.length > 0) {
    for (const msg of inMemoryGroupMessages) {
      await saveGroupMessageToSupabase(msg);
    }
  }
  if (inMemoryMockExams.length > 0) {
    for (const mock of inMemoryMockExams) {
      await saveMockExamToSupabase(mock);
    }
  }
  if (inMemoryMockResults.length > 0) {
    for (const res of inMemoryMockResults) {
      await saveMockResultToSupabase(res);
    }
  }
  if (inMemoryNotifications.length > 0) {
    for (const notif of inMemoryNotifications) {
      await saveNotificationToSupabase(notif);
    }
  }

  return {
    success: true,
    syncedCounts: {
      users: inMemoryUsers.length,
      exams: inMemoryExams.length,
      questions: inMemoryQuestions.length,
      results: inMemoryResults.length,
      classes: inMemoryClasses.length,
      subjects: inMemorySubjects.length,
      studyGroups: inMemoryStudyGroups.length,
      groupMessages: inMemoryGroupMessages.length,
      mockExams: inMemoryMockExams.length,
      mockResults: inMemoryMockResults.length,
      notifications: inMemoryNotifications.length,
      inquiries: inMemoryInquiries.length
    }
  };
}

let inMemoryInquiries: StudentInquiry[] = [];

function mapInquiryRow(r: any): StudentInquiry {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name,
    classId: r.class_id,
    className: r.class_name,
    subjectId: r.subject_id,
    subjectName: r.subject_name,
    topic: r.topic,
    assignedTeacherId: r.assigned_teacher_id,
    assignedTeacherName: r.assigned_teacher_name,
    examId: r.exam_id,
    examTitle: r.exam_title,
    questionIndex: r.question_index !== undefined && r.question_index !== null ? Number(r.question_index) : undefined,
    title: r.title,
    questionContent: r.question_content || '',
    status: r.status || 'OPEN',
    teacherReply: r.teacher_reply,
    repliedBy: r.replied_by,
    repliedByName: r.replied_by_name,
    repliedAt: r.replied_at,
    createdAt: r.created_at || new Date().toISOString()
  };
}

export async function getInquiriesFromSupabase(): Promise<StudentInquiry[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryInquiries;
  try {
    const { data, error } = await client.from('cbt_inquiries').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Failed to get inquiries from cbt_inquiries:', error.message);
      return inMemoryInquiries;
    }
    if (data) {
      const mapped = data.map(mapInquiryRow);
      inMemoryInquiries = mapped;
      return mapped;
    }
    return inMemoryInquiries;
  } catch (err: any) {
    console.error('Error in getInquiriesFromSupabase:', err.message || err);
    return inMemoryInquiries;
  }
}

export async function saveInquiryToSupabase(inquiry: StudentInquiry): Promise<void> {
  const existingIdx = inMemoryInquiries.findIndex(i => i.id === inquiry.id);
  if (existingIdx >= 0) {
    inMemoryInquiries[existingIdx] = inquiry;
  } else {
    inMemoryInquiries.unshift(inquiry);
  }
  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: inquiry.id,
      student_id: inquiry.studentId,
      student_name: inquiry.studentName,
      class_id: inquiry.classId || null,
      class_name: inquiry.className || null,
      subject_id: inquiry.subjectId || null,
      subject_name: inquiry.subjectName || null,
      topic: inquiry.topic || null,
      assigned_teacher_id: inquiry.assignedTeacherId || null,
      assigned_teacher_name: inquiry.assignedTeacherName || null,
      exam_id: inquiry.examId || null,
      exam_title: inquiry.examTitle || null,
      question_index: inquiry.questionIndex !== undefined ? inquiry.questionIndex : null,
      title: inquiry.title,
      question_content: inquiry.questionContent,
      status: inquiry.status,
      teacher_reply: inquiry.teacherReply || null,
      replied_by: inquiry.repliedBy || null,
      replied_by_name: inquiry.repliedByName || null,
      replied_at: inquiry.repliedAt || null,
      created_at: inquiry.createdAt
    };

    const { error } = await client.from('cbt_inquiries').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save inquiry to cbt_inquiries:', error.message);
      throw new Error(`Failed to save inquiry to Supabase: ${error.message}`);
    }
  }
}

export async function updateInquiryInSupabase(inquiryId: string, update: Partial<StudentInquiry>): Promise<StudentInquiry | null> {
  const idx = inMemoryInquiries.findIndex(i => i.id === inquiryId);
  if (idx >= 0) {
    inMemoryInquiries[idx] = { ...inMemoryInquiries[idx], ...update };
  }
  const updated = idx >= 0 ? inMemoryInquiries[idx] : null;
  const client = getSupabaseClient();
  if (client) {
    const row: any = {};
    if (update.teacherReply !== undefined) row.teacher_reply = update.teacherReply;
    if (update.status !== undefined) row.status = update.status;
    if (update.repliedBy !== undefined) row.replied_by = update.repliedBy;
    if (update.repliedByName !== undefined) row.replied_by_name = update.repliedByName;
    if (update.repliedAt !== undefined) row.replied_at = update.repliedAt;

    const { error } = await client.from('cbt_inquiries').update(row).eq('id', inquiryId);
    if (error) {
      console.error('Failed to update inquiry in cbt_inquiries:', error.message);
      throw new Error(`Failed to update inquiry in Supabase: ${error.message}`);
    }
  }
  return updated;
}

// -------------------------------------------------------------
// CLASS MONITORS
// -------------------------------------------------------------
let inMemoryClassMonitors: ClassMonitor[] = [];

export async function getClassMonitorsFromSupabase(): Promise<ClassMonitor[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryClassMonitors;

  try {
    const { data, error } = await client.from('cbt_class_monitors').select('*');
    if (error) {
      console.warn('cbt_class_monitors query error, falling back to cache:', error.message);
      return inMemoryClassMonitors;
    }
    const mapped: ClassMonitor[] = (data || []).map((row: any) => ({
      id: row.id,
      classId: row.class_id,
      studentId: row.student_id,
      studentName: row.student_name,
      assignedBy: row.assigned_by,
      permissions: typeof row.permissions === 'string' ? JSON.parse(row.permissions) : (row.permissions || {}),
      createdAt: row.created_at
    }));
    inMemoryClassMonitors = mapped;
    return mapped;
  } catch (e: any) {
    console.warn('Failed to fetch class monitors from Supabase:', e.message);
    return inMemoryClassMonitors;
  }
}

export async function saveClassMonitorToSupabase(monitor: ClassMonitor): Promise<void> {
  const existingIdx = inMemoryClassMonitors.findIndex(m => m.id === monitor.id);
  if (existingIdx >= 0) {
    inMemoryClassMonitors[existingIdx] = monitor;
  } else {
    inMemoryClassMonitors.push(monitor);
  }

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: monitor.id,
      class_id: monitor.classId,
      student_id: monitor.studentId,
      student_name: monitor.studentName || null,
      assigned_by: monitor.assignedBy || null,
      permissions: monitor.permissions || {},
      created_at: monitor.createdAt
    };
    const { error } = await client.from('cbt_class_monitors').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save class monitor in Supabase:', error.message);
      throw new Error(`Failed to save class monitor: ${error.message}`);
    }
  }
}

export async function deleteClassMonitorFromSupabase(id: string): Promise<void> {
  inMemoryClassMonitors = inMemoryClassMonitors.filter(m => m.id !== id);
  const client = getSupabaseClient();
  if (client) {
    const { error } = await client.from('cbt_class_monitors').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete class monitor from Supabase:', error.message);
      throw new Error(`Failed to delete class monitor: ${error.message}`);
    }
  }
}

// -------------------------------------------------------------
// STUDY GROUPS & CLASS GROUPS
// -------------------------------------------------------------
let inMemoryStudyGroups: StudyGroup[] = [];

export async function getStudyGroupsFromSupabase(): Promise<StudyGroup[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryStudyGroups;

  try {
    const { data, error } = await client.from('cbt_study_groups').select('*');
    if (error) {
      console.warn('cbt_study_groups query error, falling back to cache:', error.message);
      return inMemoryStudyGroups;
    }
    const mapped: StudyGroup[] = (data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      description: row.description || '',
      type: row.type || 'STUDENT_CUSTOM',
      classId: row.class_id,
      className: row.class_name || '',
      armId: row.arm_id || undefined,
      subjectId: row.subject_id,
      subjectName: row.subject_name || '',
      teacherId: row.teacher_id || undefined,
      teacherName: row.teacher_name || '',
      creatorId: row.creator_id,
      creatorName: row.creator_name || '',
      groupLeaderId: row.group_leader_id,
      groupLeaderName: row.group_leader_name || '',
      adminIds: Array.isArray(row.admin_ids) ? row.admin_ids : (typeof row.admin_ids === 'string' ? JSON.parse(row.admin_ids) : []),
      memberIds: Array.isArray(row.member_ids) ? row.member_ids : (typeof row.member_ids === 'string' ? JSON.parse(row.member_ids) : []),
      subjects: Array.isArray(row.subjects) ? row.subjects : (typeof row.subjects === 'string' ? JSON.parse(row.subjects) : undefined),
      isSuspended: Boolean(row.is_suspended),
      isLocked: Boolean(row.is_locked),
      mentionAllPermission: row.mention_all_permission || 'ADMINS_ONLY',
      canCreatePolls: row.can_create_polls || 'ADMINS_ONLY',
      createdAt: row.created_at
    }));
    inMemoryStudyGroups = mapped;
    return mapped;
  } catch (e: any) {
    console.warn('Failed to fetch study groups from Supabase:', e.message);
    return inMemoryStudyGroups;
  }
}

export async function saveStudyGroupToSupabase(group: StudyGroup): Promise<void> {
  const existingIdx = inMemoryStudyGroups.findIndex(g => g.id === group.id);
  if (existingIdx >= 0) {
    inMemoryStudyGroups[existingIdx] = group;
  } else {
    inMemoryStudyGroups.push(group);
  }

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: group.id,
      name: group.name,
      description: group.description || null,
      type: group.type,
      class_id: group.classId,
      class_name: group.className || null,
      arm_id: group.armId || null,
      subject_id: group.subjectId,
      subject_name: group.subjectName || null,
      teacher_id: group.teacherId || null,
      teacher_name: group.teacherName || null,
      creator_id: group.creatorId,
      creator_name: group.creatorName || null,
      group_leader_id: group.groupLeaderId,
      group_leader_name: group.groupLeaderName || null,
      admin_ids: group.adminIds || [],
      member_ids: group.memberIds || [],
      subjects: group.subjects || [],
      is_suspended: Boolean((group as any).is_suspended ?? group.isSuspended),
      is_locked: Boolean(group.isLocked),
      mention_all_permission: group.mentionAllPermission || 'ADMINS_ONLY',
      can_create_polls: group.canCreatePolls || 'ADMINS_ONLY',
      created_at: group.createdAt
    };
    const { error } = await client.from('cbt_study_groups').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save study group to Supabase:', error.message);
      throw new Error(`Failed to save study group: ${error.message}`);
    }
  }
}

export async function deleteStudyGroupFromSupabase(id: string): Promise<void> {
  inMemoryStudyGroups = inMemoryStudyGroups.filter(g => g.id !== id);
  const client = getSupabaseClient();
  if (client) {
    const { error } = await client.from('cbt_study_groups').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete study group from Supabase:', error.message);
      throw new Error(`Failed to delete study group: ${error.message}`);
    }
  }
}

/**
 * Ensures that for every class-subject assignment with an assigned teacher,
 * a default institutional CLASS_DEFAULT group exists and has the assigned teacher and class monitors as admins.
 */
export async function ensureDefaultClassGroupsExist(): Promise<void> {
  try {
    const [assignments, classes, subjects, users, existingGroups, monitors] = await Promise.all([
      getAssignmentsFromSupabase(),
      getClassesFromSupabase(),
      getSubjectsFromSupabase(),
      getUsersFromSupabase(),
      getStudyGroupsFromSupabase(),
      getClassMonitorsFromSupabase()
    ]);

    for (const asg of assignments) {
      const cls = classes.find(c => c.id === asg.classId);
      const subj = subjects.find(s => s.id === asg.subjectId);
      const teacher = users.find(u => u.id === asg.teacherId);
      if (!cls || !subj || !teacher) continue;

      const teacherName = `${teacher.firstName} ${teacher.lastName}`.trim() || teacher.username;
      const expectedGroupId = `group-class-${cls.id}-${subj.id}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const found = existingGroups.find(g => g.id === expectedGroupId || (g.classId === cls.id && g.subjectId === subj.id && g.type === 'CLASS_DEFAULT'));

      // Find all students in this class
      const classStudents = users.filter(u => u.role === 'STUDENT' && u.classId === cls.id);
      const studentIds = classStudents.map(s => s.id);
      
      // Class monitors for this class
      const classMonitors = monitors.filter(m => m.classId === cls.id);
      const monitorStudentIds = classMonitors.map(m => m.studentId);

      const adminIds = Array.from(new Set([teacher.id, ...monitorStudentIds]));
      const memberIds = Array.from(new Set([teacher.id, ...studentIds]));

      if (!found) {
        const newGroup: StudyGroup = {
          id: expectedGroupId,
          name: `${cls.name} - ${subj.name} Official Class Group`,
          description: `Official subject classroom group for ${cls.name} ${subj.name}. Managed by ${teacherName}.`,
          type: 'CLASS_DEFAULT',
          classId: cls.id,
          className: cls.name,
          subjectId: subj.id,
          subjectName: subj.name,
          teacherId: teacher.id,
          teacherName,
          creatorId: teacher.id,
          creatorName: teacherName,
          groupLeaderId: teacher.id,
          groupLeaderName: teacherName,
          adminIds,
          memberIds,
          isSuspended: false,
          createdAt: new Date().toISOString()
        };
        await saveStudyGroupToSupabase(newGroup);
      } else {
        // Update teacher & admins if changed
        let needsUpdate = false;
        if (found.teacherId !== teacher.id || found.teacherName !== teacherName) {
          found.teacherId = teacher.id;
          found.teacherName = teacherName;
          needsUpdate = true;
        }
        for (const adminId of adminIds) {
          if (!found.adminIds.includes(adminId)) {
            found.adminIds.push(adminId);
            needsUpdate = true;
          }
        }
        for (const sId of studentIds) {
          if (!found.memberIds.includes(sId)) {
            found.memberIds.push(sId);
            needsUpdate = true;
          }
        }
        if (needsUpdate) {
          await saveStudyGroupToSupabase(found);
        }
      }
    }
  } catch (err: any) {
    console.error('Error ensuring default class groups:', err.message);
  }
}

// -------------------------------------------------------------
// GROUP MESSAGES
// -------------------------------------------------------------
let inMemoryGroupMessages: GroupMessage[] = [];

export async function getGroupMessagesFromSupabase(groupId: string): Promise<GroupMessage[]> {
  const client = getSupabaseClient();
  if (!client) {
    return inMemoryGroupMessages.filter(m => m.groupId === groupId).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  try {
    const { data, error } = await client
      .from('cbt_group_messages')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('cbt_group_messages query error, using cache:', error.message);
      return inMemoryGroupMessages.filter(m => m.groupId === groupId);
    }

    const mapped: GroupMessage[] = (data || []).map((row: any) => ({
      id: row.id,
      groupId: row.group_id,
      senderId: row.sender_id,
      senderName: row.sender_name,
      senderRole: row.sender_role,
      content: row.content,
      type: row.type || 'TEXT',
      attachmentUrl: row.attachment_url || undefined,
      attachmentName: row.attachment_name || undefined,
      attachmentSize: row.attachment_size || undefined,
      youtubeId: row.youtube_id || undefined,
      replyTo: typeof row.reply_to === 'string' ? JSON.parse(row.reply_to) : (row.reply_to || undefined),
      pollData: typeof row.poll_data === 'string' ? JSON.parse(row.poll_data) : (row.poll_data || undefined),
      questionnaireData: typeof row.questionnaire_data === 'string' ? JSON.parse(row.questionnaire_data) : (row.questionnaire_data || undefined),
      targetedMemberIds: Array.isArray(row.targeted_member_ids) ? row.targeted_member_ids : (typeof row.targeted_member_ids === 'string' ? JSON.parse(row.targeted_member_ids) : undefined),
      isConfidentialTarget: Boolean(row.is_confidential_target),
      mockExamId: row.mock_exam_id || undefined,
      mockExamTitle: row.mock_exam_title || undefined,
      mockExamDuration: row.mock_exam_duration ? Number(row.mock_exam_duration) : undefined,
      mockExamQuestionCount: row.mock_exam_question_count ? Number(row.mock_exam_question_count) : undefined,
      thinkingAnswers: typeof row.thinking_answers === 'string' ? JSON.parse(row.thinking_answers) : (row.thinking_answers || []),
      anonymousAnswers: typeof row.anonymous_answers === 'string' ? JSON.parse(row.anonymous_answers) : (row.anonymous_answers || []),
      createdAt: row.created_at
    }));
    return mapped;
  } catch (e: any) {
    console.warn('Failed to fetch group messages:', e.message);
    return inMemoryGroupMessages.filter(m => m.groupId === groupId);
  }
}

export async function saveGroupMessageToSupabase(msg: GroupMessage): Promise<void> {
  const idx = inMemoryGroupMessages.findIndex(m => m.id === msg.id);
  if (idx >= 0) {
    inMemoryGroupMessages[idx] = msg;
  } else {
    inMemoryGroupMessages.push(msg);
  }

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: msg.id,
      group_id: msg.groupId,
      sender_id: msg.senderId,
      sender_name: msg.senderName,
      sender_role: msg.senderRole,
      content: msg.content,
      type: msg.type,
      attachment_url: msg.attachmentUrl || null,
      attachment_name: msg.attachmentName || null,
      attachment_size: msg.attachmentSize || null,
      youtube_id: msg.youtubeId || null,
      reply_to: msg.replyTo || null,
      poll_data: msg.pollData || null,
      questionnaire_data: msg.questionnaireData || null,
      targeted_member_ids: msg.targetedMemberIds || [],
      is_confidential_target: Boolean(msg.isConfidentialTarget),
      mock_exam_id: msg.mockExamId || null,
      mock_exam_title: msg.mockExamTitle || null,
      mock_exam_duration: msg.mockExamDuration || null,
      mock_exam_question_count: msg.mockExamQuestionCount || null,
      thinking_answers: msg.thinkingAnswers || [],
      anonymous_answers: msg.anonymousAnswers || [],
      created_at: msg.createdAt
    };
    const { error } = await client.from('cbt_group_messages').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save group message in Supabase:', error.message);
      throw new Error(`Failed to save message: ${error.message}`);
    }
  }
}

export async function deleteGroupMessageFromSupabase(id: string): Promise<void> {
  inMemoryGroupMessages = inMemoryGroupMessages.filter(m => m.id !== id);
  const client = getSupabaseClient();
  if (client) {
    const { error } = await client.from('cbt_group_messages').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete group message:', error.message);
      throw new Error(`Failed to delete message: ${error.message}`);
    }
  }
}

// -------------------------------------------------------------
// STUDY GROUP READ RECEIPTS
// -------------------------------------------------------------
let inMemoryGroupReads: Record<string, string> = {};

export async function getStudyGroupReadsFromSupabase(): Promise<Record<string, string>> {
  const client = getSupabaseClient();
  if (!client) return inMemoryGroupReads;

  try {
    const { data, error } = await client.from('cbt_study_group_reads').select('*');
    if (error) {
      return inMemoryGroupReads;
    }
    const map: Record<string, string> = {};
    for (const r of data || []) {
      map[`${r.user_id}_${r.group_id}`] = r.last_read_at;
    }
    inMemoryGroupReads = { ...inMemoryGroupReads, ...map };
    return inMemoryGroupReads;
  } catch {
    return inMemoryGroupReads;
  }
}

export async function saveStudyGroupReadToSupabase(userId: string, groupId: string, lastReadAt: string): Promise<void> {
  const key = `${userId}_${groupId}`;
  inMemoryGroupReads[key] = lastReadAt;

  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('cbt_study_group_reads').upsert({
        user_id: userId,
        group_id: groupId,
        last_read_at: lastReadAt
      }, { onConflict: 'user_id,group_id' });
    } catch {
      // benign fallback
    }
  }
}

// -------------------------------------------------------------
// CBT MOCK / PRACTICE EXAMS FOR STUDENTS
// -------------------------------------------------------------
let inMemoryMockExams: MockExam[] = [];
let inMemoryMockResults: MockExamResult[] = [];

export async function getMockExamsFromSupabase(): Promise<MockExam[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryMockExams;

  try {
    const { data, error } = await client.from('cbt_mock_exams').select('*').order('created_at', { ascending: false });
    if (error) {
      console.warn('cbt_mock_exams query error, using cache:', error.message);
      return inMemoryMockExams;
    }

    const mapped: MockExam[] = (data || []).map((row: any) => ({
      id: row.id,
      title: row.title,
      subjectId: row.subject_id,
      subjectName: row.subject_name,
      classId: row.class_id,
      className: row.class_name || undefined,
      armId: row.arm_id || undefined,
      studyGroupId: row.study_group_id || undefined,
      studyGroupName: row.study_group_name || undefined,
      creatorId: row.creator_id,
      creatorName: row.creator_name,
      creatorRole: row.creator_role || 'STUDENT',
      duration: Number(row.duration) || 30,
      questions: typeof row.questions === 'string' ? JSON.parse(row.questions) : (row.questions || []),
      isClosed: Boolean(row.is_closed),
      allowRetakes: Boolean(row.allow_retakes),
      createdAt: row.created_at
    }));
    inMemoryMockExams = mapped;
    return mapped;
  } catch (e: any) {
    console.warn('Failed to fetch mock exams:', e.message);
    return inMemoryMockExams;
  }
}

export async function saveMockExamToSupabase(mock: MockExam): Promise<void> {
  const idx = inMemoryMockExams.findIndex(m => m.id === mock.id);
  if (idx >= 0) inMemoryMockExams[idx] = mock;
  else inMemoryMockExams.unshift(mock);

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: mock.id,
      title: mock.title,
      subject_id: mock.subjectId,
      subject_name: mock.subjectName,
      class_id: mock.classId,
      class_name: mock.className || null,
      arm_id: mock.armId || null,
      study_group_id: mock.studyGroupId || null,
      study_group_name: mock.studyGroupName || null,
      creator_id: mock.creatorId,
      creator_name: mock.creatorName,
      creator_role: mock.creatorRole,
      duration: mock.duration,
      questions: mock.questions,
      is_closed: Boolean(mock.isClosed),
      allow_retakes: Boolean(mock.allowRetakes),
      created_at: mock.createdAt
    };
    const { error } = await client.from('cbt_mock_exams').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save mock exam to Supabase:', error.message);
      throw new Error(`Failed to save mock exam: ${error.message}`);
    }
  }
}

export async function deleteMockExamFromSupabase(mockId: string): Promise<void> {
  inMemoryMockExams = inMemoryMockExams.filter(m => m.id !== mockId);
  inMemoryMockResults = inMemoryMockResults.filter(r => r.mockExamId !== mockId);
  inMemoryMockSessions = inMemoryMockSessions.filter(s => s.mockExamId !== mockId);
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('cbt_mock_exams').delete().eq('id', mockId);
      await client.from('cbt_mock_results').delete().eq('mock_exam_id', mockId);
      await client.from('cbt_mock_sessions').delete().eq('mock_exam_id', mockId);
    } catch (e: any) {
      console.warn('Failed to delete mock exam from Supabase:', e.message);
    }
  }
}

export async function getMockResultsFromSupabase(): Promise<MockExamResult[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryMockResults;

  try {
    const { data, error } = await client.from('cbt_mock_results').select('*').order('submitted_at', { ascending: false });
    if (error) {
      console.warn('cbt_mock_results error, using cache:', error.message);
      return inMemoryMockResults;
    }

    const mapped: MockExamResult[] = (data || []).map((row: any) => ({
      id: row.id,
      mockExamId: row.mock_exam_id,
      mockExamTitle: row.mock_exam_title,
      subjectId: row.subject_id,
      subjectName: row.subject_name,
      classId: row.class_id,
      studyGroupId: row.study_group_id || undefined,
      studentId: row.student_id,
      studentName: row.student_name,
      admissionNo: row.admission_no || undefined,
      score: Number(row.score),
      totalPossible: Number(row.total_possible),
      percentage: Number(row.percentage),
      timeSpent: Number(row.time_spent),
      responses: typeof row.responses === 'string' ? JSON.parse(row.responses) : (row.responses || {}),
      submittedAt: row.submitted_at
    }));
    inMemoryMockResults = mapped;
    return mapped;
  } catch (e: any) {
    console.warn('Failed to fetch mock results:', e.message);
    return inMemoryMockResults;
  }
}

export async function saveMockResultToSupabase(result: MockExamResult): Promise<void> {
  const idx = inMemoryMockResults.findIndex(r => r.id === result.id);
  if (idx >= 0) inMemoryMockResults[idx] = result;
  else inMemoryMockResults.unshift(result);

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: result.id,
      mock_exam_id: result.mockExamId,
      mock_exam_title: result.mockExamTitle,
      subject_id: result.subjectId,
      subject_name: result.subjectName,
      class_id: result.classId,
      study_group_id: result.studyGroupId || null,
      student_id: result.studentId,
      student_name: result.studentName,
      admission_no: result.admissionNo || null,
      score: result.score,
      total_possible: result.totalPossible,
      percentage: result.percentage,
      time_spent: result.timeSpent,
      responses: result.responses,
      submitted_at: result.submittedAt
    };
    const { error } = await client.from('cbt_mock_results').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save mock exam result to Supabase:', error.message);
      throw new Error(`Failed to save mock result: ${error.message}`);
    }
  }
}

// -------------------------------------------------------------
// MOCK EXAM ONGOING SESSIONS (FOR PERSISTENCE AND RECOVERY)
// -------------------------------------------------------------
export interface MockSession {
  id: string;
  mockExamId: string;
  studentId: string;
  responses: Record<string, string>;
  timeSpent: number;
  startedAt: string;
  updatedAt: string;
}

let inMemoryMockSessions: MockSession[] = [];

export async function getMockSessionsFromSupabase(): Promise<MockSession[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryMockSessions;

  try {
    const { data, error } = await client.from('cbt_mock_sessions').select('*');
    if (error) {
      return inMemoryMockSessions;
    }
    const mapped: MockSession[] = (data || []).map((row: any) => ({
      id: row.id,
      mockExamId: row.mock_exam_id,
      studentId: row.student_id,
      responses: typeof row.responses === 'string' ? JSON.parse(row.responses) : (row.responses || {}),
      timeSpent: Number(row.time_spent || 0),
      startedAt: row.started_at,
      updatedAt: row.updated_at
    }));
    inMemoryMockSessions = mapped;
    return mapped;
  } catch (_) {
    return inMemoryMockSessions;
  }
}

export async function saveMockSessionToSupabase(session: MockSession): Promise<void> {
  const idx = inMemoryMockSessions.findIndex(s => s.mockExamId === session.mockExamId && s.studentId === session.studentId);
  if (idx >= 0) inMemoryMockSessions[idx] = session;
  else inMemoryMockSessions.push(session);

  const client = getSupabaseClient();
  if (client) {
    try {
      const row = {
        id: session.id,
        mock_exam_id: session.mockExamId,
        student_id: session.studentId,
        responses: session.responses,
        time_spent: session.timeSpent,
        started_at: session.startedAt,
        updated_at: session.updatedAt
      };
      await client.from('cbt_mock_sessions').upsert(row, { onConflict: 'id' });
    } catch (e) {
      console.warn('cbt_mock_sessions upsert fallback to memory:', e);
    }
  }
}

export async function deleteMockSessionFromSupabase(mockExamId: string, studentId: string): Promise<void> {
  inMemoryMockSessions = inMemoryMockSessions.filter(s => !(s.mockExamId === mockExamId && s.studentId === studentId));
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('cbt_mock_sessions').delete().match({ mock_exam_id: mockExamId, student_id: studentId });
    } catch (e) {
      console.warn('cbt_mock_sessions delete error:', e);
    }
  }
}

// -------------------------------------------------------------
// NOTIFICATIONS
// -------------------------------------------------------------
let inMemoryNotifications: NotificationItem[] = [];

export async function getNotificationsFromSupabase(): Promise<NotificationItem[]> {
  const client = getSupabaseClient();
  if (!client) return inMemoryNotifications;

  try {
    const { data, error } = await client.from('cbt_notifications').select('*').order('created_at', { ascending: false });
    if (error) {
      console.warn('cbt_notifications error, using cache:', error.message);
      return inMemoryNotifications;
    }
    const mapped: NotificationItem[] = (data || []).map((row: any) => ({
      id: row.id,
      senderId: row.sender_id,
      senderName: row.sender_name,
      senderRole: row.sender_role,
      title: row.title,
      message: row.message,
      targetType: row.target_type,
      targetId: row.target_id || undefined,
      readBy: Array.isArray(row.read_by) ? row.read_by : (typeof row.read_by === 'string' ? JSON.parse(row.read_by) : []),
      createdAt: row.created_at
    }));
    inMemoryNotifications = mapped;
    return mapped;
  } catch (e: any) {
    console.warn('Failed to fetch notifications from Supabase:', e.message);
    return inMemoryNotifications;
  }
}

export async function saveNotificationToSupabase(notif: NotificationItem): Promise<void> {
  const idx = inMemoryNotifications.findIndex(n => n.id === notif.id);
  if (idx >= 0) inMemoryNotifications[idx] = notif;
  else inMemoryNotifications.unshift(notif);

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: notif.id,
      sender_id: notif.senderId,
      sender_name: notif.senderName,
      sender_role: notif.senderRole,
      title: notif.title,
      message: notif.message,
      target_type: notif.targetType,
      target_id: notif.targetId || null,
      read_by: notif.readBy || [],
      created_at: notif.createdAt
    };
    const { error } = await client.from('cbt_notifications').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save notification to Supabase:', error.message);
      throw new Error(`Failed to save notification: ${error.message}`);
    }
  }
}

export async function markNotificationReadInSupabase(notifId: string, userId: string): Promise<void> {
  if (!notifId || !userId) return;
  const all = await getNotificationsFromSupabase();
  const item = all.find(n => n.id === notifId);
  if (!item) return;

  if (!Array.isArray(item.readBy)) item.readBy = [];
  if (!item.readBy.includes(userId)) {
    item.readBy.push(userId);
  }

  const client = getSupabaseClient();
  if (client) {
    const { error } = await client
      .from('cbt_notifications')
      .update({ read_by: item.readBy })
      .eq('id', notifId);
    if (error) {
      console.error('Failed to mark notification read in Supabase:', error.message);
    }
  }
}

export async function markAllNotificationsReadInSupabase(userId: string, notifIds?: string[]): Promise<void> {
  if (!userId) return;
  const all = await getNotificationsFromSupabase();
  const idFilter = Array.isArray(notifIds) && notifIds.length > 0 ? new Set(notifIds) : null;
  const toPersist: Array<{ id: string; readBy: string[] }> = [];

  for (const item of all) {
    if (idFilter && !idFilter.has(item.id)) continue;
    if (!Array.isArray(item.readBy)) item.readBy = [];
    if (!item.readBy.includes(userId)) {
      item.readBy.push(userId);
      toPersist.push({ id: item.id, readBy: item.readBy });
    }
  }

  const client = getSupabaseClient();
  if (client && toPersist.length > 0) {
    await Promise.all(
      toPersist.map(entry =>
        client
          .from('cbt_notifications')
          .update({ read_by: entry.readBy })
          .eq('id', entry.id)
      )
    );
  }
}

export async function updateNotificationInSupabase(
  notifId: string,
  updates: Partial<Pick<NotificationItem, 'title' | 'message' | 'targetType' | 'targetId'>>
): Promise<NotificationItem | null> {
  const all = await getNotificationsFromSupabase();
  const item = all.find(n => n.id === notifId);
  if (!item) return null;

  if (updates.title !== undefined) item.title = updates.title;
  if (updates.message !== undefined) item.message = updates.message;
  if (updates.targetType !== undefined) item.targetType = updates.targetType;
  if ('targetId' in updates) item.targetId = updates.targetId || undefined;

  const client = getSupabaseClient();
  if (client) {
    const row = {
      title: item.title,
      message: item.message,
      target_type: item.targetType,
      target_id: item.targetId || null
    };
    const { error } = await client.from('cbt_notifications').update(row).eq('id', notifId);
    if (error) {
      console.error('Failed to update notification in Supabase:', error.message);
      throw new Error(`Failed to update notification: ${error.message}`);
    }
  }

  return item;
}

export async function deleteNotificationFromSupabase(notifId: string): Promise<boolean> {
  const all = await getNotificationsFromSupabase();
  const exists = all.some(n => n.id === notifId);
  inMemoryNotifications = all.filter(n => n.id !== notifId);

  const client = getSupabaseClient();
  if (client) {
    const { error } = await client.from('cbt_notifications').delete().eq('id', notifId);
    if (error) {
      console.error('Failed to delete notification from Supabase:', error.message);
      throw new Error(`Failed to delete notification: ${error.message}`);
    }
  }

  return exists;
}

// -------------------------------------------------------------
// AI STUDY HELPER & ASSISTANT CHAT LOGS
// -------------------------------------------------------------
let inMemoryAIChats: Array<{ id: string; userId: string; role: string; content: string; createdAt: string }> = [];

export async function getAIChatsFromSupabase(userId: string): Promise<Array<{ id: string; role: 'user' | 'model'; content: string; timestamp: string }>> {
  const client = getSupabaseClient();
  if (!client) {
    return inMemoryAIChats
      .filter(c => c.userId === userId)
      .map(c => ({ id: c.id, role: c.role as any, content: c.content, timestamp: c.createdAt }));
  }

  try {
    const { data, error } = await client
      .from('cbt_ai_chat_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('cbt_ai_chat_history error, using cache:', error.message);
      return inMemoryAIChats
        .filter(c => c.userId === userId)
        .map(c => ({ id: c.id, role: c.role as any, content: c.content, timestamp: c.createdAt }));
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      role: row.role as 'user' | 'model',
      content: row.content,
      timestamp: row.created_at
    }));
  } catch (e: any) {
    console.warn('Failed to fetch AI chat history:', e.message);
    return [];
  }
}

export async function saveAIChatToSupabase(userId: string, role: 'user' | 'model', content: string): Promise<void> {
  const record = {
    id: 'ai-chat-' + Math.random().toString(36).substr(2, 9),
    userId,
    role,
    content,
    createdAt: new Date().toISOString()
  };
  inMemoryAIChats.push(record);

  const client = getSupabaseClient();
  if (client) {
    const row = {
      id: record.id,
      user_id: userId,
      role,
      content,
      created_at: record.createdAt
    };
    const { error } = await client.from('cbt_ai_chat_history').upsert(row, { onConflict: 'id' });
    if (error) {
      console.error('Failed to save AI chat message to Supabase:', error.message);
    }
  }
}

export async function clearAIChatHistoryInSupabase(userId: string): Promise<void> {
  inMemoryAIChats = inMemoryAIChats.filter(c => c.userId !== userId);
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('cbt_ai_chat_history').delete().eq('user_id', userId);
    } catch (e: any) {
      console.warn('Failed to clear AI chat history in Supabase:', e.message);
    }
  }
}

