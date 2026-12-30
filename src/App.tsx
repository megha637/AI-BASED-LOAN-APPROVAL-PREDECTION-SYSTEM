import { useCallback, useState } from 'react';
import { AppView, Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { AuthView } from './components/AuthView';
import { LoanFormView } from './components/LoanFormView';
import { PredictionResultView } from './components/PredictionResultView';
import { HistoryView } from './components/HistoryView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { JavaSourceView } from './components/JavaSourceView';
import { Toast, ToastMessage } from './components/Toast';
import { api, setAuthToken } from './lib/api';
import {
  AuthUser,
  LoanApplicationInput,
  PredictionBreakdown,
  StoredLoanRecord,
  UserRole,
} from './shared/types';

interface ActiveResult {
  applicationCode: string;
  createdAt: string;
  input: LoanApplicationInput;
  prediction: PredictionBreakdown;
  persisted: boolean;
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'admin-setup'>('login');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeResult, setActiveResult] = useState<ActiveResult | null>(null);
  const [lastFormMode, setLastFormMode] = useState<'check' | 'apply'>('check');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4000);
  }, []);

  const handleNavigate = useCallback((next: AppView) => {
    if (next === 'check' || next === 'apply') {
      setLastFormMode(next);
    }
    if (next === 'auth') {
      setAuthInitialMode('login');
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors during sign-out cleanup
    }
    setAuthToken(null);
    setUser(null);
    setView('home');
    notify('success', 'You have been signed out.');
  }, [notify]);

  const handleAuthSuccess = useCallback((authedUser: AuthUser) => {
    setUser(authedUser);
    if (authedUser.role === UserRole.ADMIN) {
      setView('admin');
    } else {
      setView(lastFormMode === 'apply' ? 'apply' : 'history');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lastFormMode]);

  const handleResultReady = useCallback((result: ActiveResult) => {
    setActiveResult(result);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleViewHistoryRecord = useCallback((record: StoredLoanRecord) => {
    setActiveResult({
      applicationCode: record.applicationCode,
      createdAt: record.createdAt,
      input: record.input,
      prediction: record.prediction,
      persisted: true,
    });
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-slate-900">
      <Header
        activeView={view}
        user={user}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {view === 'home' && <HomeView onNavigate={handleNavigate} />}

        {view === 'auth' && (
          <AuthView
            initialMode={authInitialMode}
            onSuccess={handleAuthSuccess}
            onNotify={notify}
          />
        )}

        {(view === 'check' || view === 'apply') && (
          <LoanFormView
            mode={view}
            user={user}
            onResultReady={handleResultReady}
            onRequireAuth={() => {
              setAuthInitialMode('login');
              setView('auth');
            }}
            onNotify={notify}
          />
        )}

        {view === 'result' && activeResult && (
          <PredictionResultView
            applicationCode={activeResult.applicationCode}
            createdAt={activeResult.createdAt}
            input={activeResult.input}
            prediction={activeResult.prediction}
            persisted={activeResult.persisted}
            onBack={() => handleNavigate(lastFormMode)}
            onApplyAgain={() => handleNavigate(user ? 'apply' : 'check')}
            onViewHistory={() => handleNavigate('history')}
            onNotify={notify}
          />
        )}

        {view === 'history' && user && (
          <HistoryView
            user={user}
            onNewApplication={() => handleNavigate('apply')}
            onViewResult={handleViewHistoryRecord}
            onLogout={handleLogout}
            onNotify={notify}
          />
        )}

        {view === 'admin' && (
          <AdminDashboardView
            user={user}
            onGoToAuth={(mode) => {
              setAuthInitialMode(mode);
              setView('auth');
            }}
            onLogout={handleLogout}
            onNotify={notify}
          />
        )}

        {view === 'source' && <JavaSourceView onNotify={notify} />}
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
