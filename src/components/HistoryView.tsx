import { useEffect, useState } from 'react';
import { Download, Eye, Plus, LogOut } from 'lucide-react';
import { api } from '../lib/api';
import { downloadPredictionPdf } from '../lib/pdfReport';
import { formatCurrency, formatDate } from '../lib/format';
import { AuthUser, EligibilityCategory, StoredLoanRecord } from '../shared/types';

interface HistoryViewProps {
  user: AuthUser;
  onNewApplication: () => void;
  onViewResult: (record: StoredLoanRecord) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function HistoryView({
  user,
  onNewApplication,
  onViewResult,
  onLogout,
  onNotify,
}: HistoryViewProps) {
  const [records, setRecords] = useState<StoredLoanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .getLoanHistory()
      .then((res) => {
        setRecords(res.applications);
        setError('');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load application history.');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-brand-blue mb-1">Applicant Workspace</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
            Application &amp; Prediction History
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Signed in as {user.fullName} · {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNewApplication}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New Application
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <h2 className="font-display text-lg font-bold text-navy-900">No saved applications yet</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Submit your first loan application to store its financial analysis and download a PDF report.
          </p>
          <button
            type="button"
            onClick={onNewApplication}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-blue text-sm font-semibold text-white hover:bg-brand-blue-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Apply for Loan
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3.5 px-5">Application ID</th>
                  <th className="py-3.5 px-5">Applicant</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Est. Prob.</th>
                  <th className="py-3.5 px-5">Eligibility</th>
                  <th className="py-3.5 px-5">Review Status</th>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => {
                  const isHigh = rec.prediction.eligibilityCategory === EligibilityCategory.HIGH;
                  const isMod = rec.prediction.eligibilityCategory === EligibilityCategory.MODERATE;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono text-xs font-medium text-navy-900 whitespace-nowrap">
                        {rec.applicationCode}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                        {rec.input.applicantName}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {formatCurrency(rec.input.loanAmountRequested)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs font-semibold text-navy-900 whitespace-nowrap tabular-nums">
                        {rec.prediction.approvalProbability}%
                      </td>
                      <td className="py-3.5 px-5 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            isHigh ? 'text-emerald-700' : isMod ? 'text-amber-700' : 'text-red-700'
                          }
                        >
                          {rec.prediction.eligibilityCategory.replace(' Estimated Eligibility', '')}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                        {rec.reviewStatus}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDate(rec.createdAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewResult(rec)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:text-brand-blue-hover cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              downloadPredictionPdf({
                                applicationCode: rec.applicationCode,
                                createdAt: rec.createdAt,
                                input: rec.input,
                                prediction: rec.prediction,
                              });
                              onNotify('success', `Downloaded report for ${rec.applicationCode}.`);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
