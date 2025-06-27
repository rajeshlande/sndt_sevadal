# Versioning System Documentation

## Overview

This project uses Semantic Versioning (SemVer) with automated version bumping, changelog generation, and CI/CD integration. The system ensures that every code change is properly versioned and documented.

## Semantic Versioning (MAJOR.MINOR.PATCH)

### Version Components
- **MAJOR**: Breaking changes, major refactoring, incompatible API changes
- **MINOR**: New features, non-breaking additions
- **PATCH**: Bug fixes, minor improvements, documentation updates

### Examples
- `0.2.3` → `0.2.4` (patch: bug fix)
- `0.2.3` → `0.3.0` (minor: new feature)
- `0.2.3` → `1.0.0` (major: breaking change)

## Automated Versioning

### Scripts Available

```bash
# Version bump commands
npm run version:patch    # Increment patch version (0.2.3 → 0.2.4)
npm run version:minor    # Increment minor version (0.2.3 → 0.3.0)
npm run version:major    # Increment major version (0.2.3 → 1.0.0)

# Changelog management
npm run changelog:update    # Update changelog with current version
npm run changelog:generate  # Generate changelog from commit messages

# Release management
npm run release:prepare     # Prepare release (generate changelog + bump version)
npm run release:create      # Create git tag and commit
npm run release:publish     # Push changes and tags to remote
```

### What Gets Updated Automatically

1. **package.json** - Version field
2. **VERSION** - Centralized version file
3. **CHANGELOG.md** - Detailed changelog with current version
4. **README.md** - Version badge
5. **About page** - App version display (via Vite plugin)
6. **Build environment** - Version injected into app bundle

## Git Hooks & Enforcement

### Pre-commit Hook
- Automatically checks if app code changes require version bump
- Prevents commits without proper versioning
- Provides helpful error messages and commands

### Triggered Files
- `src/**/*` - Vue components, TypeScript files
- `components/**/*` - Reusable components
- `views/**/*` - Page components
- `stores/**/*` - Pinia stores
- `lib/**/*` - Utility libraries

## CI/CD Integration

### GitHub Actions Workflow
- **Trigger**: Push to main/develop branches
- **Path Filtering**: Only triggers on app code changes
- **Automated**: Version bump, changelog generation, release creation

### Workflow Steps
1. **Version Analysis**: Determines bump type from commit messages
2. **Version Bump**: Updates version files
3. **Changelog Generation**: Creates detailed changelog
4. **Release Creation**: Creates GitHub release with assets

## Commit Message Convention

### Format
```
type(scope): description

[optional body]

[optional footer(s)]
```

### Types
- `feat`: New feature (minor version bump)
- `fix`: Bug fix (patch version bump)
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

### Breaking Changes
- Use `!:` in type or `BREAKING CHANGE:` in footer
- Triggers major version bump

### Examples
```bash
feat(dashboard): add gender-based analytics
fix(mobile): resolve filter overflow issue
feat!: change API response format
```

## Changelog Format

### Structure
```markdown
## [Version] - YYYY-MM-DD

### Added
- New features

### Changed
- Changes in existing functionality

### Fixed
- Bug fixes

### Removed
- Removed features

### Deprecated
- Soon-to-be removed features

### Security
- Security fixes
```

## Mobile App Versioning

### Android (Future Implementation)
```gradle
android {
    defaultConfig {
        versionCode 1
        versionName "0.2.3"
    }
}
```

### iOS (Future Implementation)
```xml
<key>CFBundleShortVersionString</key>
<string>0.2.3</string>
<key>CFBundleVersion</key>
<string>1</string>
```

## Best Practices

### When to Bump Versions
- **Patch**: Bug fixes, typos, minor UI improvements
- **Minor**: New features, enhancements, new components
- **Major**: Breaking changes, major refactoring, API changes

### Commit Message Guidelines
- Use present tense ("add" not "added")
- Use imperative mood ("move" not "moves")
- Limit first line to 72 characters
- Reference issues and pull requests

### Changelog Guidelines
- Write for end users, not developers
- Include context for changes
- Group related changes
- Use consistent formatting

## Troubleshooting

### Common Issues

#### Version Bump Required Error
```bash
❌ Version bump required!
App code changes detected but no version files were modified.

Please run one of the following commands:
  npm run version:patch  # for bug fixes
  npm run version:minor  # for new features
  npm run version:major  # for breaking changes
```

**Solution**: Run appropriate version bump command and commit again.

#### Git Hook Not Working
```bash
# Install Husky
npm install --save-dev husky

# Enable Git hooks
npx husky install

# Add pre-commit hook
npx husky add .husky/pre-commit "node scripts/pre-commit-hook.js"
```

#### CI/CD Pipeline Fails
- Check commit message format
- Ensure version files are properly updated
- Verify GitHub token permissions
- Check workflow file syntax

## Configuration Files

### package.json Scripts
```json
{
  "scripts": {
    "version:patch": "npm version patch --no-git-tag-version && npm run changelog:update",
    "version:minor": "npm version minor --no-git-tag-version && npm run changelog:update",
    "version:major": "npm version major --no-git-tag-version && npm run changelog:update"
  }
}
```

## About Page Version Integration

### Automatic Version Display
The app version is automatically displayed in the About page through:

1. **Vite Plugin**: Reads version from VERSION file during build
2. **Environment Variables**: Injects version into `import.meta.env.VITE_APP_VERSION`
3. **Version Utility**: Provides consistent version access throughout the app
4. **About Page**: Displays version, build date, and environment

### Version Information Displayed
- **Version**: Current semantic version (e.g., "0.2.3")
- **Build Date**: Date when the app was built
- **Environment**: Development/Production environment
- **App Name**: "Sevadal Member Management System"

### Technical Implementation
```typescript
// Version utility (src/utils/version.ts)
export function getAppVersion(): AppVersion {
  return {
    version: import.meta.env.VITE_APP_VERSION || '0.0.1',
    buildDate: import.meta.env.VITE_BUILD_DATE || 'Unknown',
    environment: import.meta.env.VITE_ENV || 'development'
  }
}

// About page usage
const appVersionInfo = computed(() => getAppVersion())
```

### Vite Configuration
```typescript
// vite.config.ts
function versionPlugin() {
  return {
    name: 'version-plugin',
    config() {
      const version = fs.readFileSync('VERSION', 'utf8').trim()
      return {
        define: {
          'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
          'import.meta.env.VITE_BUILD_DATE': JSON.stringify(buildDate),
          'import.meta.env.VITE_ENV': JSON.stringify(environment)
        }
      }
    }
  }
}
```