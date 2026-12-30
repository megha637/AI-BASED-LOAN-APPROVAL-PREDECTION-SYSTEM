import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Database,
  FileDown,
  Lock,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../lib/api';
import { AppView } from './Header';

const HERO_IMG = '/src/assets/images/hero_fintech_architecture_1798602267361.jpg';
const ABOUT_IMG = '/src/assets/images/about_credit_analysis_1798602266240.jpg';
const VAULT_IMG = '/src/assets/images/feature_security_vault_1798602265865.jpg';

interface HomeViewProps {
  onNavigate: (view: AppView) => void;
}

export function HomeView({ onNavigate }: HomeViewProps) {
  const [totalEvaluations, setTotalEvaluations] = useState<number>(8);
  const [heroError, setHeroError] = useState(false);
  const [aboutError, setAboutError] = useState(false);
  const [vaultError, setVaultError] = useState(false);

  useEffect(() => {
    api
      .getPublicStats()
      .then((res) => setTotalEvaluations(res.totalEvaluations))
      .catch(() => {});
  }, []);

  return (
    <div className="bg-[#F6F8FB]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-ice-200 tracking-wide mb-4">
                Java Spring Boot · MySQL · Explainable Credit Scoring
              </p>
              <h1 className="font-display text-[clamp(2.2rem,4vw,3.45rem)] font-bold leading-[1.08] tracking-tight text-white max-w-xl">
                AI-Based Loan Approval Prediction System
              </h1>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-300 max-w-lg">
                Smart, Fast and Intelligent Loan Eligibility Assessment. Evaluate borrower repayment
                capacity, debt-to-income balance, and risk indicators with transparent mathematical
                explanations built for academic demonstration.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('apply')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Apply for Loan
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('check')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/25 bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check Eligibility
                </button>
              </div>

              <p className="mt-6 text-xs text-slate-300/80 max-w-md leading-relaxed">
                Educational estimate only. Gender, religion, caste, and race are strictly excluded
                from prediction calculations. Actual credit decisions require human review.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] overflow-hidden rounded-xl border border-white/15 bg-navy-800">
                {!heroError ? (
                  <img
                    src={HERO_IMG}
                    alt="Modern glass and navy institutional banking headquarters atrium"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy-800 to-navy-950 p-8 text-center">
                    <div>
                      <ShieldCheck className="h-12 w-12 text-ice-200 mx-auto mb-3" />
                      <p className="font-display text-lg font-semibold text-white">Institutional Credit Assessment</p>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-white/15 glass-navy px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="text-xs text-ice-200">Scoring Methodology</p>
                      <p className="text-sm font-semibold text-white mt-0.5">
                        100-Point Weighted Scorecard · Logistic Probability Curve
                      </p>
                    </div>
                    <p className="font-mono text-xs text-ice-100 tabular-nums">
                      6 financial factors · 0 protected traits
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column Proof Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="pt-2 lg:pt-0 lg:pr-6">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-navy-900 tabular-nums">
                {totalEvaluations}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Stored Assessments in Database
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:px-6">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-navy-900 tabular-nums">
                6
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Weighted Financial Risk Factors
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:px-6">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-navy-900 tabular-nums">
                0
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Protected Attributes Used in Model
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-6">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-navy-900 tabular-nums">
                3
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Estimated Eligibility Categories
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About the System */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-white">
              {!aboutError ? (
                <img
                  src={ABOUT_IMG}
                  alt="Refined financial analyst desk with navy portfolio and glass refraction"
                  referrerPolicy="no-referrer"
                  onError={() => setAboutError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-ice-50 p-8 text-center">
                  <Scale className="h-10 w-10 text-brand-blue" />
                </div>
              )}
            </div>
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold text-brand-blue mb-3">About the System</p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-navy-900 max-w-2xl">
              Transparent credit evaluation designed for real engineering rigor
            </h2>
            <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-slate-600 max-w-2xl">
              Built as a full-stack academic banking platform, this system replaces opaque black-box
              guesses with a documented, deterministic scoring engine written in Java. Every
              assessment computes projected EMI, debt-to-income ratio, loan-to-income multiple, and
              disposable surplus before categorizing eligibility into High, Moderate, or Low bands.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Fairness by Architecture</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Optional gender fields exist strictly for form demonstration and are never read by
                  the scoring service or persisted into model calculations.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Complete Java &amp; MySQL Source</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Inspect and download the complete Spring Boot 3.3, parameterized JDBC, BCrypt
                  security, and MySQL 8.0 schema ready for IntelliJ IDEA or VS Code.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features — Asymmetric Bento Grid */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-brand-blue mb-3">Key Features</p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
              Engineered from intake form through audit-ready PDF reporting
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Large featured card spanning 2 columns */}
            <div className="md:col-span-2 rounded-xl border border-slate-200 bg-ice-50 p-7 flex flex-col justify-between">
              <div>
                <BarChart3 className="h-6 w-6 text-brand-blue mb-4" />
                <h3 className="font-display text-xl font-bold text-navy-900">
                  Explainable Factor-by-Factor Prediction Engine
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-xl">
                  See exactly why a profile received its estimated probability. Each calculation
                  allocates points across Credit Score (30), Debt-to-Income Ratio (24), Repayment
                  Capacity &amp; LTI (18), Employment Stability (14), Obligations &amp; Area (8),
                  and Household Profile (6), mapped smoothly via a logistic sigmoid curve.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-ice-200 flex flex-wrap gap-x-6 gap-y-2 text-xs font-mono text-navy-800 tabular-nums">
                <span>High: 72% – 96.5%</span>
                <span>Moderate: 45% – 71.9%</span>
                <span>Low: 5% – 44.9%</span>
              </div>
            </div>

            {/* Tall visual security card */}
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-navy-900 text-white flex flex-col">
              <div className="h-44 overflow-hidden">
                {!vaultError ? (
                  <img
                    src={VAULT_IMG}
                    alt="Layered frosted glass and deep navy anodized aluminum security panels"
                    referrerPolicy="no-referrer"
                    onError={() => setVaultError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-navy-800">
                    <Lock className="h-8 w-8 text-ice-200" />
                  </div>
                )}
              </div>
              <div className="p-6 flex-1">
                <h3 className="font-display text-lg font-bold text-white">
                  Hashed Authentication &amp; RBAC
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Passwords are never stored in plain text. Uses salted cryptographic hashing, signed
                  Bearer tokens, and strict role-based separation between applicants and admins.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <FileDown className="h-5 w-5 text-brand-blue mb-3" />
              <h3 className="font-display text-base font-bold text-navy-900">PDF Assessment Reports</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Export any evaluation as a structured banking PDF containing applicant snapshot,
                estimated EMI, risk indicators, and factor explanations.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Database className="h-5 w-5 text-brand-blue mb-3" />
              <h3 className="font-display text-base font-bold text-navy-900">Normalized MySQL Schema</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Includes relational DDL for users, applicants, loan_applications, and
                prediction_results with foreign keys, constraints, and indexes.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <ShieldCheck className="h-5 w-5 text-brand-blue mb-3" />
              <h3 className="font-display text-base font-bold text-navy-900">Admin Analytics Console</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Interactive charts, category filtering, search, manual review status updates, and
                record management protected by admin authentication.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-brand-blue mb-3">How It Works</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
            Four clear steps from profile entry to review
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-slate-200 pt-8">
          {[
            {
              step: '01. Create Account',
              desc: 'Register securely or sign in to save applications and track assessment history across sessions.',
            },
            {
              step: '02. Enter Profile',
              desc: 'Complete personal, financial, and loan details with real-time input validation and error guidance.',
            },
            {
              step: '03. Run Assessment',
              desc: 'The scoring engine calculates EMI, debt-to-income ratio, weighted points, and approval probability.',
            },
            {
              step: '04. Review & Export',
              desc: 'Inspect positive and negative drivers, download a formatted PDF report, and await human review.',
            },
          ].map((item) => (
            <div key={item.step}>
              <h3 className="font-display text-base font-bold text-navy-900">{item.step}</h3>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Technology Used */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-brand-blue mb-3">Technology Used</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">
                Full-stack architecture across live preview and Java Spring Boot
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('source')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-navy-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Java &amp; MySQL Source
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3.5 px-5">Layer</th>
                  <th className="py-3.5 px-5">Java Spring Boot Deliverable</th>
                  <th className="py-3.5 px-5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-navy-900">Frontend</td>
                  <td className="py-3.5 px-5 text-slate-700 font-mono text-xs">HTML5 · CSS3 · JavaScript · Bootstrap 5</td>
                  <td className="py-3.5 px-5 text-slate-600">Responsive banking interface, charts, validation, PDF export</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-navy-900">Backend</td>
                  <td className="py-3.5 px-5 text-slate-700 font-mono text-xs">Java 17 · Spring Boot 3.3 · Spring MVC · REST</td>
                  <td className="py-3.5 px-5 text-slate-600">Application APIs, validation, exception handling, scoring logic</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-navy-900">Security</td>
                  <td className="py-3.5 px-5 text-slate-700 font-mono text-xs">Spring Security · BCrypt · JWT</td>
                  <td className="py-3.5 px-5 text-slate-600">Password hashing, stateless auth, USER &amp; ADMIN authorization</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-navy-900">Data Access</td>
                  <td className="py-3.5 px-5 text-slate-700 font-mono text-xs">JDBC (JdbcTemplate) · MySQL 8.0</td>
                  <td className="py-3.5 px-5 text-slate-600">Parameterized SQL queries storing applicants &amp; predictions</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA Band */}
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Test an applicant profile in under a minute
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-xl">
              Try sample High, Moderate, or Low eligibility profiles directly or register to store
              and download PDF assessment reports.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('check')}
              className="px-5 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run Eligibility Check
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <p className="font-display text-sm font-bold text-navy-900">
                AI-Based Loan Approval Prediction System
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-xl">
                Engineering college academic demonstration project. Predictions are educational
                estimates generated from documented scoring rules and do not represent actual bank
                approvals or lending commitments.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 shrink-0">
              <button type="button" onClick={() => onNavigate('home')} className="hover:text-navy-900 cursor-pointer">
                Home
              </button>
              <button type="button" onClick={() => onNavigate('check')} className="hover:text-navy-900 cursor-pointer">
                Check Eligibility
              </button>
              <button type="button" onClick={() => onNavigate('apply')} className="hover:text-navy-900 cursor-pointer">
                Apply
              </button>
              <button type="button" onClick={() => onNavigate('source')} className="hover:text-navy-900 cursor-pointer">
                Java Source
              </button>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap justify-between gap-4 text-xs text-slate-500">
            <span>© 2026 LendScore Academic Project</span>
            <span>Java Spring Boot · Spring MVC · JDBC · MySQL</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
