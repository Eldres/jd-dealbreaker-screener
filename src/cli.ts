import { screenPosting } from './lib/agent';

const url = process.argv[2];

if (!url) {
  console.error('Usage: npx tsx src/cli.ts <job-posting-url>');
  process.exit(1);
}

const report = await screenPosting(url);
console.log(JSON.stringify(report, null, 2));

if (report.status === 'fetch-failed' || report.status === 'extraction-failed') {
  process.exitCode = 1;
}
