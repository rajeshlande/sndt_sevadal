/**
 * Version utility for accessing app version information
 */

export interface AppVersion {
  version: string
  buildDate: string
  environment: string
}

/**
 * Get current app version information
 */
export function getAppVersion(): AppVersion {
  return {
    version: import.meta.env.VITE_APP_VERSION || '0.0.1',
    buildDate: import.meta.env.VITE_BUILD_DATE || 'Unknown',
    environment: import.meta.env.VITE_ENV || 'development'
  }
}

/**
 * Get formatted version string
 */
export function getVersionString(): string {
  const version = getAppVersion()
  return `v${version.version} (${version.environment})`
}

/**
 * Get version badge URL for shields.io
 */
export function getVersionBadgeUrl(): string {
  const version = getAppVersion()
  return `https://img.shields.io/badge/version-${version.version}-blue.svg`
}

/**
 * Check if current version is a development build
 */
export function isDevelopment(): boolean {
  return getAppVersion().environment === 'development'
}

/**
 * Check if current version is a production build
 */
export function isProduction(): boolean {
  return getAppVersion().environment === 'production'
} 