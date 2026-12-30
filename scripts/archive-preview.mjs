import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], {
  env: { ...process.env, VITE_ARCHIVE_PREVIEW: '1' },
  stdio: 'inherit',
});
process.exitCode = result.status ?? 1;
