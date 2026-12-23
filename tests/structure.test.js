import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const requiredFiles = [
  '.github/workflows/ci.yml',
  '.github/pull_request_template.md',
  'app/Dockerfile',
  'app/backend/Dockerfile',
  'app/frontend/Dockerfile',
  'docs/PRD.md',
  'docs/PROBLEM_STATEMENT.md',
  'docs/decisions.md',
  'docs/runbook.md',
  'docs/user-testing.md',
  'nginx/nginx.conf',
  'scripts/healthcheck.sh',
  'scripts/rollback.sh',
  '.env.example',
  '.gitignore',
  '.hadolint.yaml',
  'docker-compose.yml',
  'README.md',
];

test('All required PRD and DevOps repository files exist', () => {
  for (const relPath of requiredFiles) {
    const fullPath = path.join(rootDir, relPath);
    assert.ok(fs.existsSync(fullPath), `Missing required file: ${relPath}`);
  }
});

test('docker-compose.yml defines all 4 required services and persistent volume', () => {
  const compose = fs.readFileSync(path.join(rootDir, 'docker-compose.yml'), 'utf8');
  for (const svc of ['postgres:', 'backend:', 'frontend:', 'nginx:', 'postgres_data:']) {
    assert.ok(compose.includes(svc), `docker-compose.yml missing ${svc}`);
  }
});

test('nginx.conf routes /api/ to backend and / to frontend', () => {
  const nginx = fs.readFileSync(path.join(rootDir, 'nginx/nginx.conf'), 'utf8');
  assert.ok(nginx.includes('location /api/'), 'nginx.conf missing /api/ route');
  assert.ok(nginx.includes('backend_upstream'), 'nginx.conf missing backend upstream');
  assert.ok(nginx.includes('frontend_upstream'), 'nginx.conf missing frontend upstream');
});
