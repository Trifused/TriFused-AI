import { storage } from './storage';

const SETTING_KEY = 'welcome_email';
const DEFAULT_CC_EMAIL = 'trifused@gmail.com';
const DEFAULT_AUTO_SEND = true;

let cachedSettings: {
  ccEmail: string;
  autoSendOnVerification: boolean;
} | null = null;

export async function getWelcomeEmailSettings(): Promise<{
  ccEmail: string;
  autoSendOnVerification: boolean;
}> {
  if (cachedSettings) {
    return cachedSettings;
  }

  try {
    const dbSettings = await storage.getReportSettings(SETTING_KEY);
    if (dbSettings) {
      cachedSettings = {
        ccEmail: dbSettings.recipients || DEFAULT_CC_EMAIL,
        autoSendOnVerification: dbSettings.isActive === 1,
      };
      return cachedSettings;
    }
  } catch (error) {
    console.error('[WelcomeEmail] Error loading settings:', error);
  }

  return {
    ccEmail: DEFAULT_CC_EMAIL,
    autoSendOnVerification: DEFAULT_AUTO_SEND,
  };
}

export async function updateWelcomeEmailSettings(options: {
  ccEmail?: string;
  autoSendOnVerification?: boolean;
  updatedBy?: string;
}): Promise<void> {
  const current = await getWelcomeEmailSettings();
  
  const newCcEmail = options.ccEmail !== undefined ? options.ccEmail : current.ccEmail;
  const newAutoSend = options.autoSendOnVerification !== undefined ? options.autoSendOnVerification : current.autoSendOnVerification;

  await storage.upsertReportSettings(SETTING_KEY, {
    recipients: newCcEmail,
    intervalMinutes: 0,
    isActive: newAutoSend ? 1 : 0,
    updatedBy: options.updatedBy,
  });

  cachedSettings = {
    ccEmail: newCcEmail,
    autoSendOnVerification: newAutoSend,
  };

  console.log(`[WelcomeEmail] Settings updated: ccEmail=${newCcEmail}, autoSend=${newAutoSend}`);
}

export function clearWelcomeEmailCache(): void {
  cachedSettings = null;
}
