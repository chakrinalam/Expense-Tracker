import { execFileSync } from 'node:child_process';

function killProcTree(proc) {
  if (!proc || !proc.pid) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(-proc.pid, 'SIGKILL');
    }
  } catch {
    try {
      proc.kill('SIGKILL');
    } catch {
      // already exited
    }
  }
}

export default async function globalTeardown() {
  const procs = globalThis.__E2E_PROCS__ || [];
  for (const proc of procs) {
    killProcTree(proc);
  }
}
