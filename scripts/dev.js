const { spawn } = require('child_process');
const path = require('path');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const procs = [
  spawn(npmCmd, ['--prefix', path.join(__dirname, '..', 'server'), 'run', 'dev'], {
    stdio: 'inherit',
    shell: isWindows,
  }),
  spawn(npmCmd, ['--prefix', path.join(__dirname, '..', 'client'), 'run', 'dev'], {
    stdio: 'inherit',
    shell: isWindows,
  }),
];

function shutdown() {
  for (const p of procs) {
    if (!p.killed) {
      p.kill('SIGTERM');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
