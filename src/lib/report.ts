import type { DatasetProfile, GeminiAnalysisResult } from '../types/analytics';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadAnalysisReport(
  profile: DatasetProfile,
  analysis: GeminiAnalysisResult,
  businessQuestion: string
): void {
  const safeFileBase = profile.fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);

  const columnRowsHtml = profile.columns
    .map((c) => {
      const summary = c.numericStats
        ? `Min ${c.numericStats.min}, Med ${c.numericStats.median}, Mean ${c.numericStats.mean}, Max ${c.numericStats.max}`
        : c.topCategories && c.topCategories.length > 0
          ? c.topCategories
              .slice(0, 3)
              .map((cat) => `${escapeHtml(cat.value)} (${cat.percentage}%)`)
              .join(', ')
          : c.sampleValues.slice(0, 3).map(escapeHtml).join(', ') || '—';

      return `
        <tr>
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td>${escapeHtml(c.inferredType)}</td>
          <td class="num">${c.missingCount} (${c.missingPercentage}%)</td>
          <td class="num">${c.uniqueCount}</td>
          <td>${summary}</td>
        </tr>`;
    })
    .join('');

  const qualityHtml =
    profile.dataQualityIssues.length > 0
      ? `<ul>${profile.dataQualityIssues
          .map(
            (i) =>
              `<li><strong>[${i.severity.toUpperCase()}] ${escapeHtml(i.title)}:</strong> ${escapeHtml(i.detail)}</li>`
          )
          .join('')}</ul>`
      : `<p>No significant data-quality warnings were automatically detected.</p>`;

  const objectivesHtml = analysis.analyticalObjectives
    .map((obj, idx) => {
      const algoRows = obj.rankedAlgorithms
        .map(
          (a) => `
          <tr>
            <td class="num">${a.rank}</td>
            <td><strong>${escapeHtml(a.name)}</strong><br/><span class="muted">${escapeHtml(a.family)}</span></td>
            <td>${escapeHtml(a.suitabilityReason)}</td>
            <td>${a.advantages.map(escapeHtml).join('; ')}</td>
            <td>${a.limitations.map(escapeHtml).join('; ')}</td>
          </tr>`
        )
        .join('');

      return `
      <section class="objective">
        <h3>${idx + 1}. ${escapeHtml(obj.objective)} <span class="muted">(${escapeHtml(obj.category)})</span></h3>
        <p><strong>Candidate Target Variable:</strong> ${escapeHtml(obj.candidateTargetVariable || 'None evident (unsupervised / exploratory)')}</p>
        <p><strong>Input Features:</strong> ${escapeHtml(obj.candidateInputFeatures.join(', ') || 'All relevant features')}</p>
        <p><strong>Best Initial Algorithm:</strong> ${escapeHtml(obj.bestInitialAlgorithm.name)} — ${escapeHtml(obj.bestInitialAlgorithm.whySuitable)}</p>
        <table>
          <thead>
            <tr>
              <th class="num">Rank</th>
              <th>Algorithm</th>
              <th>Why Suitable</th>
              <th>Advantages</th>
              <th>Limitations</th>
            </tr>
          </thead>
          <tbody>${algoRows}</tbody>
        </table>
        <div class="grid2">
          <div>
            <h4>Preprocessing Requirements</h4>
            <ul>${obj.preprocessingRequirements.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
          </div>
          <div>
            <h4>Evaluation Metrics</h4>
            <ul>${obj.evaluationMetrics.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
          </div>
          <div>
            <h4>Statistical Techniques</h4>
            <ul>${obj.statisticalTechniques.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
          </div>
          <div>
            <h4>Business Applications</h4>
            <ul>${obj.businessApplications.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
          </div>
        </div>
        <p><strong>Expected Insights &amp; Limitations:</strong> ${escapeHtml(obj.expectedInsightsAndLimitations)}</p>
      </section>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Analytics Advisory Report — ${escapeHtml(profile.fileName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; line-height: 1.55; max-width: 1000px; margin: 0 auto; padding: 36px 24px; background: #fff; }
    h1 { font-size: 24px; margin: 0 0 6px; color: #0f172a; }
    h2 { font-size: 18px; margin: 28px 0 10px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; color: #1e1b4b; }
    h3 { font-size: 16px; margin: 18px 0 8px; color: #0f172a; }
    h4 { font-size: 13px; margin: 10px 0 6px; color: #334155; text-transform: uppercase; letter-spacing: 0.03em; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 20px; }
    .notice { background: #f5f3ff; border: 1px solid #ddd6fe; padding: 12px 14px; border-radius: 6px; font-size: 13px; color: #3730a3; margin: 16px 0; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0 24px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #f8fafc; }
    .kpi-label { font-size: 12px; color: #64748b; }
    .kpi-value { font-size: 20px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 16px; font-size: 13px; }
    th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; color: #334155; font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .muted { color: #64748b; font-weight: 400; font-size: 12px; }
    .objective { border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; page-break-inside: avoid; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 20px; margin: 8px 0 12px; }
    ul { margin: 4px 0 10px; padding-left: 18px; font-size: 13px; }
    p { font-size: 14px; margin: 6px 0 10px; }
    @media print { body { padding: 12px; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 16px; text-align: right;">
    <button onclick="window.print()" style="background:#4f46e5;color:#fff;border:none;padding:8px 14px;border-radius:6px;cursor:pointer;font-size:13px;">Print / Save as PDF</button>
  </div>
  <h1>AI-Powered Data Analytics Advisor Lite</h1>
  <div class="meta">Dataset: ${escapeHtml(profile.fileName)} · Format: ${escapeHtml(profile.fileFormat)} · Generated: ${escapeHtml(new Date(analysis.generatedAt).toLocaleString())} · Model: ${escapeHtml(analysis.modelUsed)}</div>
  ${businessQuestion.trim() ? `<p><strong>Business Question:</strong> ${escapeHtml(businessQuestion.trim())}</p>` : ''}

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Total Rows</div><div class="kpi-value">${profile.rowCount.toLocaleString()}</div></div>
    <div class="kpi"><div class="kpi-label">Total Columns</div><div class="kpi-value">${profile.columnCount}</div></div>
    <div class="kpi"><div class="kpi-label">Missing Cells</div><div class="kpi-value">${profile.totalMissingPercentage}%</div></div>
    <div class="kpi"><div class="kpi-label">Duplicate Rows</div><div class="kpi-value">${profile.duplicateRowCount.toLocaleString()}</div></div>
  </div>

  <div class="notice"><strong>Methodological Notice:</strong> ${escapeHtml(analysis.methodologicalNotice)}</div>

  <h2>Executive Summary</h2>
  <p>${escapeHtml(analysis.executiveSummary)}</p>

  <h2>Column Profile Summary</h2>
  <table>
    <thead>
      <tr>
        <th>Column</th>
        <th>Inferred Type</th>
        <th class="num">Missing</th>
        <th class="num">Unique</th>
        <th>Statistics / Top Values</th>
      </tr>
    </thead>
    <tbody>${columnRowsHtml}</tbody>
  </table>

  <h2>Data Quality Findings</h2>
  ${qualityHtml}

  <h2>Recommended Preprocessing Steps</h2>
  <ul>${profile.recommendedPreprocessing.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ul>

  <h2>Potential Business Questions</h2>
  <ul>${analysis.potentialBusinessQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ul>

  <h2>Analytical Objectives &amp; Algorithm Rankings</h2>
  ${objectivesHtml}

  <h2>Prioritized Next Steps</h2>
  <ol>${analysis.prioritizedNextSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFileBase}_analytics_advisor_report.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
