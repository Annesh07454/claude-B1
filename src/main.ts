
import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { CodeReviewOrchestrator } from './orchestrator.js';
import { ReportGenerator } from './utils/index.js';

async function main(): Promise<void> {
  const [owner, repo, prStr] = process.argv.slice(2);

  if (!owner || !repo || !prStr) {
    console.error('Usage: npm run dev -- <owner> <repo> <pr-number>');
    process.exit(1);
  }

  const prNumber = Number(prStr);

  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    console.error('Error: pr-number must be a positive integer.');
    process.exit(1);
  }

  const hasAnthropicApiKey = Boolean(process.env.ANTHROPIC_API_KEY);
  const hasAwsCredentials =
    Boolean(process.env.AWS_ACCESS_KEY_ID) &&
    Boolean(process.env.AWS_SECRET_ACCESS_KEY);

  if (!hasAnthropicApiKey && !hasAwsCredentials) {
    console.error(
      'Error: Authentication is not configured. Set ANTHROPIC_API_KEY, or configure AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.'
    );
    process.exit(1);
  }

  if (hasAwsCredentials && !hasAnthropicApiKey) {
    if (!process.env.AWS_REGION) {
      console.error('Error: AWS_REGION is required when using AWS Bedrock.');
      process.exit(1);
    }
    console.log('Using AWS Bedrock authentication');
  } else {
    console.log('Using Anthropic API authentication');
  }

  const model = process.env.ANTHROPIC_MODEL;

  if (!model) {
    console.error('Error: ANTHROPIC_MODEL environment variable is required.');
    process.exit(1);
  }

  if (!process.env.GITHUB_TOKEN?.trim()) {
    console.error(
      'Error: GITHUB_TOKEN is required. Set it in your environment.'
    );
    process.exit(1);
  }

  console.log(`Reviewing ${owner}/${repo}#${prNumber}...`);

  try {
    const orchestrator = new CodeReviewOrchestrator({ model });
    const report = await orchestrator.reviewPullRequest(
      owner,
      repo,
      prNumber
    );

    await mkdir('reports', { recursive: true });

    const reportGenerator = new ReportGenerator();

    const safeOwner = owner.replace(/[^a-zA-Z0-9_-]/g, '-');
    const safeRepo = repo.replace(/[^a-zA-Z0-9_-]/g, '-');
    const filePrefix = `${safeOwner}-${safeRepo}-pr-${prNumber}`;

    const markdownPath = `reports/${filePrefix}.md`;
    const htmlPath = `reports/${filePrefix}.html`;
    const jsonPath = `reports/${filePrefix}.json`;

    await writeFile(
      markdownPath,
      reportGenerator.generateMarkdownReport(report),
      'utf8'
    );

    await writeFile(
      htmlPath,
      reportGenerator.generateHTMLReport(report),
      'utf8'
    );

    await writeFile(
      jsonPath,
      reportGenerator.generateJSONReport(report),
      'utf8'
    );

    console.log('Code review completed.');
    console.log('Reports generated:');
    console.log(`- ${markdownPath}`);
    console.log(`- ${htmlPath}`);
    console.log(`- ${jsonPath}`);
  } catch (error) {
    console.error(
      'Error:',
      error instanceof Error ? error.message : String(error)
    );
    process.exitCode = 1;
  }
}

main();

