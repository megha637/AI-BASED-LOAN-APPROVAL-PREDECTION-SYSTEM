import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import {
  evaluateLoanEligibility,
  validateLoanInput,
} from './src/shared/loanScoring.ts';
import {
  AdminDashboardPayload,
  AuthUser,
  EligibilityCategory,
  JavaProjectFileMeta,
  ReviewStatus,
  StoredLoanRecord,
  UserRole,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'loan_prediction_store.json');
const JAVA_DIR = path.resolve(process.cwd(), 'java-spring-boot');

// Read signing secret from env with ephemeral CSPRNG fallback (never hardcoded)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

interface StoredUser {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  createdAt: string;
}

interface DatabaseSchema {
  nextUserId: number;
  nextApplicantId: number;
  nextApplicationId: number;
  users: StoredUser[];
  applications: StoredLoanRecord[];
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function createSignedToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + TOKEN_TTL_MS,
    }),
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySignedToken(token: string): { sub: number; email: string; role: UserRole; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    if (typeof parsed.sub !== 'number' || typeof parsed.email !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildSampleApplications(): StoredLoanRecord[] {
  const samples = [
    {
      code: 'APP-2026-1001',
      createdAt: '2026-08-14T10:15:00.000Z',
      reviewStatus: ReviewStatus.VERIFIED,
      reviewNotes: 'Income statements and employment verification checked for academic sample.',
      input: {
        applicantName: 'Aarav Kulkarni',
        age: 31,
        gender: 'Prefer not to say',
        maritalStatus: 'Married' as const,
        education: 'Postgraduate' as const,
        employmentType: 'Salaried' as const,
        annualIncome: 1850000,
        monthlyIncome: 154000,
        creditScore: 792,
        existingLoanAmount: 250000,
        numberOfDependents: 1,
        loanAmountRequested: 2400000,
        loanTermMonths: 180,
        propertyArea: 'Urban' as const,
        employmentExperienceYears: 7.5,
        existingMonthlyDebts: 9000,
      },
    },
    {
      code: 'APP-2026-1002',
      createdAt: '2026-09-03T14:22:00.000Z',
      reviewStatus: ReviewStatus.PENDING_REVIEW,
      reviewNotes: '',
      input: {
        applicantName: 'Priya Nair',
        age: 29,
        gender: 'Female',
        maritalStatus: 'Single' as const,
        education: 'Graduate' as const,
        employmentType: 'Government' as const,
        annualIncome: 1320000,
        monthlyIncome: 110000,
        creditScore: 764,
        existingLoanAmount: 180000,
        numberOfDependents: 0,
        loanAmountRequested: 1800000,
        loanTermMonths: 180,
        propertyArea: 'Semi-Urban' as const,
        employmentExperienceYears: 6,
        existingMonthlyDebts: 6500,
      },
    },
    {
      code: 'APP-2026-1003',
      createdAt: '2026-09-19T09:40:00.000Z',
      reviewStatus: ReviewStatus.PENDING_REVIEW,
      reviewNotes: 'Moderate DTI ratio; co-applicant income optional.',
      input: {
        applicantName: 'Rohan Deshmukh',
        age: 35,
        gender: 'Male',
        maritalStatus: 'Married' as const,
        education: 'Graduate' as const,
        employmentType: 'Business' as const,
        annualIncome: 1100000,
        monthlyIncome: 91600,
        creditScore: 682,
        existingLoanAmount: 650000,
        numberOfDependents: 2,
        loanAmountRequested: 2200000,
        loanTermMonths: 144,
        propertyArea: 'Urban' as const,
        employmentExperienceYears: 4.5,
        existingMonthlyDebts: 15000,
      },
    },
    {
      code: 'APP-2026-1004',
      createdAt: '2026-10-08T11:30:00.000Z',
      reviewStatus: ReviewStatus.FLAGGED,
      reviewNotes: 'High monthly debt obligations relative to declared income.',
      input: {
        applicantName: 'Vikram Menon',
        age: 26,
        gender: 'Prefer not to say',
        maritalStatus: 'Single' as const,
        education: 'High School' as const,
        employmentType: 'Contract' as const,
        annualIncome: 460000,
        monthlyIncome: 38300,
        creditScore: 575,
        existingLoanAmount: 420000,
        numberOfDependents: 2,
        loanAmountRequested: 1400000,
        loanTermMonths: 84,
        propertyArea: 'Rural' as const,
        employmentExperienceYears: 1.5,
        existingMonthlyDebts: 12000,
      },
    },
    {
      code: 'APP-2026-1005',
      createdAt: '2026-10-27T16:05:00.000Z',
      reviewStatus: ReviewStatus.VERIFIED,
      reviewNotes: 'Sample approved profile for chart balance.',
      input: {
        applicantName: 'Ananya Iyer',
        age: 34,
        gender: 'Female',
        maritalStatus: 'Married' as const,
        education: 'Doctorate' as const,
        employmentType: 'Salaried' as const,
        annualIncome: 2600000,
        monthlyIncome: 216000,
        creditScore: 818,
        existingLoanAmount: 0,
        numberOfDependents: 1,
        loanAmountRequested: 3500000,
        loanTermMonths: 240,
        propertyArea: 'Urban' as const,
        employmentExperienceYears: 10,
        existingMonthlyDebts: 0,
      },
    },
    {
      code: 'APP-2026-1006',
      createdAt: '2026-11-12T13:18:00.000Z',
      reviewStatus: ReviewStatus.PENDING_REVIEW,
      reviewNotes: '',
      input: {
        applicantName: 'Siddharth Rao',
        age: 38,
        gender: 'Male',
        maritalStatus: 'Married' as const,
        education: 'Postgraduate' as const,
        employmentType: 'Self-Employed' as const,
        annualIncome: 1440000,
        monthlyIncome: 120000,
        creditScore: 706,
        existingLoanAmount: 820000,
        numberOfDependents: 3,
        loanAmountRequested: 2900000,
        loanTermMonths: 180,
        propertyArea: 'Semi-Urban' as const,
        employmentExperienceYears: 5,
        existingMonthlyDebts: 18500,
      },
    },
    {
      code: 'APP-2026-1007',
      createdAt: '2026-11-28T08:50:00.000Z',
      reviewStatus: ReviewStatus.FLAGGED,
      reviewNotes: 'Insufficient income coverage for requested tenure.',
      input: {
        applicantName: 'Kavya Sharma',
        age: 24,
        gender: 'Female',
        maritalStatus: 'Single' as const,
        education: 'Graduate' as const,
        employmentType: 'Contract' as const,
        annualIncome: 540000,
        monthlyIncome: 45000,
        creditScore: 618,
        existingLoanAmount: 360000,
        numberOfDependents: 1,
        loanAmountRequested: 1650000,
        loanTermMonths: 96,
        propertyArea: 'Rural' as const,
        employmentExperienceYears: 1,
        existingMonthlyDebts: 11000,
      },
    },
    {
      code: 'APP-2026-1008',
      createdAt: '2026-12-10T15:42:00.000Z',
      reviewStatus: ReviewStatus.VERIFIED,
      reviewNotes: 'Consistent credit profile and modest debt load.',
      input: {
        applicantName: 'Nikhil Verma',
        age: 32,
        gender: 'Prefer not to say',
        maritalStatus: 'Single' as const,
        education: 'Postgraduate' as const,
        employmentType: 'Government' as const,
        annualIncome: 1620000,
        monthlyIncome: 135000,
        creditScore: 774,
        existingLoanAmount: 120000,
        numberOfDependents: 1,
        loanAmountRequested: 2100000,
        loanTermMonths: 180,
        propertyArea: 'Urban' as const,
        employmentExperienceYears: 8,
        existingMonthlyDebts: 4000,
      },
    },
  ];

  return samples.map((s, idx) => ({
    id: idx + 1,
    applicationCode: s.code,
    userId: 0,
    applicantId: idx + 1,
    input: s.input,
    prediction: evaluateLoanEligibility(s.input),
    reviewStatus: s.reviewStatus,
    reviewNotes: s.reviewNotes,
    createdAt: s.createdAt,
    updatedAt: s.createdAt,
  }));
}

function loadDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as DatabaseSchema;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.applications)) {
        return parsed;
      }
    } catch {
      // Fall back to fresh seeded store if corrupted
    }
  }
  const applications = buildSampleApplications();
  const seeded: DatabaseSchema = {
    nextUserId: 1,
    nextApplicantId: applications.length + 1,
    nextApplicationId: applications.length + 1,
    users: [],
    applications,
  };
  saveDatabase(seeded);
  return seeded;
}

function saveDatabase(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

const db = loadDatabase();

function sanitizeUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

function getEnvAdminConfig(): { configured: boolean; email: string; passcode: string } {
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();
  const email = (process.env.ADMIN_EMAIL || 'admin@lendscore.edu').trim().toLowerCase();
  return { configured: passcode.length > 0, email, passcode };
}

function safeCompareString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function authMiddleware(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const claims = verifySignedToken(token);
  if (!claims) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  // Env-configured admin session (sub === -1)
  if (claims.sub === -1 && claims.role === UserRole.ADMIN) {
    const envAdmin = getEnvAdminConfig();
    if (!envAdmin.configured) {
      res.status(401).json({ error: 'Admin session is no longer valid.' });
      return;
    }
    req.user = {
      id: -1,
      fullName: 'System Administrator',
      email: envAdmin.email,
      role: UserRole.ADMIN,
      createdAt: new Date().toISOString(),
    };
    next();
    return;
  }

  const found = db.users.find((u) => u.id === claims.sub);
  if (!found) {
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }
  req.user = sanitizeUser(found);
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    res.status(403).json({ error: 'Administrator privileges are required for this endpoint.' });
    return;
  }
  next();
}

function optionalUserFromHeader(req: Request): AuthUser | undefined {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return undefined;
  const claims = verifySignedToken(authHeader.slice(7).trim());
  if (!claims) return undefined;
  if (claims.sub === -1 && claims.role === UserRole.ADMIN) {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin.configured) {
      return {
        id: -1,
        fullName: 'System Administrator',
        email: envAdmin.email,
        role: UserRole.ADMIN,
        createdAt: new Date().toISOString(),
      };
    }
  }
  const found = db.users.find((u) => u.id === claims.sub);
  return found ? sanitizeUser(found) : undefined;
}

function listFilesRecursive(baseDir: string, currentDir = baseDir): JavaProjectFileMeta[] {
  if (!fs.existsSync(currentDir)) return [];
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: JavaProjectFileMeta[] = [];
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(baseDir, fullPath));
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).replaceAll(path.sep, '/');
      const stat = fs.statSync(fullPath);
      let category = 'Documentation';
      if (relPath.endsWith('.java')) {
        if (relPath.includes('/controller/')) category = 'Controllers';
        else if (relPath.includes('/service/')) category = 'Services';
        else if (relPath.includes('/repository/')) category = 'Repositories (JDBC)';
        else if (relPath.includes('/model/')) category = 'Entities & Models';
        else if (relPath.includes('/dto/')) category = 'DTOs';
        else if (relPath.includes('/config/')) category = 'Security & Config';
        else if (relPath.includes('/exception/')) category = 'Exceptions';
        else category = 'Application Entry';
      } else if (relPath.endsWith('.sql')) {
        category = 'MySQL Database';
      } else if (relPath.endsWith('.xml') || relPath.endsWith('.properties')) {
        category = 'Maven & Config';
      } else if (relPath.includes('/static/')) {
        category = 'Bootstrap Frontend';
      }
      results.push({
        path: relPath,
        name: entry.name,
        category,
        sizeBytes: stat.size,
      });
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

function buildAdminDashboard(search: string, category: string, risk: string): AdminDashboardPayload {
  const all = [...db.applications].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const highCount = all.filter((a) => a.prediction.eligibilityCategory === EligibilityCategory.HIGH).length;
  const modCount = all.filter((a) => a.prediction.eligibilityCategory === EligibilityCategory.MODERATE).length;
  const lowCount = all.filter((a) => a.prediction.eligibilityCategory === EligibilityCategory.LOW).length;
  const avgProb = all.length
    ? Math.round((all.reduce((sum, a) => sum + a.prediction.approvalProbability, 0) / all.length) * 10) / 10
    : 0;
  const totalRequested = all.reduce((sum, a) => sum + a.input.loanAmountRequested, 0);
  const avgCredit = all.length
    ? Math.round(all.reduce((sum, a) => sum + a.input.creditScore, 0) / all.length)
    : 0;

  const creditBands = [
    { band: '300–599', min: 300, max: 599 },
    { band: '600–679', min: 600, max: 679 },
    { band: '680–739', min: 680, max: 739 },
    { band: '740–900', min: 740, max: 900 },
  ].map((b) => {
    const matching = all.filter((a) => a.input.creditScore >= b.min && a.input.creditScore <= b.max);
    return {
      band: b.band,
      high: matching.filter((a) => a.prediction.eligibilityCategory === EligibilityCategory.HIGH).length,
      moderate: matching.filter((a) => a.prediction.eligibilityCategory === EligibilityCategory.MODERATE).length,
      low: matching.filter((a) => a.prediction.eligibilityCategory === EligibilityCategory.LOW).length,
    };
  });

  const areaNames: Array<'Urban' | 'Semi-Urban' | 'Rural'> = ['Urban', 'Semi-Urban', 'Rural'];
  const byPropertyArea = areaNames.map((area) => {
    const subset = all.filter((a) => a.input.propertyArea === area);
    const avg = subset.length
      ? Math.round((subset.reduce((s, a) => s + a.prediction.approvalProbability, 0) / subset.length) * 10) / 10
      : 0;
    return { area, count: subset.length, avgProb: avg };
  });

  const empMap = new Map<string, { count: number; totalScore: number }>();
  for (const app of all) {
    const existing = empMap.get(app.input.employmentType) || { count: 0, totalScore: 0 };
    existing.count += 1;
    existing.totalScore += app.prediction.rawScore;
    empMap.set(app.input.employmentType, existing);
  }
  const byEmploymentType = Array.from(empMap.entries()).map(([type, data]) => ({
    type,
    count: data.count,
    avgScore: Math.round(data.totalScore / data.count),
  }));

  const monthMap = new Map<string, { applications: number; high: number; moderate: number; low: number }>();
  for (const app of [...all].reverse()) {
    const d = new Date(app.createdAt);
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    const curr = monthMap.get(label) || { applications: 0, high: 0, moderate: 0, low: 0 };
    curr.applications += 1;
    if (app.prediction.eligibilityCategory === EligibilityCategory.HIGH) curr.high += 1;
    else if (app.prediction.eligibilityCategory === EligibilityCategory.MODERATE) curr.moderate += 1;
    else curr.low += 1;
    monthMap.set(label, curr);
  }
  const byMonth = Array.from(monthMap.entries()).map(([month, v]) => ({ month, ...v }));

  const q = search.trim().toLowerCase();
  const filtered = all.filter((app) => {
    if (category && category !== 'ALL' && app.prediction.eligibilityCategory !== category) return false;
    if (risk && risk !== 'ALL' && app.prediction.riskLevel !== risk) return false;
    if (q) {
      const hay = `${app.applicationCode} ${app.input.applicantName} ${app.input.employmentType} ${app.input.propertyArea}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return {
    summary: {
      totalApplications: all.length,
      highEligibilityCount: highCount,
      moderateEligibilityCount: modCount,
      lowEligibilityCount: lowCount,
      averageProbability: avgProb,
      totalRequestedAmount: totalRequested,
      averageCreditScore: avgCredit,
    },
    charts: {
      byCategory: [
        { name: 'High Estimated', value: highCount, fill: '#047857' },
        { name: 'Moderate Estimated', value: modCount, fill: '#B45309' },
        { name: 'Low Estimated', value: lowCount, fill: '#B91C1C' },
      ],
      byCreditBand: creditBands,
      byPropertyArea,
      byEmploymentType,
      byMonth,
    },
    applications: filtered,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Lightweight security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- AUTH ENDPOINTS ---

  app.get('/api/auth/admin-status', (_req, res) => {
    const envAdmin = getEnvAdminConfig();
    const hasClaimedAdmin = db.users.some((u) => u.role === UserRole.ADMIN);
    res.json({
      envConfigured: envAdmin.configured,
      adminClaimed: hasClaimedAdmin,
      setupRequired: !envAdmin.configured && !hasClaimedAdmin,
      hintEmail: envAdmin.configured ? envAdmin.email : undefined,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const envAdmin = getEnvAdminConfig();
    const hasClaimedAdmin = db.users.some((u) => u.role === UserRole.ADMIN);
    if (envAdmin.configured || hasClaimedAdmin) {
      res.status(409).json({ error: 'Administrator credentials are already configured.' });
      return;
    }

    const fullName = String(req.body?.fullName ?? 'Administrator').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Enter a valid administrator email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const adminUser: StoredUser = {
      id: db.nextUserId++,
      fullName: fullName.slice(0, 80) || 'Administrator',
      email,
      passwordHash: hash,
      passwordSalt: salt,
      role: UserRole.ADMIN,
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    saveDatabase(db);

    const safe = sanitizeUser(adminUser);
    const token = createSignedToken(safe);
    res.status(201).json({ token, user: safe });
  });

  app.post('/api/auth/register', (req, res) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser: StoredUser = {
      id: db.nextUserId++,
      fullName,
      email,
      passwordHash: hash,
      passwordSalt: salt,
      role: UserRole.USER,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDatabase(db);

    const safe = sanitizeUser(newUser);
    const token = createSignedToken(safe);
    res.status(201).json({ token, user: safe });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    // Check env-configured admin override first
    const envAdmin = getEnvAdminConfig();
    if (envAdmin.configured && email === envAdmin.email && safeCompareString(password, envAdmin.passcode)) {
      const adminUser: AuthUser = {
        id: -1,
        fullName: 'System Administrator',
        email: envAdmin.email,
        role: UserRole.ADMIN,
        createdAt: new Date().toISOString(),
      };
      res.json({ token: createSignedToken(adminUser), user: adminUser });
      return;
    }

    const found = db.users.find((u) => u.email === email);
    if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const safe = sanitizeUser(found);
    res.json({ token: createSignedToken(safe), user: safe });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', authMiddleware, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  // --- LOAN PREDICTION & APPLICATION ENDPOINTS ---

  app.post('/api/loans/predict', (req, res) => {
    const validation = validateLoanInput(req.body || {});
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({ error: 'Validation failed. Please review the highlighted fields.', fieldErrors: validation.errors });
      return;
    }
    const prediction = evaluateLoanEligibility(validation.sanitized);
    res.json({
      input: validation.sanitized,
      prediction,
      evaluatedAt: new Date().toISOString(),
    });
  });

  app.post('/api/loans/apply', authMiddleware, (req: AuthedRequest, res) => {
    const validation = validateLoanInput(req.body || {});
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({ error: 'Validation failed. Please review the highlighted fields.', fieldErrors: validation.errors });
      return;
    }

    const user = req.user!;
    const prediction = evaluateLoanEligibility(validation.sanitized);
    const id = db.nextApplicationId++;
    const applicantId = db.nextApplicantId++;
    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const applicationCode = `APP-${year}-${String(1000 + id).padStart(4, '0')}`;

    const record: StoredLoanRecord = {
      id,
      applicationCode,
      userId: user.id,
      applicantId,
      input: validation.sanitized,
      prediction,
      reviewStatus: ReviewStatus.PENDING_REVIEW,
      reviewNotes: '',
      createdAt: now,
      updatedAt: now,
    };

    db.applications.unshift(record);
    saveDatabase(db);

    res.status(201).json({ application: record });
  });

  app.get('/api/loans/history', authMiddleware, (req: AuthedRequest, res) => {
    const user = req.user!;
    const list =
      user.role === UserRole.ADMIN
        ? db.applications
        : db.applications.filter((a) => a.userId === user.id);

    const sorted = [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    res.json({ applications: sorted });
  });

  app.get('/api/loans/:id', authMiddleware, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid application identifier.' });
      return;
    }
    const found = db.applications.find((a) => a.id === id);
    if (!found) {
      res.status(404).json({ error: 'Loan application not found.' });
      return;
    }
    const user = req.user!;
    if (user.role !== UserRole.ADMIN && found.userId !== user.id) {
      res.status(403).json({ error: 'You do not have permission to view this application.' });
      return;
    }
    res.json({ application: found });
  });

  // --- ADMIN DASHBOARD ENDPOINTS ---

  app.get('/api/admin/dashboard', authMiddleware, requireAdmin, (req, res) => {
    const search = String(req.query.search ?? '');
    const category = String(req.query.category ?? 'ALL');
    const risk = String(req.query.risk ?? 'ALL');
    res.json(buildAdminDashboard(search, category, risk));
  });

  app.patch('/api/loans/:id/review', authMiddleware, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const found = db.applications.find((a) => a.id === id);
    if (!found) {
      res.status(404).json({ error: 'Loan application not found.' });
      return;
    }
    const status = String(req.body?.reviewStatus ?? '');
    const validStatuses: string[] = Object.values(ReviewStatus);
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid review status.' });
      return;
    }
    found.reviewStatus = status as ReviewStatus;
    found.reviewNotes = String(req.body?.reviewNotes ?? '').slice(0, 500);
    found.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json({ application: found });
  });

  app.delete('/api/loans/:id', authMiddleware, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const idx = db.applications.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Loan application not found.' });
      return;
    }
    db.applications.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true, id });
  });

  // --- JAVA SPRING BOOT & MYSQL SOURCE EXPLORER ---

  app.get('/api/java-project/files', (_req, res) => {
    const files = listFilesRecursive(JAVA_DIR);
    res.json({ files });
  });

  app.get('/api/java-project/file', (req, res) => {
    const rel = String(req.query.path ?? '');
    if (!rel) {
      res.status(400).json({ error: 'File path is required.' });
      return;
    }
    const resolved = path.resolve(JAVA_DIR, rel);
    if (!resolved.startsWith(JAVA_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    res.json({ path: rel, content });
  });

  app.get('/api/java-project/bundle', (_req, res) => {
    const files = listFilesRecursive(JAVA_DIR);
    const bundle = files.map((meta) => {
      const resolved = path.resolve(JAVA_DIR, meta.path);
      if (!resolved.startsWith(JAVA_DIR + path.sep)) {
        return { ...meta, content: '' };
      }
      return { ...meta, content: fs.readFileSync(resolved, 'utf8') };
    });
    res.json({ files: bundle });
  });

  // Quick read-only health/count endpoint for home proof
  app.get('/api/stats/public', (req, res) => {
    const _user = optionalUserFromHeader(req);
    const total = db.applications.length;
    res.json({
      totalEvaluations: total,
      scoringFactors: 6,
      protectedAttributesUsed: 0,
      authenticated: Boolean(_user),
    });
  });

  // Unknown API route guard
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in dev, or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
