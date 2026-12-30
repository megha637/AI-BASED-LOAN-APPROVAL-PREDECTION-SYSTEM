import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Eye,
  Lock,
  LogOut,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api';
import { downloadPredictionPdf } from '../lib/pdfReport';
import { formatCompactCurrency, formatCurrency, formatDate } from '../lib/format';
import {
  AdminDashboardPayload,
  AuthUser,
  EligibilityCategory,
  ReviewStatus,
  RiskLevel,
  StoredLoanRecord,
  UserRole,
} from '../shared/types';

interface AdminDashboardViewProps {
  user: AuthUser | null;
  onGoToAuth: (mode: 'login' | 'admin-setup') => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function AdminDashboardView({
  user,
  onGoToAuth,
  onLogout,
  onNotify,
}: AdminDashboardViewProps) {
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [selected, setSelected] = useState<StoredLoanRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ReviewStatus>(ReviewStatus.PENDING_REVIEW);
  const [editNotes, setEditNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);

  const isAdmin = user?.role === UserRole.ADMIN;

  useEffect(() => {
    if (!isAdmin) {
      api
        .getAdminStatus()
        .then((s) => setSetupRequired(s.setupRequired))
        .catch(() => {});
    }
  }, [isAdmin]);

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const data = await api.getAdminDashboard({
        search,
        category: categoryFilter,
        risk: riskFilter,
      });
      setDashboard(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin analytics.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, search, categoryFilter, riskFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const openDetails = (record: StoredLoanRecord) => {
    setSelected(record);
    setEditStatus(record.reviewStatus);
    setEditNotes(record.reviewNotes || '');
  };

  const handleSaveReview = async () => {
    if (!selected) return;
    setSavingReview(true);
    try {
      await api.updateLoanReview(selected.id, editStatus, editNotes);
      onNotify('success', `Updated review status for ${selected.applicationCode}.`);
      setSelected(null);
      await loadDashboard();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update review.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDelete = async (record: StoredLoanRecord) => {
    try {
      await api.deleteLoan(record.id);
      onNotify('success', `Deleted application ${record.applicationCode}.`);
      if (selected?.id === record.id) setSelected(null);
      await loadDashboard();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete application.');
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-ice-50 text-brand-blue">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900">
            Role-Protected Admin Dashboard
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 max-w-md mx-auto">
            {setupRequired
              ? 'No administrator password has been configured yet. Complete the one-time First-Run Admin Setup to protect and access aggregate analytics, applicant details, and application review tools.'
              : user
                ? `You are currently signed in as ${user.email} (${user.role}). Sign in with an administrator account to access this console.`
                : 'Sign in with an administrator account to inspect total applications, risk distributions, and prediction history.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {setupRequired ? (
              <button
                type="button"
                onClick={() => onGoToAuth('admin-setup')}
                className="px-6 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-sm font-semibold text-white cursor-pointer"
              >
                First-Run Admin Setup
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onGoToAuth('login')}
                className="px-6 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-sm font-semibold text-white cursor-pointer"
              >
                Sign In as Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-brand-blue mb-1">Administrator Console</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">
            Application &amp; Risk Analytics
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Signed in as {user?.fullName} · {user?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      {dashboard && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Total Applications</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-navy-900 tabular-nums">
                {dashboard.summary.totalApplications}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-emerald-700 font-medium">High Estimated</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
                {dashboard.summary.highEligibilityCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-amber-700 font-medium">Moderate Estimated</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-amber-800 tabular-nums">
                {dashboard.summary.moderateEligibilityCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-red-700 font-medium">Low Estimated</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-red-800 tabular-nums">
                {dashboard.summary.lowEligibilityCount}
              </p>
            </div>
            <div className="col-span-2 lg:col-span-1 rounded-xl border border-slate-200 bg-navy-900 text-white p-5">
              <p className="text-xs text-ice-200">Total Requested</p>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">
                {formatCompactCurrency(dashboard.summary.totalRequestedAmount)}
              </p>
            </div>
          </div>

          {/* Interactive Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-navy-900 mb-1">
                Eligibility Category Share
              </h2>
              <p className="text-xs text-slate-500 mb-4">Distribution across three risk tiers</p>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboard.charts.byCategory}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {dashboard.charts.byCategory.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-navy-900 mb-1">
                Credit Score Band vs. Eligibility
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Application count stacked by credit score range
              </p>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.charts.byCreditBand} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="band" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#334155' }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="high" name="High" stackId="a" fill="#047857" />
                    <Bar dataKey="moderate" name="Moderate" stackId="a" fill="#B45309" />
                    <Bar dataKey="low" name="Low" stackId="a" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-navy-900 mb-1">
                Monthly Application Trend
              </h2>
              <p className="text-xs text-slate-500 mb-4">Stored evaluations by submission month</p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.charts.byMonth} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#334155' }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                    />
                    <Bar dataKey="applications" name="Applications" fill="#1D4ED8" radius={[5, 5, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-navy-900 mb-1">
                Avg. Probability by Property Area
              </h2>
              <p className="text-xs text-slate-500 mb-4">Comparison across Urban, Semi-Urban, and Rural</p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.charts.byPropertyArea} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="area" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#334155' }} />
                    <Tooltip
                      formatter={(val: unknown) => [`${val}%`, 'Avg Est. Probability']}
                      contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                    />
                    <Bar dataKey="avgProb" fill="#0B1E3D" radius={[5, 5, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar + Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-navy-900">
                  Recent Applications &amp; Prediction History
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Showing {dashboard.applications.length} matching records · Avg. Credit Score {dashboard.summary.averageCreditScore}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID, name, area..."
                    className="rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 w-56 focus:border-brand-blue"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                >
                  <option value="ALL">All Categories</option>
                  <option value={EligibilityCategory.HIGH}>High Estimated</option>
                  <option value={EligibilityCategory.MODERATE}>Moderate Estimated</option>
                  <option value={EligibilityCategory.LOW}>Low Estimated</option>
                </select>
                <select
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                >
                  <option value="ALL">All Risk Levels</option>
                  <option value={RiskLevel.LOW}>Low Risk</option>
                  <option value={RiskLevel.MODERATE}>Moderate Risk</option>
                  <option value={RiskLevel.HIGH}>High Risk</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-10 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : dashboard.applications.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No applications match your search and filter criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="py-3 px-5">Application ID</th>
                      <th className="py-3 px-5">Applicant</th>
                      <th className="py-3 px-5">Credit Score</th>
                      <th className="py-3 px-5 text-right">Loan Amount</th>
                      <th className="py-3 px-5 text-right">Prob.</th>
                      <th className="py-3 px-5">Eligibility</th>
                      <th className="py-3 px-5">Review Status</th>
                      <th className="py-3 px-5 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dashboard.applications.map((rec) => {
                      const isHigh = rec.prediction.eligibilityCategory === EligibilityCategory.HIGH;
                      const isMod = rec.prediction.eligibilityCategory === EligibilityCategory.MODERATE;
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5 font-mono text-xs text-navy-900 whitespace-nowrap">
                            {rec.applicationCode}
                          </td>
                          <td className="py-3 px-5 whitespace-nowrap">
                            <p className="font-medium text-slate-900">{rec.input.applicantName}</p>
                            <p className="text-[11px] text-slate-500">
                              {rec.input.employmentType} · {rec.input.propertyArea}
                            </p>
                          </td>
                          <td className="py-3 px-5 font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                            {rec.input.creditScore}
                          </td>
                          <td className="py-3 px-5 text-right font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                            {formatCurrency(rec.input.loanAmountRequested)}
                          </td>
                          <td className="py-3 px-5 text-right font-mono text-xs font-semibold text-navy-900 whitespace-nowrap tabular-nums">
                            {rec.prediction.approvalProbability}%
                          </td>
                          <td className="py-3 px-5 text-xs font-semibold whitespace-nowrap">
                            <span
                              className={
                                isHigh ? 'text-emerald-700' : isMod ? 'text-amber-700' : 'text-red-700'
                              }
                            >
                              {rec.prediction.eligibilityCategory.replace(' Estimated Eligibility', '')}
                            </span>
                          </td>
                          <td className="py-3 px-5 text-xs text-slate-600 whitespace-nowrap">
                            {rec.reviewStatus}
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => openDetails(rec)}
                                className="text-brand-blue hover:text-brand-blue-hover cursor-pointer"
                                title="Inspect and update review status"
                                aria-label={`Inspect ${rec.applicationCode}`}
                              >
                                <Eye className="h-4 w-4" />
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
                                  onNotify('success', `Downloaded PDF for ${rec.applicationCode}.`);
                                }}
                                className="text-slate-600 hover:text-navy-900 cursor-pointer"
                                title="Download PDF report"
                                aria-label={`Download PDF for ${rec.applicationCode}`}
                              >
                                <Download className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(rec)}
                                className="text-red-600 hover:text-red-800 cursor-pointer"
                                title="Delete record"
                                aria-label={`Delete ${rec.applicationCode}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Detail & Manual Review Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-app-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="font-mono text-xs text-slate-500">{selected.applicationCode} · {formatDate(selected.createdAt)}</p>
                <h3 id="modal-app-title" className="font-display text-xl font-bold text-navy-900 mt-0.5">
                  {selected.input.applicantName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-slate-500">Eligibility Category</p>
                <p className="font-semibold text-navy-900 mt-0.5">{selected.prediction.eligibilityCategory}</p>
              </div>
              <div>
                <p className="text-slate-500">Est. Probability</p>
                <p className="font-mono font-semibold text-navy-900 mt-0.5 tabular-nums">{selected.prediction.approvalProbability}%</p>
              </div>
              <div>
                <p className="text-slate-500">Credit Score</p>
                <p className="font-mono font-semibold text-navy-900 mt-0.5 tabular-nums">{selected.input.creditScore}</p>
              </div>
              <div>
                <p className="text-slate-500">Monthly Income</p>
                <p className="font-mono font-semibold text-navy-900 mt-0.5 tabular-nums">{formatCurrency(selected.input.monthlyIncome)}</p>
              </div>
              <div>
                <p className="text-slate-500">Requested Loan</p>
                <p className="font-mono font-semibold text-navy-900 mt-0.5 tabular-nums">{formatCurrency(selected.input.loanAmountRequested)}</p>
              </div>
              <div>
                <p className="text-slate-500">DTI Ratio</p>
                <p className="font-mono font-semibold text-navy-900 mt-0.5 tabular-nums">{selected.prediction.debtToIncomeRatio}%</p>
              </div>
            </div>

            <p className="mt-5 text-xs leading-relaxed text-slate-600 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
              {selected.prediction.summaryExplanation}
            </p>

            <div className="mt-6 pt-5 border-t border-slate-200 space-y-4">
              <div>
                <label htmlFor="review-status" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Manual Human Review Status
                </label>
                <select
                  id="review-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ReviewStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                >
                  {Object.values(ReviewStatus).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="review-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reviewer Notes
                </label>
                <textarea
                  id="review-notes"
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Document verification notes or recommendations..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveReview}
                  disabled={savingReview}
                  className="px-5 py-2 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {savingReview ? 'Saving...' : 'Save Review Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
