#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get staged files
const stagedFiles = execSync('git diff --cached --name-only', { encoding: 'utf8' })
  .split('\n')
  .filter(file => file.trim());

// Check if app code files are modified
const appCodePatterns = [
  'src/**/*',
  'components/**/*',
  'views/**/*',
  'stores/**/*',
  'lib/**/*'
];

const hasAppCodeChanges = stagedFiles.some(file => {
  return appCodePatterns.some(pattern => {
    const regex = new RegExp(pattern.replace('**/*', '.*'));
    return regex.test(file);
  });
});

// Check if version files are modified
const versionFiles = ['package.json', 'VERSION', 'CHANGELOG.md'];
const hasVersionChanges = stagedFiles.some(file => versionFiles.includes(file));

if (hasAppCodeChanges && !hasVersionChanges) {
  console.error('❌ Version bump required!');
  console.error('App code changes detected but no version files were modified.');
  console.error('');
  console.error('Please run one of the following commands:');
  console.error('  npm run version:patch  # for bug fixes');
  console.error('  npm run version:minor  # for new features');
  console.error('  npm run version:major  # for breaking changes');
  console.error('');
  console.error('Then commit the changes again.');
  process.exit(1);
}

console.log('✅ Version check passed');
process.exit(0); 