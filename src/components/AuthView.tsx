import { FormEvent, useEffect, useState } from 'react';
import { ShieldCheck, Lock, UserPlus, LogIn } from 'lucide-react';
import { api, setAuthToken } from '../lib/api';
import { AuthUser } from '../shared/types';

interface AuthViewProps {
  initialMode?: 'login' | 'register' | 'admin-setup';
  onSuccess: (user: AuthUser) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function AuthView({ initialMode = 'login', onSuccess, onNotify }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin-setup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [adminStatus, setAdminStatus] = useState<{
    envConfigured: boolean;
    adminClaimed: boolean;
    setupRequired: boolean;
    hintEmail?: string;
  } | null>(null);

  useEffect(() => {
    api
      .getAdminStatus()
      .then((status) => {
        setAdminStatus(status);
        if (initialMode === 'admin-setup' && status.setupRequired) {
          setMode('admin-setup');
        }
      })
      .catch(() => {});
  }, [initialMode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < (mode === 'login' ? 1 : 8)) {
      setError(
        mode === 'login'
          ? 'Enter your password.'
          : 'Password must be at least 8 characters long.',
      );
      return;
    }
    if ((mode === 'register' || mode === 'admin-setup') && fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if ((mode === 'register' || mode === 'admin-setup') && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      let res: { token: string; user: AuthUser };
      if (mode === 'login') {
        res = await api.login({ email: trimmedEmail, password });
        onNotify('success', `Signed in as ${res.user.fullName}.`);
      } else if (mode === 'register') {
        res = await api.register({ fullName: fullName.trim(), email: trimmedEmail, password });
        onNotify('success', 'Account created securely. Welcome!');
      } else {
        res = await api.claimAdmin({ fullName: fullName.trim(), email: trimmedEmail, password });
        onNotify('success', 'Administrator account configured and signed in.');
      }
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Left Institutional Context Panel */}
        <div className="lg:col-span-5 bg-navy-900 text-white p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-ice-200 mb-3">Account Security</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Secure access for applicants and reviewers
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              All passwords are salted and hashed on the server using cryptographic key derivation.
              Signed session tokens remain strictly in browser memory and enforce role-based access
              for the Admin Dashboard.
            </p>
          </div>

          <div className="mt-10 space-y-4 pt-6 border-t border-white/15 text-xs text-slate-200">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-ice-200 shrink-0 mt-0.5" />
              <span>Applicant accounts store personal applications and downloadable PDF reports.</span>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="h-4 w-4 text-ice-200 shrink-0 mt-0.5" />
              <span>Administrator role unlocks aggregate statistics, charts, and human review status.</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 lg:p-10">
          {/* Segmented control tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'login' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'register' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Create Account
            </button>
            {adminStatus?.setupRequired && (
              <button
                type="button"
                onClick={() => {
                  setMode('admin-setup');
                  setError('');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'admin-setup' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                First-Run Admin Setup
              </button>
            )}
          </div>

          <h2 className="font-display text-xl font-bold text-navy-900">
            {mode === 'login'
              ? 'Sign in to your account'
              : mode === 'register'
                ? 'Register a new applicant account'
                : 'Claim administrator account'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {mode === 'login'
              ? 'Enter your email and password to access your applications or the admin console.'
              : mode === 'register'
                ? 'Create a standard applicant account to submit applications and view history.'
                : 'No administrator password is set yet. Create the first administrator account now; this setup locks automatically once saved.'}
          </p>

          {mode === 'login' && adminStatus?.envConfigured && adminStatus.hintEmail && (
            <p className="mt-3 text-xs text-slate-500">
              Admin email configured via environment: <span className="font-mono text-navy-900">{adminStatus.hintEmail}</span>
            </p>
          )}

          {error && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {(mode === 'register' || mode === 'admin-setup') && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-blue"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.edu"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-blue"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Enter password' : 'Minimum 8 characters'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-blue"
              />
            </div>

            {(mode === 'register' || mode === 'admin-setup') && (
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="auth-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-blue"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Applicant Account'
                    : 'Set Up Administrator'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
