import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Info,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  EligibilityCategory,
  LoanApplicationInput,
  PredictionBreakdown,
} from '../shared/types';
import { formatCurrency, formatDate } from '../lib/format';
import { downloadPredictionPdf } from '../lib/pdfReport';

interface PredictionResultViewProps {
  applicationCode: string;
  createdAt: string;
  input: LoanApplicationInput;
  prediction: PredictionBreakdown;
  persisted: boolean;
  onBack: () => void;
  onApplyAgain: () => void;
  onViewHistory: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function PredictionResultView({
  applicationCode,
  createdAt,
  input,
  prediction,
  persisted,
  onBack,
  onApplyAgain,
  onViewHistory,
  onNotify,
}: PredictionResultViewProps) {
  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    const target = prediction.approvalProbability;
    const duration = 700;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedPct(Math.round(target * eased * 10) / 10);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [prediction.approvalProbability]);

  const isHigh = prediction.eligibilityCategory === EligibilityCategory.HIGH;
  const isMod = prediction.eligibilityCategory === EligibilityCategory.MODERATE;

  const accentHex = isHigh ? '#047857' : isMod ? '#B45309' : '#B91C1C';
  const surfaceClass = isHigh
    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
    : isMod
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-red-50 text-red-800 border-red-200';

  const StatusIcon = isHigh ? CheckCircle2 : isMod ? AlertTriangle : ShieldAlert;

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (Math.max(0, Math.min(100, animatedPct)) / 100) * circumference;

  const chartData = prediction.factors.map((f) => ({
    name: f.name.replace(' & ', ' / '),
    awarded: f.scoreAwarded,
    max: f.maxScore,
    pct: Math.round((f.scoreAwarded / f.maxScore) * 100),
    sentiment: f.sentiment,
  }));

  const handleDownloadPdf = () => {
    try {
      downloadPredictionPdf({ applicationCode, createdAt, input, prediction });
      onNotify('success', 'PDF assessment report downloaded.');
    } catch {
      onNotify('error', 'Could not generate PDF report.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Form
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">
            Prediction Result Dashboard
          </h1>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {applicationCode} · {input.applicantName} · {formatDate(createdAt)}
            {persisted ? ' · Saved to history' : ' · Unsaved estimate'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {persisted && (
            <button
              type="button"
              onClick={onViewHistory}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              View History
            </button>
          )}
          <button
            type="button"
            onClick={onApplyAgain}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            New Evaluation
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download Report
          </button>
        </div>
      </div>

      {/* Main Outcome Hero Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-7 flex flex-col items-center justify-center text-center">
          <div className="relative h-44 w-44">
            <svg className="h-44 w-44 -rotate-90" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="14"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={accentHex}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-bold text-navy-900 tabular-nums">
                {animatedPct.toFixed(1)}%
              </span>
              <span className="text-[11px] font-medium text-slate-500 mt-0.5">
                Est. Probability
              </span>
            </div>
          </div>

          <div
            className={`mt-5 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold ${surfaceClass}`}
          >
            <StatusIcon className="h-4 w-4 shrink-0" />
            {prediction.eligibilityCategory}
          </div>

          <p className="mt-3 text-xs text-slate-600 font-medium">
            {prediction.riskLevel} · Weighted Score: <span className="font-mono tabular-nums">{prediction.rawScore}/100</span>
          </p>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-7">
            <h2 className="font-display text-lg font-bold text-navy-900">Assessment Summary</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
              {prediction.summaryExplanation}
            </p>

            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-5 text-sm">
              <div>
                <p className="text-xs text-slate-500">Applicant</p>
                <p className="mt-0.5 font-semibold text-navy-900 truncate">{input.applicantName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Requested Loan</p>
                <p className="mt-0.5 font-mono font-semibold text-navy-900 tabular-nums">
                  {formatCurrency(input.loanAmountRequested)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Loan Term</p>
                <p className="mt-0.5 font-mono font-semibold text-navy-900 tabular-nums">
                  {input.loanTermMonths} months
                </p>
              </div>
            </div>
          </div>

          {/* 4 Financial Analysis Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Est. Monthly EMI</p>
              <p className="mt-1 font-mono text-lg font-semibold text-navy-900 tabular-nums">
                {formatCurrency(prediction.estimatedMonthlyEmi)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{prediction.estimatedAnnualRate}% p.a.</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Debt-to-Income</p>
              <p className="mt-1 font-mono text-lg font-semibold text-navy-900 tabular-nums">
                {prediction.debtToIncomeRatio}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Target &le; 35%</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Loan-to-Income</p>
              <p className="mt-1 font-mono text-lg font-semibold text-navy-900 tabular-nums">
                {prediction.loanToIncomeRatio}x
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Annual multiple</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Monthly Surplus</p>
              <p className="mt-1 font-mono text-lg font-semibold text-navy-900 tabular-nums">
                {formatCurrency(prediction.disposableMonthlyIncome)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{prediction.repaymentCapacityPercent}% free</p>
            </div>
          </div>
        </div>
      </div>

      {/* Factor Breakdown Chart + Drivers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-navy-900 mb-1">
            Weighted Factor Attainment (%)
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Percentage of maximum available points earned across each financial dimension
          </p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={160}
                  tick={{ fontSize: 11, fill: '#0F172A' }}
                />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, props: { payload?: { awarded: number; max: number } }) => [
                    `${value}% (${props.payload?.awarded ?? 0}/${props.payload?.max ?? 0} pts)`,
                    'Score Attainment',
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="pct" radius={[0, 6, 6, 0]} barSize={24}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.sentiment === 'positive'
                          ? '#047857'
                          : entry.sentiment === 'neutral'
                            ? '#B45309'
                            : '#B91C1C'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div>
            <h3 className="font-display text-base font-bold text-navy-900 mb-3">
              Positive Factors
            </h3>
            {prediction.positiveFactors.length > 0 ? (
              <ul className="space-y-2.5">
                {prediction.positiveFactors.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                No strong positive drivers identified for the current input values.
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-slate-100">
            <h3 className="font-display text-base font-bold text-navy-900 mb-3">
              Areas Weighing Down the Score
            </h3>
            {prediction.negativeFactors.length > 0 ? (
              <ul className="space-y-2.5">
                {prediction.negativeFactors.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                    <AlertTriangle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                No major negative risk factors triggered across the evaluated categories.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-bold text-navy-900">
            Complete Explainable Scoring Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-6">Scoring Factor</th>
                <th className="py-3 px-6">Observed Value</th>
                <th className="py-3 px-6 text-right">Points Awarded</th>
                <th className="py-3 px-6">Impact</th>
                <th className="py-3 px-6">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prediction.factors.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-6 font-semibold text-navy-900 whitespace-nowrap">{f.name}</td>
                  <td className="py-3.5 px-6 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">{f.valueLabel}</td>
                  <td className="py-3.5 px-6 text-right font-mono text-xs font-semibold text-navy-900 whitespace-nowrap tabular-nums">
                    {f.scoreAwarded} / {f.maxScore}
                  </td>
                  <td className="py-3.5 px-6 text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        f.sentiment === 'positive'
                          ? 'text-emerald-700'
                          : f.sentiment === 'neutral'
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }
                    >
                      {f.sentiment === 'positive'
                        ? 'Favorable'
                        : f.sentiment === 'neutral'
                          ? 'Neutral'
                          : 'Risk Factor'}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-xs text-slate-600 max-w-md">{f.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Educational Disclaimer */}
      <div className="rounded-xl border border-ice-200 bg-ice-50 p-5 flex items-start gap-3">
        <Info className="h-5 w-5 text-brand-blue shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-navy-900 space-y-1">
          <p className="font-semibold">{prediction.fairnessNotice}</p>
          <p className="text-slate-700">{prediction.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}
