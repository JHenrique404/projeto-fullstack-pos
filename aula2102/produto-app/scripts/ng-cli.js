#!/usr/bin/env node

const { spawn } = require('child_process');

const nodeMajor = Number(process.versions.node.split('.')[0]);
const ngArgs = process.argv.slice(2);
const env = { ...process.env };

if (nodeMajor >= 17) {
  env.NODE_OPTIONS = [env.NODE_OPTIONS, '--openssl-legacy-provider']
    .filter(Boolean)
    .join(' ');
}

const ngBin = require.resolve('@angular/cli/bin/ng');
const child = spawn(process.execPath, [ngBin, ...ngArgs], {
  stdio: 'inherit',
  env
});

child.on('exit', (code) => {
  process.exit(code ?? 1);
});

