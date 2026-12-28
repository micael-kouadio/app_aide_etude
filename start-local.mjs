import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🚀 Démarrage de NotePilot (Backend + Frontend)...\n');

const server = spawn(
  process.execPath,
  ['--experimental-strip-types', path.join(__dirname, 'server/src/index.ts')],
  { stdio: 'inherit', cwd: __dirname }
);

const client = spawn(
  process.execPath,
  [path.join(__dirname, 'client/node_modules/vite/bin/vite.js'), '--port', '3000'],
  { stdio: 'inherit', cwd: path.join(__dirname, 'client') }
);

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`[Backend] Arrêté avec le code ${code}`);
  }
});

client.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`[Frontend] Arrêté avec le code ${code}`);
  }
});
