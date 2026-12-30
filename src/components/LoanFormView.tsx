import { FormEvent, useState } from 'react';
import { RotateCcw, ArrowRight, Info, Calculator } from 'lucide-react';
import { api } from '../lib/api';
import {
  calculateMonthlyEmi,
  ILLUSTRATIVE_ANNUAL_RATE,
  validateLoanInput,
} from '../shared/loanScoring';
import {
  AuthUser,
  LoanApplicationInput,
  PredictionBreakdown,
  StoredLoanRecord,
} from '../shared/types';
import { formatCurrency } from '../lib/format';

interface LoanFormViewProps {
  mode: 'check' | 'apply';
  user: AuthUser | null;
  onResultReady: (payload: {
    applicationCode: string;
    createdAt: string;
    input: LoanApplicationInput;
    prediction: PredictionBreakdown;
    persisted: boolean;
  }) => void;
  onRequireAuth: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const DEFAULT_FORM: LoanApplicationInput = {
  applicantName: '',
  age: 30,
  gender: 'Prefer not to say',
  maritalStatus: 'Single',
  education: 'Graduate',
  employmentType: 'Salaried',
  annualIncome: 1200000,
  monthlyIncome: 100000,
  creditScore: 745,
  existingLoanAmount: 150000,
  numberOfDependents: 1,
  loanAmountRequested: 1800000,
  loanTermMonths: 180,
  propertyArea: 'Urban',
  employmentExperienceYears: 5,
  existingMonthlyDebts: 6000,
};

const SAMPLE_PROFILES: Record<'high' | 'moderate' | 'low', LoanApplicationInput> = {
  high: {
    applicantName: 'Meera Krishnan',
    age: 32,
    gender: 'Prefer not to say',
    maritalStatus: 'Married',
    education: 'Postgraduate',
    employmentType: 'Salaried',
    annualIncome: 1920000,
    monthlyIncome: 160000,
    creditScore: 805,
    existingLoanAmount: 100000,
    numberOfDependents: 1,
    loanAmountRequested: 2200000,
    loanTermMonths: 180,
    propertyArea: 'Urban',
    employmentExperienceYears: 8,
    existingMonthlyDebts: 5000,
  },
  moderate: {
    applicantName: 'Karthik Rao',
    age: 35,
    gender: 'Prefer not to say',
    maritalStatus: 'Married',
    education: 'Graduate',
    employmentType: 'Business',
    annualIncome: 1080000,
    monthlyIncome: 90000,
    creditScore: 682,
    existingLoanAmount: 550000,
    numberOfDependents: 2,
    loanAmountRequested: 2100000,
    loanTermMonths: 144,
    propertyArea: 'Semi-Urban',
    employmentExperienceYears: 4,
    existingMonthlyDebts: 14000,
  },
  low: {
    applicantName: 'Arjun Patil',
    age: 25,
    gender: 'Prefer not to say',
    maritalStatus: 'Single',
    education: 'High School',
    employmentType: 'Contract',
    annualIncome: 480000,
    monthlyIncome: 40000,
    creditScore: 575,
    existingLoanAmount: 380000,
    numberOfDependents: 2,
    loanAmountRequested: 1450000,
    loanTermMonths: 84,
    propertyArea: 'Rural',
    employmentExperienceYears: 1,
    existingMonthlyDebts: 12000,
  },
};

export function LoanFormView({
  mode,
  user,
  onResultReady,
  onRequireAuth,
  onNotify,
}: LoanFormViewProps) {
  const [form, setForm] = useState<LoanApplicationInput>({
    ...DEFAULT_FORM,
    applicantName: user?.fullName || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const previewEmi = calculateMonthlyEmi(
    Number(form.loanAmountRequested) || 0,
    ILLUSTRATIVE_ANNUAL_RATE,
    Number(form.loanTermMonths) || 12,
  );

  const updateField = <K extends keyof LoanApplicationInput>(
    key: K,
    value: LoanApplicationInput[K],
  ) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'monthlyIncome' && Number(value) > 0) {
        next.annualIncome = Math.round(Number(value) * 12);
      }
      return next;
    });
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_FORM, applicantName: user?.fullName || '' });
    setErrors({});
  };

  const loadSample = (key: 'high' | 'moderate' | 'low') => {
    setForm({ ...SAMPLE_PROFILES[key] });
    setErrors({});
    onNotify('success', `Loaded ${key} eligibility demonstration profile.`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateLoanInput(form);
    if (!check.valid || !check.sanitized) {
      setErrors(check.errors);
      onNotify('error', 'Please review the highlighted fields before submitting.');
      return;
    }

    if (mode === 'apply' && !user) {
      onNotify('error', 'Please sign in or register to submit and save a loan application.');
      onRequireAuth();
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'apply') {
        const res = await api.applyLoan(check.sanitized);
        const app: StoredLoanRecord = res.application;
        onNotify('success', `Application ${app.applicationCode} saved and evaluated.`);
        onResultReady({
          applicationCode: app.applicationCode,
          createdAt: app.createdAt,
          input: app.input,
          prediction: app.prediction,
          persisted: true,
        });
      } else {
        const res = await api.predictLoan(check.sanitized);
        onNotify('success', 'Instant eligibility assessment completed.');
        onResultReady({
          applicationCode: 'ESTIMATE-ONLY',
          createdAt: res.evaluatedAt,
          input: res.input,
          prediction: res.prediction,
          persisted: false,
        });
      }
    } catch (err) {
      const eObj = err as Error & { fieldErrors?: Record<string, string> };
      if (eObj.fieldErrors) setErrors(eObj.fieldErrors);
      onNotify('error', eObj.message || 'Unable to process loan request.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: string) =>
    `w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 bg-white transition-colors ${
      errors[field]
        ? 'border-red-400 bg-red-50/40'
        : 'border-slate-300 focus:border-brand-blue'
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-semibold text-brand-blue mb-2">
            {mode === 'apply' ? 'Formal Application Intake' : 'Instant Eligibility Estimator'}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
            {mode === 'apply' ? 'Loan Application Form' : 'Check Loan Eligibility'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            {mode === 'apply'
              ? 'Complete all sections to store your application and generate a full explainable prediction report.'
              : 'Estimate loan eligibility immediately without saving a record. Sign in anytime to save history and manage applications.'}
          </p>
        </div>

        {/* Sample Profile Loader */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Load sample:</span>
          <button
            type="button"
            onClick={() => loadSample('high')}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            High Profile
          </button>
          <button
            type="button"
            onClick={() => loadSample('moderate')}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Moderate Profile
          </button>
          <button
            type="button"
            onClick={() => loadSample('low')}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Low Profile
          </button>
        </div>
      </div>

      {mode === 'apply' && !user && (
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-ice-200 bg-ice-50 px-5 py-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-brand-blue shrink-0 mt-0.5" />
            <p className="text-sm text-navy-900">
              Sign in or register before submitting so your application and PDF report are saved in your history.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-4 py-2 rounded-lg bg-brand-blue text-xs font-semibold text-white hover:bg-brand-blue-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6" noValidate>
          {/* Section 1: Personal Information */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="font-display text-lg font-bold text-navy-900 pb-4 border-b border-slate-100">
              01. Personal Information
            </h2>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label htmlFor="applicantName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Applicant Name *
                </label>
                <input
                  id="applicantName"
                  type="text"
                  required
                  value={form.applicantName}
                  onChange={(e) => updateField('applicantName', e.target.value)}
                  placeholder="Enter full legal name"
                  className={inputClass('applicantName')}
                />
                {errors.applicantName && <p className="mt-1 text-xs text-red-700">{errors.applicantName}</p>}
              </div>

              <div>
                <label htmlFor="age" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Age (Years) *
                </label>
                <input
                  id="age"
                  type="number"
                  min={18}
                  max={75}
                  value={form.age}
                  onChange={(e) => updateField('age', Number(e.target.value))}
                  className={`${inputClass('age')} font-mono tabular-nums`}
                />
                {errors.age && <p className="mt-1 text-xs text-red-700">{errors.age}</p>}
              </div>

              <div>
                <label htmlFor="gender" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Gender (Demonstration only — excluded from model)
                </label>
                <select
                  id="gender"
                  value={form.gender}
                  onChange={(e) => updateField('gender', e.target.value)}
                  className={inputClass('gender')}
                >
                  <option value="Prefer not to say">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                </select>
              </div>

              <div>
                <label htmlFor="maritalStatus" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Marital Status *
                </label>
                <select
                  id="maritalStatus"
                  value={form.maritalStatus}
                  onChange={(e) =>
                    updateField('maritalStatus', e.target.value as LoanApplicationInput['maritalStatus'])
                  }
                  className={inputClass('maritalStatus')}
                >
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>

              <div>
                <label htmlFor="education" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Education *
                </label>
                <select
                  id="education"
                  value={form.education}
                  onChange={(e) =>
                    updateField('education', e.target.value as LoanApplicationInput['education'])
                  }
                  className={inputClass('education')}
                >
                  <option value="High School">High School</option>
                  <option value="Graduate">Graduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Doctorate">Doctorate</option>
                  <option value="Not Graduate">Not Graduate</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="employmentType" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Employment Type *
                </label>
                <select
                  id="employmentType"
                  value={form.employmentType}
                  onChange={(e) =>
                    updateField('employmentType', e.target.value as LoanApplicationInput['employmentType'])
                  }
                  className={inputClass('employmentType')}
                >
                  <option value="Salaried">Salaried</option>
                  <option value="Government">Government</option>
                  <option value="Business">Business</option>
                  <option value="Self-Employed">Self-Employed</option>
                  <option value="Contract">Contract</option>
                  <option value="Unemployed">Unemployed</option>
                </select>
              </div>
            </div>
          </section>

          {/* Section 2: Financial Information */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="font-display text-lg font-bold text-navy-900 pb-4 border-b border-slate-100">
              02. Financial Information
            </h2>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="monthlyIncome" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Monthly Income (INR) *
                </label>
                <input
                  id="monthlyIncome"
                  type="number"
                  min={1}
                  value={form.monthlyIncome}
                  onChange={(e) => updateField('monthlyIncome', Number(e.target.value))}
                  className={`${inputClass('monthlyIncome')} font-mono tabular-nums`}
                />
                {errors.monthlyIncome && <p className="mt-1 text-xs text-red-700">{errors.monthlyIncome}</p>}
              </div>

              <div>
                <label htmlFor="annualIncome" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Annual Income (INR) *
                </label>
                <input
                  id="annualIncome"
                  type="number"
                  min={0}
                  value={form.annualIncome}
                  onChange={(e) => updateField('annualIncome', Number(e.target.value))}
                  className={`${inputClass('annualIncome')} font-mono tabular-nums`}
                />
                {errors.annualIncome && <p className="mt-1 text-xs text-red-700">{errors.annualIncome}</p>}
              </div>

              <div>
                <label htmlFor="creditScore" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Credit Score (300–900) *
                </label>
                <input
                  id="creditScore"
                  type="number"
                  min={300}
                  max={900}
                  value={form.creditScore}
                  onChange={(e) => updateField('creditScore', Number(e.target.value))}
                  className={`${inputClass('creditScore')} font-mono tabular-nums`}
                />
                {errors.creditScore && <p className="mt-1 text-xs text-red-700">{errors.creditScore}</p>}
              </div>

              <div>
                <label htmlFor="existingLoanAmount" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Existing Loan Amount (INR)
                </label>
                <input
                  id="existingLoanAmount"
                  type="number"
                  min={0}
                  value={form.existingLoanAmount}
                  onChange={(e) => updateField('existingLoanAmount', Number(e.target.value))}
                  className={`${inputClass('existingLoanAmount')} font-mono tabular-nums`}
                />
                {errors.existingLoanAmount && <p className="mt-1 text-xs text-red-700">{errors.existingLoanAmount}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="numberOfDependents" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Number of Dependents
                </label>
                <input
                  id="numberOfDependents"
                  type="number"
                  min={0}
                  max={15}
                  value={form.numberOfDependents}
                  onChange={(e) => updateField('numberOfDependents', Number(e.target.value))}
                  className={`${inputClass('numberOfDependents')} font-mono tabular-nums sm:max-w-[200px]`}
                />
                {errors.numberOfDependents && <p className="mt-1 text-xs text-red-700">{errors.numberOfDependents}</p>}
              </div>
            </div>
          </section>

          {/* Section 3: Loan Information */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="font-display text-lg font-bold text-navy-900 pb-4 border-b border-slate-100">
              03. Loan Information
            </h2>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="loanAmountRequested" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Loan Amount Requested (INR) *
                </label>
                <input
                  id="loanAmountRequested"
                  type="number"
                  min={10000}
                  value={form.loanAmountRequested}
                  onChange={(e) => updateField('loanAmountRequested', Number(e.target.value))}
                  className={`${inputClass('loanAmountRequested')} font-mono tabular-nums`}
                />
                {errors.loanAmountRequested && <p className="mt-1 text-xs text-red-700">{errors.loanAmountRequested}</p>}
              </div>

              <div>
                <label htmlFor="loanTermMonths" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Loan Term (Months) *
                </label>
                <input
                  id="loanTermMonths"
                  type="number"
                  min={6}
                  max={420}
                  value={form.loanTermMonths}
                  onChange={(e) => updateField('loanTermMonths', Number(e.target.value))}
                  className={`${inputClass('loanTermMonths')} font-mono tabular-nums`}
                />
                {errors.loanTermMonths && <p className="mt-1 text-xs text-red-700">{errors.loanTermMonths}</p>}
              </div>

              <div>
                <label htmlFor="propertyArea" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Property Area *
                </label>
                <select
                  id="propertyArea"
                  value={form.propertyArea}
                  onChange={(e) =>
                    updateField('propertyArea', e.target.value as LoanApplicationInput['propertyArea'])
                  }
                  className={inputClass('propertyArea')}
                >
                  <option value="Urban">Urban</option>
                  <option value="Semi-Urban">Semi-Urban</option>
                  <option value="Rural">Rural</option>
                </select>
              </div>

              <div>
                <label htmlFor="employmentExperienceYears" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Employment Experience (Years)
                </label>
                <input
                  id="employmentExperienceYears"
                  type="number"
                  step="0.5"
                  min={0}
                  max={55}
                  value={form.employmentExperienceYears}
                  onChange={(e) => updateField('employmentExperienceYears', Number(e.target.value))}
                  className={`${inputClass('employmentExperienceYears')} font-mono tabular-nums`}
                />
                {errors.employmentExperienceYears && (
                  <p className="mt-1 text-xs text-red-700">{errors.employmentExperienceYears}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="existingMonthlyDebts" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Existing Monthly Debts / EMIs (INR)
                </label>
                <input
                  id="existingMonthlyDebts"
                  type="number"
                  min={0}
                  value={form.existingMonthlyDebts}
                  onChange={(e) => updateField('existingMonthlyDebts', Number(e.target.value))}
                  className={`${inputClass('existingMonthlyDebts')} font-mono tabular-nums sm:max-w-[260px]`}
                />
                {errors.existingMonthlyDebts && (
                  <p className="mt-1 text-xs text-red-700">{errors.existingMonthlyDebts}</p>
                )}
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {submitting
                ? 'Evaluating Profile...'
                : mode === 'apply'
                  ? 'Submit Application'
                  : 'Check Eligibility'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Right Live Preview Summary Column */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-xl border border-slate-200 bg-navy-900 text-white p-6">
            <div className="flex items-center gap-2 text-ice-200 text-xs font-medium mb-3">
              <Calculator className="h-4 w-4" />
              Live Loan Repayment Preview
            </div>
            <p className="text-xs text-slate-300">Estimated Monthly EMI (at {ILLUSTRATIVE_ANNUAL_RATE}% p.a.)</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-white tabular-nums">
              {formatCurrency(Math.round(previewEmi))}
            </p>
            <div className="mt-5 pt-4 border-t border-white/15 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Requested Principal</span>
                <span className="font-mono text-white tabular-nums">
                  {formatCurrency(Number(form.loanAmountRequested) || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Monthly Income</span>
                <span className="font-mono text-white tabular-nums">
                  {formatCurrency(Number(form.monthlyIncome) || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Tenure</span>
                <span className="font-mono text-white tabular-nums">
                  {Number(form.loanTermMonths) || 0} months
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">EMI-to-Income Ratio</span>
                <span className="font-mono text-white tabular-nums">
                  {form.monthlyIncome > 0
                    ? `${Math.round((previewEmi / form.monthlyIncome) * 1000) / 10}%`
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-navy-900 mb-2">Fairness &amp; Privacy Notice</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              The gender field is collected solely for academic form demonstration and is
              mathematically ignored by the prediction service. No religion, caste, race, or other
              protected characteristic influences the score.
            </p>
            <p className="mt-3 pt-3 border-t border-slate-100 text-xs leading-relaxed text-slate-500">
              Results represent educational estimates only, not binding bank approvals. Final
              underwriting always requires verification and human review.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
