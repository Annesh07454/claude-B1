
import { describe, it, expect } from 'vitest';
import { ReportGenerator } from '../src/utils/report-generator';
import type { ReviewReport } from '../src/types/report-types';

const sampleReport: ReviewReport = {
  pullRequest: {
    owner: 'octocat',
    repo: 'Hello-World',
    number: 1
  },
  fileReviews: [
    {
      file: 'src/app.ts',
      codeQuality: {
        file: 'src/app.ts',
        issues: [
          {
            line: 10,
            severity: 'high',
            category: 'security',
            description: 'Unsafe input handling',
            suggestion: 'Validate user input'
          }
        ],
        overallScore: 85,
        summary: 'One security issue found'
      },
      testCoverage: {
        file: 'src/app.ts',
        hasTests: true,
        testFiles: ['tests/app.test.ts'],
        untestedPaths: [
          {
            type: 'function',
            location: 'processInput()',
            priority: 'high',
            reasoning: 'Function lacks edge-case tests',
            suggestedTest: 'Test empty input'
          }
        ],
        coverageEstimate: 75,
        summary: 'Some test gaps remain'
      },
      refactorings: {
        file: 'src/app.ts',
        suggestions: [
          {
            type: 'extract-function',
            location: 'Line 10',
            impact: 'medium',
            description: 'Extract validation logic',
            before: 'if (input) { /* validation */ }',
            after: 'validateInput(input)',
            benefits: 'Improves readability'
          }
        ],
        summary: 'One improvement suggested'
      }
    }
  ],
  summary: {
    totalFiles: 1,
    overallScore: 85,
    criticalIssues: 0,
    highPriorityTests: 1,
    refactoringOpportunities: 1
  },
  recommendations: [
    {
      priority: 'high',
      category: 'Security',
      description: 'Validate user input',
      files: ['src/app.ts']
    }
  ],
  metadata: {
    analyzedAt: '2026-12-13T08:28:23Z',
    duration: 54976,
    agentVersions: {
      codeQualityAnalyzer: '1.0.0',
      testCoverageAnalyzer: '1.0.0',
      refactoringSuggester: '1.0.0'
    }
  }
};

describe('ReportGenerator', () => {
  const generator = new ReportGenerator();

  it('should generate valid JSON report', () => {
    const result = generator.generateJSONReport(sampleReport);
    const parsed = JSON.parse(result);

    expect(parsed.pullRequest.owner).toBe('octocat');
    expect(parsed.summary.overallScore).toBe(85);
    expect(parsed.fileReviews).toHaveLength(1);
  });

  it('should generate Markdown report with summary and recommendations', () => {
    const result = generator.generateMarkdownReport(sampleReport);

    expect(result).toContain('Code Review Report');
    expect(result).toContain('Overall Score');
    expect(result).toContain('Validate user input');
    expect(result).toContain('src/app.ts');
    expect(result).toContain('85/100');
  });

  it('should generate detailed HTML report', () => {
    const result = generator.generateHTMLReport(sampleReport);

    expect(result).toContain('<!DOCTYPE html>');
    expect(result).toContain('Detailed File Reviews');
    expect(result).toContain('Pull Request Information');
    expect(result).toContain('octocat');
    expect(result).toContain('Hello-World');
    expect(result).toContain('codeQualityAnalyzer');
  });

  it('should escape HTML in dynamic report content', () => {
    const unsafeReport: ReviewReport = {
      ...sampleReport,
      recommendations: [
        {
          priority: 'high',
          category: '<script>alert("x")</script>',
          description: '<img src=x onerror=alert(1)>',
          files: ['src/app.ts']
        }
      ]
    };

    const result = generator.generateHTMLReport(unsafeReport);

    expect(result).not.toContain('<script>alert');
    expect(result).not.toContain('<img src=x');
    expect(result).toContain('&lt;script&gt;');
    expect(result).toContain('&lt;img');
  });

  it('should handle empty recommendations and file reviews', () => {
    const emptyReport: ReviewReport = {
      ...sampleReport,
      recommendations: [],
      fileReviews: []
    };

    const markdown = generator.generateMarkdownReport(emptyReport);
    const html = generator.generateHTMLReport(emptyReport);

    expect(markdown).toContain('No recommendations at this time.');
    expect(html).toContain('No recommendations at this time.');
    expect(html).toContain('No file reviews available.');
  });
});

