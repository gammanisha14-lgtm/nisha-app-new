import { ArrowLeft, Download, Info, RotateCcw } from 'lucide-react';
import type { DatasetProfile, GeminiAnalysisResult } from '../types/analytics';
import { downloadAnalysisReport } from '../lib/report';

interface AnalysisResultsScreenProps {
  profile: DatasetProfile;
  analysis: GeminiAnalysisResult;
  businessQuestion: string;
  onBackToPreview: () => void;
  onAnalyzeAnother: () => void;
}

export function AnalysisResultsScreen({
  profile,
  analysis,
  businessQuestion,
  onBackToPreview,
  onAnalyzeAnother,
}: AnalysisResultsScreenProps) {
  const handleDownload = () => {
    downloadAnalysisReport(profile, analysis, businessQuestion);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToPreview}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dataset Profile</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Analytics Advisory Report
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {profile.fileName} · {profile.rowCount.toLocaleString()} rows · {profile.columnCount} columns · Model: {analysis.modelUsed}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onAnalyzeAnother}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Analyze Another Dataset</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600" />
        <div>
          <span className="font-semibold">Methodological Notice: </span>
          <span>{analysis.methodologicalNotice}</span>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Executive Summary</h2>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
            {analysis.executiveSummary}
          </p>
        </div>

        {businessQuestion.trim() && (
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-medium text-slate-500">Submitted Business Question</h3>
            <p className="mt-1 text-sm text-slate-800">{businessQuestion}</p>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Potential Business Questions
            </h3>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-700 list-disc pl-5">
              {analysis.potentialBusinessQuestions.map((q, idx) => (
                <li key={idx}>{q}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Key Recommended Features
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 text-sm">
              {analysis.recommendedKeyFeatures.map((item, idx) => (
                <li key={idx} className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <span className="font-mono text-xs font-medium text-slate-900">
                    {item.feature}
                  </span>
                  <span className="text-xs text-slate-600">{item.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Recommended Analytical Objectives &amp; Ranked Algorithms
        </h2>

        {analysis.analyticalObjectives.map((obj, idx) => (
          <article
            key={`${obj.objective}-${idx}`}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="space-y-1">
              <div className="text-xs font-medium text-indigo-700">
                Objective {idx + 1} · {obj.category}
              </div>
              <h3 className="text-xl font-semibold text-slate-900">{obj.objective}</h3>
              <p className="text-sm text-slate-600">
                <span className="font-medium text-slate-800">Candidate Target Variable:</span>{' '}
                {obj.candidateTargetVariable ? (
                  <span className="font-mono text-slate-900">{obj.candidateTargetVariable}</span>
                ) : (
                  <span>None evident (unsupervised / exploratory)</span>
                )}
              </p>
              <p className="text-sm text-slate-600">
                <span className="font-medium text-slate-800">Input Features:</span>{' '}
                {obj.candidateInputFeatures.join(', ') || 'All relevant dataset features'}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Recommended Starting Algorithm</p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {obj.bestInitialAlgorithm.name}
              </p>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                {obj.bestInitialAlgorithm.whySuitable}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-medium text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Rank</th>
                    <th className="px-4 py-3 whitespace-nowrap">Algorithm</th>
                    <th className="px-4 py-3">Why Suitable</th>
                    <th className="px-4 py-3">Advantages</th>
                    <th className="px-4 py-3">Limitations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {obj.rankedAlgorithms.map((algo) => (
                    <tr key={`${algo.name}-${algo.rank}`} className="align-top">
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                        {algo.rank}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{algo.name}</div>
                        <div className="text-xs text-slate-500">{algo.family}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 min-w-[200px]">
                        {algo.suitabilityReason}
                      </td>
                      <td className="px-4 py-3 text-slate-600 min-w-[180px]">
                        <ul className="list-disc pl-4 space-y-1 text-xs">
                          {algo.advantages.map((adv, i) => (
                            <li key={i}>{adv}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-4 py-3 text-slate-600 min-w-[180px]">
                        <ul className="list-disc pl-4 space-y-1 text-xs">
                          {algo.limitations.map((lim, i) => (
                            <li key={i}>{lim}</li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-2 border-t border-slate-100">
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Preprocessing Requirements</h4>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {obj.preprocessingRequirements.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Evaluation Metrics</h4>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {obj.evaluationMetrics.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Statistical Techniques</h4>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {obj.statisticalTechniques.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Business Applications</h4>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {obj.businessApplications.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 text-sm text-slate-700">
              <span className="font-medium text-slate-900">Expected Insights &amp; Limitations: </span>
              {obj.expectedInsightsAndLimitations}
            </div>
          </article>
        ))}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900">Prioritized Next Steps</h2>
        <ol className="mt-3 space-y-2 text-sm text-slate-700 list-decimal pl-5">
          {analysis.prioritizedNextSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
