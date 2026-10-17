// Build script with increased memory and better error handling
const { spawn } = require('child_process');
const path = require('path');

function runCommand(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    const mergedEnv = {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=8192', // Increased to 8GB
      NODE_SKIP_PLATFORM_CHECK: '1', // Skip platform checks
      ...env
    };

    console.log(`Running: ${command} ${args.join(' ')}`);
    
    const proc = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      env: mergedEnv,
      detached: false
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with code ${code}`));
      }
    });

    proc.on('error', (error) => {
      reject(error);
    });
  });
}

async function build() {
  try {
    console.log('🚀 Starting build process...');
    console.log('Memory allocated: 8192MB');
    console.log('Build target: es2020');
    
    // Build with Vite
    console.log('📦 Building with Vite...');
    await runCommand('npx', ['vite', 'build']);
    console.log('✅ Build completed successfully!');
  } catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
  }
}

build();