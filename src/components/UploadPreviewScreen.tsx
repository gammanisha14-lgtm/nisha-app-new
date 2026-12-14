import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import {
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  ArrowRight,
  Loader2,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import type { DatasetProfile } from '../types/analytics';

interface UploadPreviewScreenProps {
  profile: DatasetProfile | null;
  businessQuestion: string;
  parsing: boolean;
  analyzing: boolean;
  error: string | null;
  onFileSelected: (file: File) => void;
  onClearDataset: () => void;
  onBusinessQuestionChange: (value: string) => void;
  onRunAnalysis: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadPreviewScreen({
  profile,
  businessQuestion,
  parsing,
  analyzing,
  error,
  onFileSelected,
  onClearDataset,
  onBusinessQuestionChange,
  onRunAnalysis,
}: UploadPreviewScreenProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Dataset Upload &amp; Automatic Profiling
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload a CSV or Excel file to compute exact statistics, detect quality issues, and prepare for AI analysis.
          </p>
        </div>
        {profile && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={parsing || analyzing}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Different Dataset</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleChange}
        className="hidden"
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!profile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`bg-white border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/40'
              : 'border-slate-300 hover:border-indigo-400'
          }`}
        >
          <div className="mx-auto w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            {parsing ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-6 h-6" />
            )}
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            {parsing ? 'Reading and profiling your dataset...' : 'Drop your CSV or Excel file here'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Supports <span className="font-mono text-slate-800">.csv</span>,{' '}
            <span className="font-mono text-slate-800">.xlsx</span>, and{' '}
            <span className="font-mono text-slate-800">.xls</span> files · Processed strictly in browser memory
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={parsing}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            <span>Select Dataset File</span>
          </button>
        </div>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 truncate">
                  {profile.fileName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {profile.fileFormat}
                  {profile.sheetName ? ` · Sheet: ${profile.sheetName}` : ''}
                  {' · '}
                  {formatBytes(profile.fileSizeBytes)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearDataset}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 cursor-pointer self-start md:self-auto whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Remove</span>
            </button>
          </div>

          <section aria-label="Dataset summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Rows</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
                {profile.rowCount.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Columns</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
                {profile.columnCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Missing Values</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
                {profile.totalMissingPercentage}%
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {profile.totalMissingCells.toLocaleString()} cells
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
                {profile.duplicateRowCount.toLocaleString()}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {profile.duplicateRowPercentage}% of dataset
              </p>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Run Gemini AI Advisory Analysis
                </h2>
                <p className="text-sm text-slate-600">
                  Only the aggregated dataset profile is sent to Gemini — not your full raw dataset.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="business-question"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Optional Business Question
              </label>
              <textarea
                id="business-question"
                rows={2}
                value={businessQuestion}
                onChange={(e) => onBusinessQuestionChange(e.target.value)}
                placeholder="e.g., How can we predict customer churn, identify high-value segments, or forecast next quarter sales?"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500">
                {profile.dataQualityIssues.length} quality{' '}
                {profile.dataQualityIssues.length === 1 ? 'finding' : 'findings'} detected automatically
              </p>
              <button
                type="button"
                onClick={onRunAnalysis}
                disabled={analyzing}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing with Gemini AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Analyze with Gemini AI</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Column Profiles</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inferred types, missingness, uniqueness, and summary statistics calculated programmatically.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-medium text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Column</th>
                    <th className="px-4 py-3 whitespace-nowrap">Type</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Missing</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Unique</th>
                    <th className="px-4 py-3 whitespace-nowrap">Summary Statistics / Top Values</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profile.columns.map((col) => (
                    <tr key={col.name} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {col.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600 capitalize whitespace-nowrap">
                        {col.inferredType}
                        {col.mixedTypeWarning ? ' (mixed)' : ''}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className={col.missingCount > 0 ? 'text-amber-700 font-medium' : 'text-slate-600'}>
                          {col.missingCount} ({col.missingPercentage}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {col.uniqueCount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {col.numericStats ? (
                          <span className="font-mono text-xs tabular-nums">
                            Min {col.numericStats.min} · Med {col.numericStats.median} · Mean{' '}
                            {col.numericStats.mean} · Max {col.numericStats.max}
                          </span>
                        ) : col.topCategories && col.topCategories.length > 0 ? (
                          <span className="text-xs">
                            {col.topCategories
                              .slice(0, 3)
                              .map((cat) => `${cat.value} (${cat.percentage}%)`)
                              .join(' · ')}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">
                            {col.sampleValues.slice(0, 3).join(' · ') || 'Empty'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Detected Data-Quality Issues
              </h2>
              {profile.dataQualityIssues.length === 0 ? (
                <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>No major data-quality issues were flagged automatically.</span>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {profile.dataQualityIssues.map((issue, i) => (
                    <li key={`${issue.title}-${i}`} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900">{issue.title}</span>
                        <span
                          className={`text-xs font-medium capitalize shrink-0 ${
                            issue.severity === 'high'
                              ? 'text-red-700'
                              : issue.severity === 'medium'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {issue.severity}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{issue.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Recommended Preprocessing Steps
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700 list-disc pl-5">
                {profile.recommendedPreprocessing.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Data Preview (First {profile.previewRows.length} Rows)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Direct sample from the uploaded file contents.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 text-right text-slate-400 font-mono">#</th>
                    {profile.columnNames.map((col) => (
                      <th key={col} className="px-3 py-2.5 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profile.previewRows.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-400">
                        {rowIdx + 1}
                      </td>
                      {profile.columnNames.map((col) => {
                        const val = row[col];
                        return (
                          <td
                            key={col}
                            className="px-3 py-2 whitespace-nowrap text-slate-700 max-w-[220px] truncate"
                            title={val === null ? 'Missing' : String(val)}
                          >
                            {val === null ? (
                              <span className="text-slate-400 italic">missing</span>
                            ) : (
                              String(val)
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
