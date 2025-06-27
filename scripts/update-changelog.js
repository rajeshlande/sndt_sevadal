#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read current version from package.json
const packageJsonPath = path.join(__dirname, '..', 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const currentVersion = packageJson.version;

// Update VERSION file
const versionFilePath = path.join(__dirname, '..', 'VERSION');
fs.writeFileSync(versionFilePath, currentVersion + '\n');

// Update README.md with version info
const readmePath = path.join(__dirname, '..', 'README.md');
let readmeContent = fs.readFileSync(readmePath, 'utf8');

// Add version badge if not exists
const versionBadge = `![Version](https://img.shields.io/badge/version-${currentVersion}-blue.svg)`;
if (!readmeContent.includes('![Version]')) {
  readmeContent = readmeContent.replace(
    '# Sevadal Member Management System',
    `# Sevadal Member Management System\n\n${versionBadge}`
  );
} else {
  // Update existing version badge
  readmeContent = readmeContent.replace(
    /!\[Version\]\(https:\/\/img\.shields\.io\/badge\/version-[^-]+-blue\.svg\)/,
    versionBadge
  );
}

fs.writeFileSync(readmePath, readmeContent);

// Create/update CHANGELOG.md
const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
let changelogContent = '';

if (fs.existsSync(changelogPath)) {
  changelogContent = fs.readFileSync(changelogPath, 'utf8');
}

// Add version header if not exists
const versionHeader = `# Changelog\n\nAll notable changes to this project will be documented in this file.\n\nThe format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),\nand this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).\n\n## [${currentVersion}] - ${new Date().toISOString().split('T')[0]}\n\n### Added\n- Initial release\n\n### Changed\n- \n\n### Fixed\n- \n\n### Removed\n- \n\n---\n\n`;

if (!changelogContent.includes('# Changelog')) {
  changelogContent = versionHeader;
} else if (!changelogContent.includes(`## [${currentVersion}]`)) {
  const newVersionEntry = `## [${currentVersion}] - ${new Date().toISOString().split('T')[0]}\n\n### Added\n- \n\n### Changed\n- \n\n### Fixed\n- \n\n### Removed\n- \n\n---\n\n`;
  changelogContent = changelogContent.replace('# Changelog', `# Changelog\n\n${newVersionEntry}`);
}

fs.writeFileSync(changelogPath, changelogContent);

console.log(`✅ Version updated to ${currentVersion}`);
console.log(`✅ VERSION file updated`);
console.log(`✅ README.md version badge updated`);
console.log(`✅ CHANGELOG.md updated`);
console.log(`✅ About page will display version ${currentVersion} on next build`); 