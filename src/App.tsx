import { useEffect, useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import { auth, onAuthStateChanged, signOutUser, type User } from './lib/firebase';
import { parseAndProfileFile } from './lib/profiler';
import type { DatasetProfile, GeminiAnalysisResult } from './types/analytics';
import { LoginScreen } from './components/LoginScreen';
import { UploadPreviewScreen } from './components/UploadPreviewScreen';
import { AnalysisResultsScreen } from './components/AnalysisResultsScreen';

function UserAvatar({ user }: { user: User }) {
  const [imgError, setImgError] = useState(false);
  const initials = (user.displayName || user.email || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (user.photoURL && !imgError) {
    return (
      <img
        src={user.photoURL}
        alt={user.displayName || 'User profile'}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
      />
    );
  }

  return (
    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-semibold shrink-0">
      {initials}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [businessQuestion, setBusinessQuestion] = useState('');
  const [analysis, setAnalysis] = useState<GeminiAnalysisResult | null>(null);

  const [parsing, setParsing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'upload' | 'results'>('upload');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setAnalysis(null);
        setBusinessQuestion('');
        setError(null);
        setActiveView('upload');
      }
    });
    return () => unsubscribe();
  }, []);

  const handleFileSelected = async (file: File) => {
    setError(null);
    setAnalysis(null);
    setActiveView('upload');
    setParsing(true);
    try {
      const nextProfile = await parseAndProfileFile(file);
      setProfile(nextProfile);
    } catch (err: unknown) {
      setProfile(null);
      setError(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setParsing(false);
    }
  };

  const handleClearDataset = () => {
    setProfile(null);
    setAnalysis(null);
    setError(null);
    setActiveView('upload');
  };

  const handleRunAnalysis = async () => {
    if (!profile) return;
    setError(null);
    setAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          businessQuestion,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Gemini AI analysis failed. Please try again.');
      }
      setAnalysis(data as GeminiAnalysisResult);
      setActiveView('results');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the analysis service. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign-out failed. Please try again.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Checking authentication...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveView('upload')}
            className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Data Analytics Advisor Lite
          </button>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveView('upload')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'upload'
                  ? 'text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dataset &amp; Profile
            </button>
            <button
              type="button"
              onClick={() => analysis && setActiveView('results')}
              disabled={!analysis}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeView === 'results'
                  ? 'text-indigo-700 cursor-pointer'
                  : analysis
                    ? 'text-slate-600 hover:text-slate-900 cursor-pointer'
                    : 'text-slate-300 cursor-not-allowed'
              }`}
            >
              AI Report
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <UserAvatar user={user} />
            <span className="hidden md:inline text-sm font-medium text-slate-700 max-w-[160px] truncate">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        {activeView === 'results' && profile && analysis ? (
          <AnalysisResultsScreen
            profile={profile}
            analysis={analysis}
            businessQuestion={businessQuestion}
            onBackToPreview={() => setActiveView('upload')}
            onAnalyzeAnother={handleClearDataset}
          />
        ) : (
          <UploadPreviewScreen
            profile={profile}
            businessQuestion={businessQuestion}
            parsing={parsing}
            analyzing={analyzing}
            error={error}
            onFileSelected={handleFileSelected}
            onClearDataset={handleClearDataset}
            onBusinessQuestionChange={setBusinessQuestion}
            onRunAnalysis={handleRunAnalysis}
          />
        )}
      </main>

      <footer className="max-w-6xl w-full mx-auto px-6 py-6 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>AI-Powered Data Analytics Advisor Lite</span>
        <span>Uploaded files remain in temporary browser memory</span>
      </footer>
    </div>
  );
}
