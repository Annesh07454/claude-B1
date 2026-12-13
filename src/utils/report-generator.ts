
import type { ReviewReport } from '../types/report-types';

/**
 * Report Generator
 * Converts ReviewReport to Markdown, HTML and JSON formats.
 */
export class ReportGenerator {
  /**
   * Escape dynamic values before inserting them into HTML.
   */
  private escapeHtml(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, character => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };

      return entities[character] ?? character;
    });
  }

  /**
   * Generate a Markdown report.
   */
  generateMarkdownReport(report: ReviewReport): string {
    const { summary, recommendations, fileReviews } = report;

    const formattedRecs = recommendations.slice(0, 5).map((rec, idx) => {
      const emoji = {
        critical: '🚨',
        high: '⚠️',
        medium: '📝',
        low: '💡'
      }[rec.priority];

      return `${idx + 1}. ${emoji} **${rec.category}**: ${rec.description}
   - Files: ${rec.files.join(', ')}`;
    }).join('\n\n');

    const formattedFiles = fileReviews.map(review => {
      const { file, codeQuality, testCoverage, refactorings } = review;

      const issueList = codeQuality.issues.slice(0, 3)
        .map(i => `  - Line ${i.line}: \`${i.severity}\` ${i.description}`)
        .join('\n');

      const testList = testCoverage.untestedPaths.slice(0, 2)
        .map(p => `  - \`${p.location}\` (${p.priority} priority): ${p.reasoning}`)
        .join('\n');

      const refactorList = refactorings.suggestions.slice(0, 2)
        .map(s => `  - **${s.type}**: ${s.description}`)
        .join('\n');

      return `### 📄 \`${file}\`

**Quality Score:** ${codeQuality.overallScore}/100 | **Coverage:** ~${testCoverage.coverageEstimate}%

#### Issues (${codeQuality.issues.length})
${issueList || '  None found'}
${codeQuality.issues.length > 3 ? `\n  *...and ${codeQuality.issues.length - 3} more*` : ''}

#### Test Gaps (${testCoverage.untestedPaths.length})
${testList || '  None found'}
${testCoverage.untestedPaths.length > 2 ? `\n  *...and ${testCoverage.untestedPaths.length - 2} more*` : ''}

#### Refactoring Opportunities (${refactorings.suggestions.length})
${refactorList || '  None found'}
${refactorings.suggestions.length > 2 ? `\n  *...and ${refactorings.suggestions.length - 2} more*` : ''}`;
    }).join('\n\n---\n\n');

    return `# 🔍 Code Review Report

## Summary

| Metric | Value |
|--------|-------|
| **Overall Score** | ${summary.overallScore}/100 |
| **Files Reviewed** | ${summary.totalFiles} |
| **Critical Issues** | ${summary.criticalIssues} |
| **High Priority Tests** | ${summary.highPriorityTests} |
| **Refactoring Opportunities** | ${summary.refactoringOpportunities} |

## 🎯 Top Recommendations

${formattedRecs || 'No recommendations at this time.'}

## 📁 File Details

${formattedFiles}

---

*Generated at ${report.metadata.analyzedAt} • Duration: ${report.metadata.duration}ms*
`;
  }

  /**
   * Generate a detailed HTML report.
   */
  generateHTMLReport(report: ReviewReport): string {
    const { summary, recommendations, fileReviews, metadata, pullRequest } = report;

    const e = (value: unknown) => this.escapeHtml(value);

    const recList = recommendations.map(rec => `
      <li class="rec-${e(rec.priority)}">
        <span class="priority">[${e(rec.priority.toUpperCase())}]</span>
        <strong>${e(rec.category)}</strong>
        <p>${e(rec.description)}</p>
        <small>Files: ${e(rec.files.join(', '))}</small>
      </li>
    `).join('');

    const fileSections = fileReviews.map(review => {
      const issues = review.codeQuality.issues.map(issue => `
        <li class="issue">
          <strong>Line ${e(issue.line)} — ${e(issue.severity)}</strong>
          <p>${e(issue.description)}</p>
          <p><strong>Suggestion:</strong> ${e(issue.suggestion)}</p>
        </li>
      `).join('');

      const testFiles = review.testCoverage.testFiles.map(file => `
        <li>${e(file)}</li>
      `).join('');

      const testGaps = review.testCoverage.untestedPaths.map(path => `
        <li>
          <strong>${e(path.location)}</strong>
          <span class="priority">${e(path.priority)}</span>
          <p>${e(path.reasoning)}</p>
          <p><strong>Suggested Test:</strong> ${e(path.suggestedTest)}</p>
        </li>
      `).join('');

      const refactorings = review.refactorings.suggestions.map(item => `
        <li class="refactoring">
          <strong>${e(item.type)} — ${e(item.impact)} impact</strong>
          <p>${e(item.description)}</p>
          <p><strong>Location:</strong> ${e(item.location)}</p>
          <p><strong>Before:</strong></p>
          <pre>${e(item.before)}</pre>
          <p><strong>After:</strong></p>
          <pre>${e(item.after)}</pre>
          <p><strong>Benefits:</strong> ${e(item.benefits)}</p>
        </li>
      `).join('');

      return `
        <section class="file-section">
          <h2>📄 ${e(review.file)}</h2>

          <div class="file-metrics">
            <p><strong>Quality Score:</strong>
              ${e(review.codeQuality.overallScore)}/100</p>
            <p><strong>Coverage Estimate:</strong>
              ${e(review.testCoverage.coverageEstimate)}%</p>
          </div>

          <h3>Code Quality Issues (${review.codeQuality.issues.length})</h3>
          <p>${e(review.codeQuality.summary)}</p>
          <ul>${issues || '<li>No issues found.</li>'}</ul>

          <h3>Test Coverage</h3>
          <p><strong>Tests available:</strong>
            ${review.testCoverage.hasTests ? 'Yes' : 'No'}</p>
          <p>${e(review.testCoverage.summary)}</p>

          <h4>Test Files</h4>
          <ul>${testFiles || '<li>No test files identified.</li>'}</ul>

          <h4>Untested Paths (${review.testCoverage.untestedPaths.length})</h4>
          <ul>${testGaps || '<li>No untested paths identified.</li>'}</ul>

          <h3>Refactoring Suggestions (${review.refactorings.suggestions.length})</h3>
          <p>${e(review.refactorings.summary)}</p>
          <ul>${refactorings || '<li>No refactoring suggestions.</li>'}</ul>
        </section>
      `;
    }).join('');

    const agentVersions = Object.entries(metadata.agentVersions)
      .map(([name, version]) =>
        `<li>${e(name)}: ${e(version)}</li>`
      ).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Review Report</title>

  <style>
    * { box-sizing: border-box; }

    body {
      font-family: Arial, sans-serif;
      max-width: 1100px;
      margin: 0 auto;
      padding: 24px;
      background: #f4f6f9;
      color: #212529;
      line-height: 1.6;
    }

    h1, h2, h3, h4 { color: #2c3e50; }

    h1 {
      border-bottom: 3px solid #3498db;
      padding-bottom: 12px;
    }

    .summary, .file-section, .recommendations, .metadata {
      background: white;
      padding: 22px;
      border-radius: 8px;
      margin: 24px 0;
      box-shadow: 0 2px 5px rgba(0,0,0,0.08);
    }

    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 16px;
    }

    .metric { text-align: center; }

    .metric-value {
      font-size: 2em;
      font-weight: bold;
      color: #2980b9;
    }

    .metric-label { color: #6c757d; }

    ul { padding-left: 24px; }

    li { margin: 10px 0; }

    .recommendations li, .issue, .refactoring {
      padding: 14px;
      background: #f8f9fa;
      border-radius: 5px;
      margin-bottom: 12px;
    }

    .rec-critical { border-left: 5px solid #e74c3c; }
    .rec-high { border-left: 5px solid #f39c12; }
    .rec-medium { border-left: 5px solid #3498db; }
    .rec-low { border-left: 5px solid #27ae60; }

    .priority { font-weight: bold; }

    .file-metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 24px;
    }

    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      background: #edf0f3;
      padding: 12px;
      border-radius: 5px;
    }

    footer {
      text-align: center;
      color: #6c757d;
      margin: 32px 0;
    }

    @media (max-width: 600px) {
      body { padding: 12px; }
      .file-metrics { display: block; }
    }
  </style>
</head>

<body>
  <h1>🔍 Code Review Report</h1>

  <section class="summary">
    <div class="metric">
      <div class="metric-value">${e(summary.overallScore)}</div>
      <div class="metric-label">Overall Score</div>
    </div>
    <div class="metric">
      <div class="metric-value">${e(summary.totalFiles)}</div>
      <div class="metric-label">Files Reviewed</div>
    </div>
    <div class="metric">
      <div class="metric-value">${e(summary.criticalIssues)}</div>
      <div class="metric-label">Critical Issues</div>
    </div>
    <div class="metric">
      <div class="metric-value">${e(summary.highPriorityTests)}</div>
      <div class="metric-label">High Priority Tests</div>
    </div>
    <div class="metric">
      <div class="metric-value">${e(summary.refactoringOpportunities)}</div>
      <div class="metric-label">Refactoring Opportunities</div>
    </div>
  </section>

  <section class="recommendations">
    <h2>🎯 Recommendations</h2>
    <ul>
      ${recList || '<li>No recommendations at this time.</li>'}
    </ul>
  </section>

  <section>
    <h2>📁 Detailed File Reviews</h2>
    ${fileSections || '<p>No file reviews available.</p>'}
  </section>

  <section class="metadata">
    <h2>Pull Request Information</h2>
    <p><strong>Owner:</strong> ${e(pullRequest.owner)}</p>
    <p><strong>Repository:</strong> ${e(pullRequest.repo)}</p>
    <p><strong>PR Number:</strong> ${e(pullRequest.number)}</p>

    <h3>Review Metadata</h3>
    <p><strong>Analyzed At:</strong> ${e(metadata.analyzedAt)}</p>
    <p><strong>Duration:</strong> ${e(metadata.duration)} ms</p>

    <h3>Agent Versions</h3>
    <ul>${agentVersions || '<li>No agent version information.</li>'}</ul>
  </section>

  <footer>
    Generated by Multi-Agent Code Review System
  </footer>
</body>
</html>`;
  }

  /**
   * Generate a formatted JSON report.
   */
  generateJSONReport(report: ReviewReport): string {
    return JSON.stringify(report, null, 2);
  }
}

