#!/usr/bin/env node
// Blocks commits and CI runs that contain secrets or secret-bearing files.
// Usage: node scripts/check-secrets.mjs --staged   (pre-commit hook)
//        node scripts/check-secrets.mjs --all      (CI: every tracked file)
// A line that must contain a match on purpose can end with the marker: secret-scan:allow
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const mode = process.argv.includes('--all') ? 'all' : 'staged';

const FORBIDDEN_FILES = [
  { re: /(^|\/)\.env(\..+)?$/, allow: /(^|\/)\.env\.example$/, why: 'environment file' },
  { re: /\.(pem|key|p8|p12|pfx|jks|keystore|mobileprovision)$/i, why: 'key or certificate' },
  {
    re: /(^|\/)(credentials|client_secret|service[-_]?account)[^/]*\.json$/i,
    why: 'credentials file',
  },
  { re: /(^|\/)supabase\/functions\/\.env/, why: 'Edge Function secrets' },
];

const SECRET_PATTERNS = [
  {
    re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
    why: 'JWT (Supabase anon/service key or session)',
  },
  { re: /sb_(secret|publishable)_[A-Za-z0-9_-]{10,}/, why: 'Supabase API key' },
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, why: 'private key' },
  { re: /GOCSPX-[A-Za-z0-9_-]{10,}/, why: 'Google OAuth client secret' },
  { re: /\b1\/\/0[A-Za-z0-9_-]{20,}/, why: 'Google refresh token' },
  { re: /\bya29\.[A-Za-z0-9_-]{20,}/, why: 'Google access token' },
  { re: /\bAIza[0-9A-Za-z_-]{35}\b/, why: 'Google API key' },
  { re: /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/, why: 'Resend API key' },
  { re: /\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}/, why: 'AI provider API key' },
  { re: /\bAKIA[0-9A-Z]{16}\b/, why: 'AWS access key' },
  {
    re: /postgres(ql)?:\/\/[^:\s]+:[^@\s]+@(?!127\.0\.0\.1|localhost)/,
    why: 'database URL with password',
  },
];

const SKIP_CONTENT = [/^pnpm-lock\.yaml$/, /\.(png|jpe?g|gif|webp|ico|svg|ttf|otf|woff2?)$/i];

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

const files =
  mode === 'all'
    ? git(['ls-files', '--cached', '--others', '--exclude-standard']).split('\n').filter(Boolean)
    : git(['diff', '--cached', '--name-only', '--diff-filter=ACMR']).split('\n').filter(Boolean);

const findings = [];

for (const file of files) {
  for (const rule of FORBIDDEN_FILES) {
    if (rule.re.test(file) && !(rule.allow && rule.allow.test(file))) {
      findings.push(`${file}: ${rule.why} must never be committed`);
    }
  }
  if (SKIP_CONTENT.some((re) => re.test(file))) continue;

  let content;
  try {
    content = mode === 'all' ? readFileSync(file, 'utf8') : git(['show', `:${file}`]);
  } catch {
    continue; // deleted or unreadable
  }
  if (content.includes('\0')) continue; // binary

  content.split('\n').forEach((line, i) => {
    if (line.includes('secret-scan:allow')) return;
    for (const rule of SECRET_PATTERNS) {
      if (rule.re.test(line)) findings.push(`${file}:${i + 1}: possible ${rule.why}`);
    }
  });
}

if (findings.length > 0) {
  console.error('Secret scan failed. Remove these before committing:\n');
  for (const f of findings) console.error(`  - ${f}`);
  console.error(
    '\nPut secrets in .env files (ignored by git) or Supabase secrets, never in the repo.',
  );
  process.exit(1);
}
console.log(`Secret scan passed (${files.length} file(s) checked).`);
