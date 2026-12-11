import { spawn } from 'node:child_process';

const processes = ['@manager-social/api', '@manager-social/web'].map((workspace) =>
  spawn(process.execPath, [process.env.npm_execpath, 'run', 'dev', '--workspace', workspace], { stdio: 'inherit', env: process.env })
);
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of processes) child.kill('SIGTERM');
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
for (const child of processes) {
  child.on('error', () => stop(1));
  child.on('exit', (code) => stop(code ?? 1));
}
