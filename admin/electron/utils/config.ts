/**
 * Configuration utilities for Electron main process
 * Handles environment variables for both development and production
 */

import { isDev } from './environment';

interface ElectronConfig {
  r2AccessKeyId: string;
  r2SecretAccessKey: string;
  r2PublicUrl: string;
  r2AccountId: string;
  r2BucketName: string;
  r2ApiToken?: string;
  configFilename: string;
}

/**
 * Packaged builds: read the settings the build step wrote next to this file
 * (embedded-config.json). Returns {} if the file is not there.
 */
function loadEmbeddedSettings(): Record<string, string> {
  try {
    const fs = require('fs');
    const path = require('path');
    const file = path.join(__dirname, 'embedded-config.json');
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch (error) {
    console.warn('Could not read embedded config:', error);
  }
  return {};
}

/**
 * Load configuration for Electron main process
 * In development: loads from .env file
 * In production: uses embedded settings, then environment variables
 */
export function loadElectronConfig(): ElectronConfig {
  // In development, load from .env file
  if (isDev) {
    try {
      const path = require('path');
      require('dotenv').config({ path: path.join(__dirname, '../../.env') });
      console.log('Development: Loaded .env file for Electron main process');
    } catch (error) {
      console.warn('Development: Could not load .env file:', error);
    }
  }

  const embedded = isDev ? {} : loadEmbeddedSettings();
  const get = (name: string): string | undefined => process.env[name] || embedded[name];

  const config: ElectronConfig = {
    r2AccessKeyId: get('VITE_R2_ACCESS_KEY_ID') || '',
    r2SecretAccessKey: get('VITE_R2_SECRET_ACCESS_KEY') || '',
    r2PublicUrl: get('VITE_R2_PUBLIC_URL') || '',
    r2AccountId: get('VITE_R2_ACCOUNT_ID') || '',
    r2BucketName: get('VITE_R2_BUCKET_NAME') || '',
    r2ApiToken: get('VITE_R2_API_TOKEN'),
    configFilename: get('CONFIG_FILENAME') || 'portfolio-config.json',
  };

  // Validate required configuration
  const requiredFields = ['r2AccessKeyId', 'r2SecretAccessKey', 'r2PublicUrl', 'r2AccountId', 'r2BucketName', 'configFilename'];
  const missingFields = requiredFields.filter(field => !config[field as keyof ElectronConfig]);
  
  if (missingFields.length > 0) {
    const mode = isDev ? 'development' : 'production';
    throw new Error(
      `Missing required R2 configuration in ${mode} mode: ${missingFields.join(', ')}. ` +
      (isDev 
        ? 'Please check your .env file.' 
        : 'Please ensure environment variables are set during build.')
    );
  }

  return config;
}

// Export singleton config
let electronConfig: ElectronConfig | null = null;

export function getElectronConfig(): ElectronConfig {
  if (!electronConfig) {
    electronConfig = loadElectronConfig();
  }
  return electronConfig;
}
