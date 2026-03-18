import { spawn, execSync } from 'child_process';
import dotenv from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const envPath = join(rootDir, '.env');

// Initialization
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  console.warn('.env file not found. Using default ports (3001, 5173).');
}

const SERVER_PORT = process.env.SERVER_PORT || 3001;
const VITE_PORT = process.env.VITE_PORT || 5173;

/**
 * Kill processes listening on the configured ports
 */
function killPorts() {
  console.log(`[Cleanup] Checking ports ${SERVER_PORT} and ${VITE_PORT}...`);
  try {
    // npx -y kill-port handles cross-platform process termination
    execSync(`npx -y kill-port ${SERVER_PORT} ${VITE_PORT}`, { stdio: 'inherit' });
  } catch (err) {
    // Ignore errors if ports are already free or kill-port fails
  }
}

/**
 * Stop all development processes
 */
function stop() {
  console.log(`[Stop] Stopping all development servers...`);
  killPorts();
  console.log('[Stop] Cleanup complete.');
  process.exit(0);
}

/**
 * Start backend and frontend development servers concurrently
 */
function start() {
  console.log(`[Start] Initializing development environment...`);
  
  // Ensure ports are free before starting
  killPorts();

  console.log(`[Start] Launching Server (port: ${SERVER_PORT}) and Frontend (port: ${VITE_PORT})...`);
  
  // -k: kill others if one fails
  // -p: prefix format
  const cmd = `npx concurrently -k -p "[{name}]" -n "SRV,WEB" -c "magenta,cyan" "npm run server" "npm run dev"`;

  const child = spawn(cmd, { 
    shell: true, 
    stdio: 'inherit',
    env: { ...process.env, SERVER_PORT, VITE_PORT } 
  });

  child.on('exit', (code) => {
    process.exit(code || 0);
  });
}

// Entry point
const command = process.argv[2];

if (command === 'stop') {
  stop();
} else if (command === 'start') {
  start();
} else {
  console.log('Usage: node scripts/launcher.js <start|stop>');
}
