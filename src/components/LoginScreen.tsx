import { useState } from 'react';
import { BarChart3, AlertCircle, Loader2, Lock } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

export function LoginScreen() {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Google sign-in could not be completed. Please try again.';
      if (message.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing authentication.');
      } else if (message.includes('unauthorized-domain')) {
        setError(
          'This domain is not authorized in Firebase Authentication settings. Please add it under Authorized Domains in the Firebase console.'
        );
      } else {
        setError(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <span className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Data Analytics Advisor Lite
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          MBA Entrepreneurship &amp; Innovation
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-700">
              <BarChart3 className="w-4 h-4" />
              <span>AI-Powered Data Analytics Advisor Lite</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Turn raw business spreadsheets into structured ML strategy.
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Upload any CSV or Excel dataset to generate automatic statistical profiling,
              data-quality diagnostics, and ranked machine learning algorithm recommendations
              tailored to your business objective.
            </p>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">01. Automatic Profiling</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Real missing-value counts, duplicates, types, and numerical summaries.
                </p>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">02. AI Recommendations</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Context-aware algorithm rankings beyond a fixed checklist.
                </p>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">03. Exportable Report</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Download a structured advisory brief ready for review or printing.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-medium mb-2">
                <Lock className="w-3.5 h-3.5" />
                <span>Authenticated Access Required</span>
              </div>
              <h2 className="text-xl font-semibold text-slate-900">
                Sign in to continue
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Access to the dataset profiler and AI advisor requires a verified Google account.
                Uploaded datasets remain strictly in temporary browser memory.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="mt-6 w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg bg-slate-900 hover:bg-indigo-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#FFFFFF"
                        d="M21.8 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.48Z"
                      />
                      <path
                        fill="#E2E8F0"
                        d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
                      />
                      <path
                        fill="#CBD5E1"
                        d="M6.3 13.74a6 6 0 0 1 0-3.48V7.62H2.89a10 10 0 0 0 0 8.76l3.41-2.64Z"
                      />
                      <path
                        fill="#F8FAFC"
                        d="M12 6.06c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 2.99 14.74 2 12 2a10 10 0 0 0-9.11 5.62l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <p className="mt-4 text-xs text-slate-500 text-center">
                Powered by Firebase Authentication · No datasets are saved to a database
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
