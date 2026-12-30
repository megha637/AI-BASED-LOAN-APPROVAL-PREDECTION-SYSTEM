export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum EligibilityCategory {
  HIGH = 'High Estimated Eligibility',
  MODERATE = 'Moderate Estimated Eligibility',
  LOW = 'Low Estimated Eligibility',
}

export enum RiskLevel {
  LOW = 'Low Risk',
  MODERATE = 'Moderate Risk',
  HIGH = 'High Risk',
}

export enum ReviewStatus {
  PENDING_REVIEW = 'Pending Human Review',
  VERIFIED = 'Verified',
  FLAGGED = 'Needs Additional Docs',
}

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface LoanApplicationInput {
  // Personal Information
  applicantName: string;
  age: number;
  // Demonstration only — strictly excluded from scoring logic
  gender?: string;
  maritalStatus: 'Single' | 'Married' | 'Divorced' | 'Widowed';
  education: 'High School' | 'Graduate' | 'Postgraduate' | 'Doctorate' | 'Not Graduate';
  employmentType: 'Salaried' | 'Government' | 'Self-Employed' | 'Business' | 'Contract' | 'Unemployed';

  // Financial Information
  annualIncome: number;
  monthlyIncome: number;
  creditScore: number;
  existingLoanAmount: number;
  numberOfDependents: number;

  // Loan Information
  loanAmountRequested: number;
  loanTermMonths: number;
  propertyArea: 'Urban' | 'Semi-Urban' | 'Rural';
  employmentExperienceYears: number;
  existingMonthlyDebts: number;
}

export interface FactorImpact {
  id: string;
  name: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  scoreAwarded: number;
  maxScore: number;
  valueLabel: string;
  explanation: string;
}

export interface PredictionBreakdown {
  rawScore: number;
  approvalProbability: number;
  eligibilityCategory: EligibilityCategory;
  riskLevel: RiskLevel;
  estimatedAnnualRate: number;
  estimatedMonthlyEmi: number;
  totalExistingMonthlyObligation: number;
  debtToIncomeRatio: number;
  loanToIncomeRatio: number;
  disposableMonthlyIncome: number;
  repaymentCapacityPercent: number;
  factors: FactorImpact[];
  positiveFactors: string[];
  negativeFactors: string[];
  summaryExplanation: string;
  fairnessNotice: string;
  disclaimer: string;
}

export interface StoredLoanRecord {
  id: number;
  applicationCode: string;
  userId: number;
  applicantId: number;
  input: LoanApplicationInput;
  prediction: PredictionBreakdown;
  reviewStatus: ReviewStatus;
  reviewNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDashboardPayload {
  summary: {
    totalApplications: number;
    highEligibilityCount: number;
    moderateEligibilityCount: number;
    lowEligibilityCount: number;
    averageProbability: number;
    totalRequestedAmount: number;
    averageCreditScore: number;
  };
  charts: {
    byCategory: Array<{ name: string; value: number; fill: string }>;
    byCreditBand: Array<{ band: string; high: number; moderate: number; low: number }>;
    byPropertyArea: Array<{ area: string; count: number; avgProb: number }>;
    byEmploymentType: Array<{ type: string; count: number; avgScore: number }>;
    byMonth: Array<{ month: string; applications: number; high: number; moderate: number; low: number }>;
  };
  applications: StoredLoanRecord[];
}

export interface JavaProjectFileMeta {
  path: string;
  name: string;
  category: string;
  sizeBytes: number;
}
