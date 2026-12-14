import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const backendDir = path.resolve(frontendDir, '../backend');

async function waitForUrl(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

export default async function globalSetup() {
  const apiProc = spawn('node', ['src/utils/e2eServer.js'], {
    cwd: backendDir,
    stdio: 'ignore',
    env: { ...process.env },
  });

  const viteProc = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', '5175'], {
    cwd: frontendDir,
    stdio: 'ignore',
    env: {
      ...process.env,
      VITE_API_URL: 'http://localhost:5001/api',
    },
  });

  globalThis.__E2E_PROCS__ = [apiProc, viteProc];

  await Promise.all([
    waitForUrl('http://localhost:5001/health'),
    waitForUrl('http://localhost:5175'),
  ]);
}
