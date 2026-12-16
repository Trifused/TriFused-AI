import { Resend } from 'resend';

function escapeHtml(value: string | null | undefined): string {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return {
    apiKey: connectionSettings.settings.api_key, 
    fromEmail: connectionSettings.settings.from_email
  };
}

export async function getResendClient() {
  const { apiKey, fromEmail } = await getCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail
  };
}

export async function sendPortalInviteEmail(
  toEmail: string, 
  customerName: string | null, 
  inviteLink: string
) {
  try {
    const { client, fromEmail } = await getResendClient();
    
    const name = customerName || 'Valued Customer';
    
    const verifiedFrom = (fromEmail && fromEmail.includes('mailout1.trifused.com')) 
      ? fromEmail 
      : 'TriFused <noreply@mailout1.trifused.com>';
    
    const result = await client.emails.send({
      from: verifiedFrom,
      to: toEmail,
      subject: 'Welcome to Your TriFused Portal Account',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <h1 style="color: #22d3ee; font-size: 28px; margin: 0 0 8px 0;">TriFused</h1>
              <p style="color: #94a3b8; margin: 0;">AI-Native Technology Services</p>
            </div>
            
            <h2 style="color: #ffffff; font-size: 24px; margin-bottom: 16px;">Welcome, ${escapeHtml(name)}!</h2>
            
            <p style="color: #cbd5e1; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
              Your TriFused Portal account has been created. You can now access your dashboard to manage your services, view reports, and collaborate with your team.
            </p>
            
            <div style="text-align: center; margin: 32px 0;">
              <a href="${inviteLink}" style="display: inline-block; background: linear-gradient(135deg, #22d3ee 0%, #0891b2 100%); color: #0a0a0f; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px;">
                Access Your Portal
              </a>
            </div>
            
            <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
              If the button doesn't work, copy and paste this link into your browser:<br>
              <a href="${inviteLink}" style="color: #22d3ee; word-break: break-all;">${inviteLink}</a>
            </p>
            
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
            
            <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
              This email was sent by TriFused. If you didn't expect this email, please ignore it.<br>
              &copy; ${new Date().getFullYear()} TriFused. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    });
    
    console.log('Portal invite email sent to:', toEmail, result);
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send portal invite email:', error);
    return { success: false, error };
  }
}

export interface EmailDomain {
  id: string;
  name: string;
  status: string;
  region: string;
  created_at: string;
}

export interface EmailServiceStatus {
  connected: boolean;
  fromEmail: string | null;
  domains: EmailDomain[];
  error: string | null;
}

export async function getEmailServiceStatus(): Promise<EmailServiceStatus> {
  try {
    const { client, fromEmail } = await getResendClient();
    
    const domainsResponse = await client.domains.list();
    
    const domains: EmailDomain[] = [];
    if (domainsResponse.data?.data) {
      for (const domain of domainsResponse.data.data) {
        domains.push({
          id: domain.id,
          name: domain.name,
          status: domain.status,
          region: domain.region,
          created_at: domain.created_at
        });
      }
    }
    
    return {
      connected: true,
      fromEmail: fromEmail || null,
      domains,
      error: null
    };
  } catch (error: any) {
    console.error('Failed to get email service status:', error);
    return {
      connected: false,
      fromEmail: null,
      domains: [],
      error: error.message || 'Failed to connect to email service'
    };
  }
}

export async function sendTestEmail(toEmail: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { client, fromEmail } = await getResendClient();
    const verifiedFrom = (fromEmail && fromEmail.includes('mailout1.trifused.com')) 
      ? fromEmail 
      : 'TriFused <noreply@mailout1.trifused.com>';
    
    const result = await client.emails.send({
      from: verifiedFrom,
      to: toEmail,
      subject: 'TriFused Email Test',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <h1 style="color: #22d3ee; font-size: 28px; margin: 0 0 8px 0;">TriFused</h1>
              <p style="color: #94a3b8; margin: 0;">AI-Native Technology Services</p>
            </div>
            
            <h2 style="color: #ffffff; font-size: 24px; margin-bottom: 16px;">Email Test Successful!</h2>
            
            <p style="color: #cbd5e1; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
              This is a test email to verify that the TriFused email system is working correctly. If you received this email, the configuration is successful!
            </p>
            
            <div style="background: rgba(34, 211, 238, 0.1); border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 8px; padding: 16px; margin: 24px 0;">
              <p style="color: #22d3ee; font-size: 14px; margin: 0;">
                <strong>Timestamp:</strong> ${new Date().toISOString()}
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
            
            <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
              &copy; ${new Date().getFullYear()} TriFused. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    });
    
    if (result.error) {
      return { success: false, error: result.error.message };
    }
    
    return { success: true };
  } catch (error: any) {
    console.error('Failed to send test email:', error);
    return { success: false, error: error.message || 'Failed to send test email' };
  }
}

// Email logging wrapper - logs all sent emails to the database
import { storage } from './storage';
import type { InsertEmailLog } from '@workspace/db';
import { withCircuitBreaker } from './circuitBreaker';

const VERIFIED_FROM_EMAIL = 'TriFused <noreply@mailout1.trifused.com>';
export type EmailBrand = 'trifused' | 'vibe2a';
const VIBE2A_FROM_EMAIL = 'Vibe2A <no-reply@vibe2a.com>';

export function canRetryWelcomeEmail(status?: string | null): boolean {
  return status == null || status === 'failed';
}

const WELCOME_SEND_IN_FLIGHT_WINDOW_MS = 2 * 60 * 1000;

export function canAdminResendWelcomeEmail(
  status?: string | null,
  sentAt?: Date | string | null,
  now: Date = new Date(),
): boolean {
  if (status !== 'sending') {
    return true;
  }
  if (!sentAt) {
    return false;
  }
  const timestamp = sentAt instanceof Date ? sentAt.getTime() : new Date(sentAt).getTime();
  if (Number.isNaN(timestamp)) {
    return false;
  }
  return now.getTime() - timestamp >= WELCOME_SEND_IN_FLIGHT_WINDOW_MS;
}

function extractCleanDisplayHost(websiteUrl: string): { host: string; path: string } {
  const trimmed = (websiteUrl || '').trim();
  if (!trimmed) {
    return { host: '', path: '' };
  }
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.replace(/^www\./i, '');
    const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/+$/, '') : '';
    return { host, path };
  } catch {
    const cleaned = trimmed.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
    const slashIdx = cleaned.indexOf('/');
    if (slashIdx === -1) {
      return { host: cleaned, path: '' };
    }
    return { host: cleaned.slice(0, slashIdx), path: cleaned.slice(slashIdx) };
  }
}

export function formatDomainForEmailSubject(websiteUrl: string): string {
  const { host } = extractCleanDisplayHost(websiteUrl);
  if (!host) {
    return 'Website';
  }
  return host.replace(/\./g, ' · ');
}

export function formatDomainForEmailHtml(websiteUrl: string): string {
  const { host, path } = extractCleanDisplayHost(websiteUrl);
  const display = `${host}${path}` || websiteUrl;
  return escapeHtml(display).replace(/\./g, '<span>.</span>');
}

export function formatWebsiteReportSubject(
  websiteUrl: string,
  overallScore: number,
  brand: EmailBrand = 'trifused',
): string {
  const safeDomain = formatDomainForEmailSubject(websiteUrl);
  return brand === 'vibe2a'
    ? `Vibe2A Website Report: ${safeDomain} - Score ${overallScore}/100`
    : `Website Report Card: ${safeDomain} - Score ${overallScore}/100`;
}

export function getTransactionalSender(
  brand: EmailBrand = 'trifused',
  configuredFrom?: string | null,
): string {
  if (brand === 'vibe2a') return VIBE2A_FROM_EMAIL;
  return configuredFrom?.includes('mailout1.trifused.com')
    ? configuredFrom
    : VERIFIED_FROM_EMAIL;
}

export function getTransactionalAppBaseUrl(brand: EmailBrand = 'trifused'): string {
  if (brand === 'vibe2a') {
    if (process.env.NODE_ENV !== 'production' && process.env.REPLIT_DEV_DOMAIN) {
      return `https://${process.env.REPLIT_DEV_DOMAIN}`;
    }
    return 'https://vibe2a.com';
  }
  return process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : process.env.APP_BASE_URL || 'https://trifused.com';
}

export async function sendAndLogEmail(options: {
  to: string;
  subject: string;
  html: string;
  emailType: string;
  from?: string;
  metadata?: Record<string, any>;
}): Promise<{ success: boolean; emailLogId?: string; resendId?: string; error?: string }> {
  const { to, subject, html, emailType, from: requestedFrom, metadata } = options;
  
  try {
    const { client, fromEmail } = await getResendClient();
    // Always use the verified mailout1.trifused.com domain
    const from = requestedFrom || getTransactionalSender('trifused', fromEmail);
    
    // Wrap email sending with circuit breaker
    const result = await withCircuitBreaker('email', async () => {
      return client.emails.send({
        from,
        to,
        subject,
        html,
      });
    });

    const resendId = result.data?.id || undefined;
    const status = result.error ? 'failed' : 'sent';
    const errorMessage = result.error?.message || undefined;

    // Log the email
    const emailLog = await storage.createEmailLog({
      to,
      from,
      subject,
      emailType,
      status,
      resendId,
      errorMessage,
      metadata: metadata || null,
    });

    if (result.error) {
      return { success: false, emailLogId: emailLog.id, error: result.error.message };
    }

    return { success: true, emailLogId: emailLog.id, resendId };
  } catch (error: any) {
    // Log the failed email attempt
    try {
      const { fromEmail } = await getCredentials().catch(() => ({ fromEmail: 'unknown' }));
      const from = fromEmail || 'TriFused <noreply@mailout1.trifused.com>';
      
      const emailLog = await storage.createEmailLog({
        to,
        from,
        subject,
        emailType,
        status: 'failed',
        errorMessage: error.message || 'Unknown error',
        metadata: metadata || null,
      });
      return { success: false, emailLogId: emailLog.id, error: error.message };
    } catch (logError) {
      console.error('Failed to log email error:', logError);
      return { success: false, error: error.message || 'Failed to send email' };
    }
  }
}

// Website report card email 
export interface WebsiteReportEmailData {
  websiteUrl: string;
  overallScore: number;
  performanceScore: number;
  seoScore: number;
  securityScore: number;
  mobileScore: number;
  accessibilityScore: number;
  reportDate: Date;
  viewReportLink: string;
  brand?: EmailBrand;
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#22c55e'; // green
  if (score >= 60) return '#eab308'; // yellow
  if (score >= 40) return '#f97316'; // orange
  return '#ef4444'; // red
}

function getGradeLetter(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

export function generateWebsiteReportEmailHtml(data: WebsiteReportEmailData): string {
  const brand: EmailBrand = data.brand || 'trifused';
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  const scoreColor = getScoreColor(data.overallScore);
  const gradeLetter = getGradeLetter(data.overallScore);
  const formattedDate = data.reportDate.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const categories = [
    { name: 'Performance', score: data.performanceScore },
    { name: 'SEO', score: data.seoScore },
    { name: 'Security', score: data.securityScore },
    { name: 'Mobile', score: data.mobileScore },
    { name: 'Accessibility', score: data.accessibilityScore },
  ];

  const categoryRows = categories.map(cat => `
    <tr>
      <td style="padding: 12px 16px; color: #ffffff; font-size: 14px;">${cat.name}</td>
      <td style="padding: 12px 16px; text-align: right;">
        <span style="color: ${getScoreColor(cat.score)}; font-weight: 600; font-size: 16px;">${cat.score}</span>
        <span style="color: #94a3b8; font-size: 12px;">/100</span>
      </td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
      <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
        <div style="text-align: center; margin-bottom: 32px;">
          <h1 style="color: #22d3ee; font-size: 28px; margin: 0 0 8px 0;">${brandName}</h1>
          <p style="color: #94a3b8; margin: 0;">Website Report Card</p>
        </div>
        
        <h2 style="color: #ffffff; font-size: 20px; margin-bottom: 8px; text-align: center;">
          ${formatDomainForEmailHtml(data.websiteUrl)}
        </h2>
        <p style="color: #64748b; font-size: 14px; text-align: center; margin-bottom: 24px;">
          Report generated on ${formattedDate}
        </p>
        
        <!-- Overall Score -->
        <div style="text-align: center; padding: 32px; background: rgba(0,0,0,0.3); border-radius: 12px; margin-bottom: 24px;">
          <div style="display: inline-block; width: 120px; height: 120px; border-radius: 50%; border: 6px solid ${scoreColor}; line-height: 108px; text-align: center;">
            <span style="font-size: 48px; font-weight: 700; color: ${scoreColor};">${gradeLetter}</span>
          </div>
          <p style="color: #ffffff; font-size: 32px; font-weight: 700; margin: 16px 0 0 0;">
            <span style="color: ${scoreColor};">${data.overallScore}</span><span style="color: #64748b; font-size: 18px;">/100</span>
          </p>
          <p style="color: #94a3b8; font-size: 14px; margin: 4px 0 0 0;">Overall Score</p>
        </div>
        
        <!-- Category Scores -->
        <table style="width: 100%; border-collapse: collapse; background: rgba(0,0,0,0.2); border-radius: 8px; overflow: hidden;">
          <thead>
            <tr style="background: rgba(34, 211, 238, 0.1);">
              <th style="padding: 12px 16px; text-align: left; color: #22d3ee; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Category</th>
              <th style="padding: 12px 16px; text-align: right; color: #22d3ee; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Score</th>
            </tr>
          </thead>
          <tbody>
            ${categoryRows}
          </tbody>
        </table>
        
        <div style="text-align: center; margin: 32px 0;">
          <a href="${escapeHtml(data.viewReportLink)}" style="display: inline-block; background: linear-gradient(135deg, #22d3ee 0%, #0891b2 100%); color: #0a0a0f; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px;">
            View Full Report
          </a>
        </div>
        
        <p style="color: #94a3b8; font-size: 14px; line-height: 1.6; text-align: center;">
          Want to improve your scores? Our team can help optimize your website for better performance, SEO, and security.
        </p>
        
        <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
        
        <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
          You received this email because you requested or scheduled a website report.<br><br>
          &copy; ${new Date().getFullYear()} ${brandName}${brand === 'vibe2a' ? ' by TriFused' : ''}. All rights reserved.
        </p>
      </div>
    </body>
    </html>
  `;
}

export async function sendWebsiteReportEmail(
  toEmail: string,
  data: WebsiteReportEmailData
): Promise<{ success: boolean; emailLogId?: string; error?: string }> {
  const brand: EmailBrand = data.brand || 'trifused';
  const html = generateWebsiteReportEmailHtml(data);
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  
  return sendAndLogEmail({
    to: toEmail,
    from: getTransactionalSender(brand),
    subject: formatWebsiteReportSubject(data.websiteUrl, data.overallScore, brand),
    html,
    emailType: 'website_report',
    metadata: {
      brand,
      websiteUrl: data.websiteUrl,
      overallScore: data.overallScore,
      reportDate: data.reportDate.toISOString(),
    },
  });
}

export async function sendVibe2AScanReportEmail(
  toEmail: string,
  grade: {
    url: string;
    shareToken?: string | null;
    overallScore: number;
    performanceScore?: number | null;
    seoScore?: number | null;
    securityScore?: number | null;
    mobileScore?: number | null;
    accessibilityScore?: number | null;
    createdAt?: Date | string | null;
  },
): Promise<{ success: boolean; emailLogId?: string; error?: string }> {
  if (!grade.shareToken) {
    return { success: false, error: 'Grade has no share link' };
  }
  const reportDate = grade.createdAt ? new Date(grade.createdAt) : new Date();
  return sendWebsiteReportEmail(toEmail, {
    websiteUrl: grade.url,
    overallScore: grade.overallScore,
    performanceScore: grade.performanceScore ?? 0,
    seoScore: grade.seoScore ?? 0,
    securityScore: grade.securityScore ?? 0,
    mobileScore: grade.mobileScore ?? 0,
    accessibilityScore: grade.accessibilityScore ?? 0,
    reportDate,
    viewReportLink: `${getTransactionalAppBaseUrl('vibe2a')}/report/${encodeURIComponent(grade.shareToken)}`,
    brand: 'vibe2a',
  });
}

export interface ServiceLeadNotificationData {
  email: string;
  businessName?: string | null;
  phoneNumber?: string | null;
  message?: string | null;
  serviceInterests?: string[] | null;
  needHelpAsap?: boolean;
  geoCity?: string | null;
  geoRegion?: string | null;
  geoCountry?: string | null;
}

export async function sendServiceLeadNotificationEmail(
  data: ServiceLeadNotificationData
): Promise<{ success: boolean; error?: string }> {
  try {
    const { client, fromEmail } = await getResendClient();
    const verifiedFrom = (fromEmail && fromEmail.includes('mailout1.trifused.com')) 
      ? fromEmail 
      : 'TriFused <noreply@mailout1.trifused.com>';
    
    const services = data.serviceInterests?.join(', ') || 'Not specified';
    const location = [data.geoCity, data.geoRegion, data.geoCountry].filter(Boolean).join(', ') || 'Unknown';
    const urgentBadge = data.needHelpAsap 
      ? '<span style="background: #ef4444; color: white; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: bold;">🚨 URGENT - ASAP</span>' 
      : '';
    const isDev = process.env.NODE_ENV === 'development';
    const devBadge = isDev 
      ? '<div style="background: #f59e0b; color: #000; padding: 8px 16px; border-radius: 8px; text-align: center; margin-bottom: 16px; font-weight: bold;">⚠️ DEV ENVIRONMENT - Test Submission</div>' 
      : '';
    
    const result = await client.emails.send({
      from: verifiedFrom,
      to: 'trifused@gmail.com',
      subject: `${isDev ? '[DEV] ' : ''}${data.needHelpAsap ? '🚨 URGENT: ' : ''}New Service Inquiry from ${data.businessName || data.email}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
            ${devBadge}
            <div style="text-align: center; margin-bottom: 24px;">
              <h1 style="color: #22d3ee; font-size: 24px; margin: 0 0 8px 0;">New Service Inquiry</h1>
              ${urgentBadge}
            </div>
            
            <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
              <h3 style="color: #22d3ee; margin: 0 0 16px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Contact Details</h3>
              
              <div style="margin-bottom: 12px;">
                <span style="color: #e2e8f0; font-size: 12px; font-weight: 600;">Email:</span><br>
                <a href="mailto:${escapeHtml(data.email)}" style="color: #22d3ee; font-size: 16px; text-decoration: none;">${escapeHtml(data.email)}</a>
              </div>
              
              ${data.businessName ? `
              <div style="margin-bottom: 12px;">
                <span style="color: #e2e8f0; font-size: 12px; font-weight: 600;">Business:</span><br>
                <span style="color: #ffffff; font-size: 16px;">${escapeHtml(data.businessName)}</span>
              </div>
              ` : ''}
              
              ${data.phoneNumber ? `
              <div style="margin-bottom: 12px;">
                <span style="color: #e2e8f0; font-size: 12px; font-weight: 600;">Phone:</span><br>
                <a href="tel:${escapeHtml(data.phoneNumber)}" style="color: #22d3ee; font-size: 16px; text-decoration: none;">${escapeHtml(data.phoneNumber)}</a>
              </div>
              ` : ''}
              
              <div style="margin-bottom: 12px;">
                <span style="color: #e2e8f0; font-size: 12px; font-weight: 600;">Location:</span><br>
                <span style="color: #ffffff; font-size: 16px;">${escapeHtml(location)}</span>
              </div>
            </div>
            
            <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
              <h3 style="color: #22d3ee; margin: 0 0 16px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Services Interested</h3>
              <span style="color: #ffffff; font-size: 16px;">${escapeHtml(services)}</span>
            </div>
            
            ${data.message ? `
            <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
              <h3 style="color: #22d3ee; margin: 0 0 16px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Message</h3>
              <p style="color: #ffffff; font-size: 16px; margin: 0; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
            </div>
            ` : ''}
            
            <div style="text-align: center;">
              <a href="https://trifused.com/portal/admin" style="display: inline-block; background: linear-gradient(135deg, #22d3ee 0%, #0891b2 100%); color: #0a0a0f; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px;">
                View in Admin Portal
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
            
            <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
              This is an automated notification from TriFused.<br>
              &copy; ${new Date().getFullYear()} TriFused. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    });
    
    console.log('Service lead notification email sent:', result);
    return { success: true };
  } catch (error: any) {
    console.error('Failed to send service lead notification email:', error);
    return { success: false, error: error.message };
  }
}

export async function sendChatLeadNotification(data: {
  name: string;
  contactMethod: string;
  contactValue: string;
  inquiry: string;
  sessionId: string;
}) {
  try {
    const { client, fromEmail } = await getResendClient();
    
    const verifiedFrom = (fromEmail && fromEmail.includes('mailout1.trifused.com')) 
      ? fromEmail 
      : 'TriFused <noreply@mailout1.trifused.com>';
    
    const result = await client.emails.send({
      from: verifiedFrom,
      to: 'larry@trifused.com',
      subject: `New Chat Lead: ${data.name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(16, 185, 129, 0.3); padding: 40px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <div style="display: inline-block; background: rgba(16, 185, 129, 0.2); padding: 12px; border-radius: 12px; margin-bottom: 16px;">
                <span style="font-size: 32px;">💬</span>
              </div>
              <h1 style="color: #10b981; font-size: 24px; margin: 0;">New Chat Lead Captured</h1>
            </div>
            
            <div style="display: grid; gap: 16px; margin-bottom: 24px;">
              <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 16px;">
                <span style="color: #94a3b8; font-size: 12px; text-transform: uppercase;">Name</span><br>
                <span style="color: #ffffff; font-size: 18px; font-weight: 600;">${escapeHtml(data.name)}</span>
              </div>
              
              <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 16px;">
                <span style="color: #94a3b8; font-size: 12px; text-transform: uppercase;">${escapeHtml(data.contactMethod)}</span><br>
                <a href="${data.contactMethod === 'email' ? 'mailto:' + escapeHtml(data.contactValue) : ''}" style="color: #10b981; font-size: 18px; font-weight: 600; text-decoration: none;">${escapeHtml(data.contactValue)}</a>
              </div>
              
              <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 16px;">
                <span style="color: #94a3b8; font-size: 12px; text-transform: uppercase;">Inquiry</span><br>
                <span style="color: #ffffff; font-size: 16px;">${escapeHtml(data.inquiry)}</span>
              </div>
            </div>
            
            <div style="text-align: center;">
              <a href="https://trifused.com/portal/admin" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px;">
                View in Admin Portal
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
            
            <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
              Session ID: ${escapeHtml(data.sessionId)}<br>
              &copy; ${new Date().getFullYear()} TriFused. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    });
    
    console.log('Chat lead notification email sent:', result);
    return { success: true };
  } catch (error: any) {
    console.error('Failed to send chat lead notification email:', error);
    return { success: false, error: error.message };
  }
}

export async function sendEmailSignupNotification(email: string) {
  try {
    const { client, fromEmail } = await getResendClient();
    
    const verifiedFrom = (fromEmail && fromEmail.includes('mailout1.trifused.com')) 
      ? fromEmail 
      : 'TriFused <noreply@mailout1.trifused.com>';
    
    const result = await client.emails.send({
      from: verifiedFrom,
      to: 'larry@trifused.com',
      subject: `New Email Signup: ${email}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(59, 130, 246, 0.3); padding: 40px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <div style="display: inline-block; background: rgba(59, 130, 246, 0.2); padding: 12px; border-radius: 12px; margin-bottom: 16px;">
                <span style="font-size: 32px;">📧</span>
              </div>
              <h1 style="color: #3b82f6; font-size: 24px; margin: 0;">New Email Signup</h1>
            </div>
            
            <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
              <span style="color: #94a3b8; font-size: 12px; text-transform: uppercase;">Email Address</span><br>
              <a href="mailto:${escapeHtml(email)}" style="color: #3b82f6; font-size: 20px; font-weight: 600; text-decoration: none;">${escapeHtml(email)}</a>
            </div>
            
            <div style="text-align: center;">
              <a href="https://trifused.com/portal/admin" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: #ffffff; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px;">
                View in Admin Portal
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
            
            <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
              Subscribed at: ${new Date().toLocaleString()}<br>
              &copy; ${new Date().getFullYear()} TriFused. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    });
    
    console.log('Email signup notification sent:', result);
    return { success: true };
  } catch (error: any) {
    console.error('Failed to send email signup notification:', error);
    return { success: false, error: error.message };
  }
}

export interface NewAccountNotificationData {
  userId: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  provider: "local" | "replit" | "magic_link";
  status: string;
  signupDate?: Date;
}

export async function sendNewAccountNotificationEmail(data: NewAccountNotificationData) {
  const displayName = [data.firstName, data.lastName].filter(Boolean).join(" ") || "Not provided";
  const signupDate = data.signupDate || new Date();
  const recipient = process.env.SIGNUP_NOTIFICATION_EMAIL || "trifused@gmail.com";

  return sendAndLogEmail({
    to: recipient,
    subject: `[TriFused] New portal account: ${data.email}`,
    emailType: "new_account_notification",
    metadata: {
      userId: data.userId,
      email: data.email,
      provider: data.provider,
      status: data.status,
    },
    html: `
      <div style="font-family:Arial,sans-serif;background:#0f172a;color:#fff;padding:28px">
        <h1 style="font-size:22px;color:#22d3ee">New TriFused portal account</h1>
        <table style="border-collapse:collapse">
          <tr><td style="padding:6px 12px;color:#94a3b8">Email</td><td style="padding:6px 12px;color:#fff">${escapeHtml(data.email)}</td></tr>
          <tr><td style="padding:6px 12px;color:#94a3b8">Name</td><td style="padding:6px 12px;color:#fff">${escapeHtml(displayName)}</td></tr>
          <tr><td style="padding:6px 12px;color:#94a3b8">Signup method</td><td style="padding:6px 12px;color:#fff">${escapeHtml(data.provider)}</td></tr>
          <tr><td style="padding:6px 12px;color:#94a3b8">Account status</td><td style="padding:6px 12px;color:#fff">${escapeHtml(data.status)}</td></tr>
          <tr><td style="padding:6px 12px;color:#94a3b8">Signup time</td><td style="padding:6px 12px;color:#fff">${escapeHtml(signupDate.toISOString())}</td></tr>
        </table>
        <p style="margin-top:24px;color:#94a3b8">The user may still need to verify their email before signing in.</p>
        <a href="https://trifused.com/portal/admin" style="display:inline-block;margin-top:8px;background:#06b6d4;color:#082f49;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:600">Open Admin Portal</a>
      </div>
    `,
  });
}

export interface Vibe2ASignupNotificationData {
  email: string;
  source: 'vibe2a' | 'portal' | 'grader' | 'vibe2a_cta' | 'vibe2a_offer_card';
  attemptType: 'signup_attempt' | 'signup_complete' | 'offer_click' | 'signup_click';
  selectedOffer?: string | null;
  offerId?: string | null;
  websiteUrl?: string | null;
  niche?: string | null;
  userAgent?: string | null;
  ipAddress?: string | null;
}

export async function sendVibe2ASignupNotification(
  data: Vibe2ASignupNotificationData
): Promise<{ success: boolean; error?: string }> {
  try {
    const { client, fromEmail } = await getResendClient();
    const verifiedFrom = (fromEmail && fromEmail.includes('mailout1.trifused.com')) 
      ? fromEmail 
      : 'TriFused <noreply@mailout1.trifused.com>';
    
    const isDev = process.env.NODE_ENV === 'development';
    const devBadge = isDev 
      ? '<div style="background: #f59e0b; color: #000; padding: 8px 16px; border-radius: 8px; text-align: center; margin-bottom: 16px; font-weight: bold;">⚠️ DEV ENVIRONMENT</div>' 
      : '';
    
    const typeColors: Record<string, { bg: string; text: string; label: string }> = {
      'signup_attempt': { bg: '#3b82f6', text: 'white', label: '🔵 Signup Attempt' },
      'signup_complete': { bg: '#22c55e', text: 'white', label: '✅ Signup Complete' },
      'offer_click': { bg: '#f59e0b', text: 'black', label: '💰 Offer Clicked' },
      'signup_click': { bg: '#8b5cf6', text: 'white', label: '👆 CTA Click (Anonymous)' },
    };
    
    const typeInfo = typeColors[data.attemptType] || typeColors['signup_attempt'];
    
    const isAnonymous = data.email.includes('@visitor.vibe2a.com');
    const anonymousBadge = isAnonymous 
      ? '<div style="background: #6366f1; color: white; padding: 6px 12px; border-radius: 6px; text-align: center; margin-bottom: 12px; font-size: 12px;">📊 Anonymous Click Tracking - Real email will be collected on signup form</div>' 
      : '';
    
    const result = await client.emails.send({
      from: verifiedFrom,
      to: 'trifused@gmail.com',
      subject: `${isDev ? '[DEV] ' : ''}[Vibe2A] ${typeInfo.label}${isAnonymous ? ' (Tracking)' : ''} - ${isAnonymous ? 'Anonymous Visitor' : data.email}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
            ${devBadge}
            ${anonymousBadge}
            <div style="text-align: center; margin-bottom: 24px;">
              <span style="background: ${typeInfo.bg}; color: ${typeInfo.text}; padding: 8px 16px; border-radius: 8px; font-size: 14px; font-weight: bold;">${typeInfo.label}</span>
            </div>
            
            <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
              <h3 style="color: #22d3ee; margin: 0 0 16px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">User Details</h3>
              
              <div style="margin-bottom: 12px;">
                <span style="color: #94a3b8; font-size: 12px;">${isAnonymous ? 'Tracking ID:' : 'Email:'}</span><br>
                ${isAnonymous 
                  ? `<span style="color: #8b5cf6; font-size: 14px; font-family: monospace;">${escapeHtml(data.email.split('@')[0])}</span>`
                  : `<a href="mailto:${escapeHtml(data.email)}" style="color: #22d3ee; font-size: 16px; text-decoration: none;">${escapeHtml(data.email)}</a>`
                }
              </div>
              
              <div style="margin-bottom: 12px;">
                <span style="color: #94a3b8; font-size: 12px;">Source:</span><br>
                <span style="color: #ffffff; font-size: 16px;">${escapeHtml(data.source)}</span>
              </div>
              
              ${data.selectedOffer ? `
              <div style="margin-bottom: 12px;">
                <span style="color: #94a3b8; font-size: 12px;">Selected Offer:</span><br>
                <span style="color: #22c55e; font-size: 16px; font-weight: 600;">${escapeHtml(data.selectedOffer)}</span>
              </div>
              ` : ''}
              
              ${data.websiteUrl ? `
              <div style="margin-bottom: 12px;">
                <span style="color: #94a3b8; font-size: 12px;">Website:</span><br>
                <a href="${escapeHtml(data.websiteUrl)}" style="color: #22d3ee; font-size: 16px; text-decoration: none;">${formatDomainForEmailHtml(data.websiteUrl)}</a>
              </div>
              ` : ''}
              
              ${data.niche ? `
              <div style="margin-bottom: 12px;">
                <span style="color: #94a3b8; font-size: 12px;">Industry/Niche:</span><br>
                <span style="color: #ffffff; font-size: 16px;">${escapeHtml(data.niche)}</span>
              </div>
              ` : ''}
            </div>
            
            <div style="text-align: center;">
              <a href="https://trifused.com/portal/admin" style="display: inline-block; background: linear-gradient(135deg, #22d3ee 0%, #0891b2 100%); color: #0a0a0f; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px;">
                View in Admin Portal
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
            
            <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
              Timestamp: ${new Date().toLocaleString()}<br>
              &copy; ${new Date().getFullYear()} TriFused / Vibe2A. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    });
    
    console.log('[Vibe2A] Admin notification sent:', data.attemptType, data.email);
    return { success: true };
  } catch (error: any) {
    console.error('[Vibe2A] Failed to send admin notification:', error);
    return { success: false, error: error.message };
  }
}

export interface WelcomeEmailData {
  userId: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  signupDate: Date;
  freeTokens?: number;
  brand?: EmailBrand;
}

export function generateWelcomeEmailHtml(data: WelcomeEmailData, portalUrl: string, docsUrl: string): string {
  const brand: EmailBrand = data.brand || 'trifused';
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  const heading = brand === 'vibe2a' ? 'Welcome to Vibe2A by TriFused!' : 'Welcome to Vibe2A at TriFused!';
  const name = escapeHtml(data.firstName || data.email.split('@')[0]);
  const formattedDate = data.signupDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
      <div style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
        <div style="text-align: center; margin-bottom: 32px;">
          <h1 style="color: #22d3ee; font-size: 28px; margin: 0 0 8px 0;">${heading}</h1>
          <p style="color: #94a3b8; margin: 0;">${brand === 'vibe2a' ? 'Website grading and AI readiness' : 'AI-Native Technology Services'}</p>
        </div>
        
        <h2 style="color: #ffffff; font-size: 24px; margin-bottom: 16px;">Hello, ${name}!</h2>
        
        <p style="color: #cbd5e1; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
          ${brand === 'vibe2a'
            ? 'Thank you for joining Vibe2A by TriFused! Your account has been created and verified. Your dashboard is ready for your saved website scans and reports.'
            : 'Thank you for joining Vibe2A at TriFused! Your account has been successfully created and verified. You now have access to our full suite of AI-native technology services.'}
        </p>

        <div style="background: rgba(34, 211, 238, 0.1); border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
          <h3 style="color: #22d3ee; margin: 0 0 16px 0; font-size: 16px;">Your Account Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">Email:</td>
              <td style="padding: 8px 0; color: #ffffff; font-size: 14px; text-align: right;">${escapeHtml(data.email)}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">Account Created:</td>
              <td style="padding: 8px 0; color: #ffffff; font-size: 14px; text-align: right;">${formattedDate}</td>
            </tr>
            ${data.freeTokens ? `
            <tr>
              <td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">Welcome Bonus:</td>
              <td style="padding: 8px 0; color: #10b981; font-size: 14px; text-align: right; font-weight: 600;">${data.freeTokens} free tokens</td>
            </tr>
            ` : ''}
          </table>
        </div>

        <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
          <h3 style="color: #ffffff; margin: 0 0 16px 0; font-size: 16px;">Getting Started</h3>
          <div style="display: grid; gap: 16px;">
            <div style="display: flex; align-items: flex-start; gap: 12px;">
              <span style="background: #22d3ee; color: #0a0a0f; width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; flex-shrink: 0;">1</span>
              <div>
                <strong style="color: #ffffff;">Website Grader</strong>
                <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 14px;">Scan your website for SEO, security, performance, and accessibility insights.</p>
              </div>
            </div>
            <div style="display: flex; align-items: flex-start; gap: 12px;">
              <span style="background: #22d3ee; color: #0a0a0f; width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; flex-shrink: 0;">2</span>
              <div>
                <strong style="color: #ffffff;">API Access</strong>
                <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 14px;">Generate API keys to integrate website scoring into your workflows.</p>
              </div>
            </div>
            <div style="display: flex; align-items: flex-start; gap: 12px;">
              <span style="background: #22d3ee; color: #0a0a0f; width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; flex-shrink: 0;">3</span>
              <div>
                <strong style="color: #ffffff;">Scheduled Reports</strong>
                <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 14px;">Set up automated website monitoring with email report cards.</p>
              </div>
            </div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 32px 0;">
          <a href="${portalUrl}" style="display: block; background: linear-gradient(135deg, #22d3ee 0%, #0891b2 100%); color: #0a0a0f; font-weight: 600; text-decoration: none; padding: 14px 24px; border-radius: 8px; font-size: 14px; text-align: center;">
            Go to Dashboard
          </a>
          <a href="${docsUrl}" style="display: block; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; font-weight: 600; text-decoration: none; padding: 14px 24px; border-radius: 8px; font-size: 14px; text-align: center;">
            View Documentation
          </a>
        </div>

        <p style="color: #94a3b8; font-size: 14px; line-height: 1.6; text-align: center;">
          Questions? Reply to this email or visit our support documentation.
        </p>
        
        <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
        
        <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
          You received this email because you created an account at ${brand === 'vibe2a' ? 'Vibe2A' : 'TriFused'}.<br>
          &copy; ${new Date().getFullYear()} ${brandName}${brand === 'vibe2a' ? ' by TriFused' : ''}. All rights reserved.
        </p>
      </div>
    </body>
    </html>
  `;
}

export async function sendWelcomeEmail(
  data: WelcomeEmailData,
  ccEmail?: string,
): Promise<{ success: boolean; emailLogId?: string; resendId?: string; error?: string; trackingWarning?: string }> {
  const brand: EmailBrand = data.brand || 'trifused';
  const APP_BASE_URL = getTransactionalAppBaseUrl(brand);
  
  const portalUrl = `${APP_BASE_URL}/portal/dashboard`;
  const docsUrl = `${APP_BASE_URL}/grader`;
  
  const html = generateWelcomeEmailHtml(data, portalUrl, docsUrl);
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  const subject = brand === 'vibe2a'
    ? 'Welcome to Vibe2A by TriFused - Your Account is Ready!'
    : 'Welcome to Vibe2A at TriFused - Your Account is Ready!';
  let from = getTransactionalSender(brand);
  let client: any;
  const metadata = {
    userId: data.userId,
    firstName: data.firstName,
    brand,
    ccEmail: ccEmail || null,
    freeTokens: data.freeTokens,
  };
  let emailLogId: string | undefined;

  try {
    const resend = await getResendClient();
    client = resend.client;
    from = getTransactionalSender(brand, resend.fromEmail);
  } catch (error: any) {
    const errorMessage = error?.message || 'Unable to initialize the email provider';
    try {
      const emailLog = await storage.createEmailLog({
        to: data.email,
        from,
        subject,
        emailType: 'welcome',
        status: 'failed',
        errorMessage,
        metadata,
      });
      emailLogId = emailLog.id;
    } catch (logError) {
      console.error('[Email] Could not record failed welcome email initialization:', logError);
    }
    return { success: false, emailLogId, error: errorMessage };
  }

  try {
    const emailLog = await storage.createEmailLog({
      to: data.email,
      from,
      subject,
      emailType: 'welcome',
      status: 'sending',
      metadata,
    });
    emailLogId = emailLog.id;
  } catch (logError: any) {
    console.error('[Email] Could not record welcome attempt; not sending email:', logError);
    return {
      success: false,
      error: 'Could not record the welcome email attempt, so the email was not sent.',
    };
  }

  let result: any;
  try {
    const emailOptions: any = { from, to: data.email, subject, html };
    if (ccEmail && ccEmail.trim()) {
      emailOptions.cc = ccEmail.split(',').map(e => e.trim()).filter(Boolean);
    }
    result = await withCircuitBreaker('email', async () => client.emails.send(emailOptions));
  } catch (error: any) {
    const errorMessage = error?.message || 'Unknown welcome email send error';
    try {
      await storage.updateEmailLogStatus(emailLogId, 'failed', undefined, undefined, errorMessage);
    } catch (logError) {
      console.error('[Email] Could not mark welcome email attempt as failed:', logError);
    }
    console.error('Failed to send welcome email:', errorMessage);
    return { success: false, emailLogId, error: errorMessage };
  }

  const resendId = result.data?.id || undefined;
  const errorMessage = result.error?.message || undefined;
  if (errorMessage) {
    try {
      await storage.updateEmailLogStatus(emailLogId, 'failed', undefined, resendId, errorMessage);
    } catch (logError) {
      console.error('[Email] Could not mark rejected welcome email as failed:', logError);
    }
    console.error('Failed to send welcome email:', errorMessage);
    return { success: false, emailLogId, resendId, error: errorMessage };
  }

  try {
    await storage.updateEmailLogStatus(emailLogId, 'sent', undefined, resendId, null);
  } catch (logError) {
    console.error('[Email] Resend accepted welcome email, but its status update failed:', {
      emailLogId,
      resendId,
      error: logError,
    });
    return {
      success: true,
      emailLogId,
      resendId,
      trackingWarning: 'Resend accepted the email, but its status could not be updated. Check Resend before retrying.',
    };
  }

  console.log(`[Email] Welcome email accepted by Resend for ${data.email}${ccEmail ? ` (CC: ${ccEmail})` : ''}`);
  return { success: true, emailLogId, resendId };
}
