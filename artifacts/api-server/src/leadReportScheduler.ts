import { storage } from './storage';
import { sendAndLogEmail } from './emailService';
import { format, subMinutes } from 'date-fns';
import { getApiAnalyticsStats } from './apiAnalyticsService';
import { renderApiAnalyticsSection, type ApiAnalyticsReportData } from './apiAnalyticsReport';

const SETTING_KEY = 'lead_report';

// Default settings (fallback if database has no record)
const DEFAULT_RECIPIENTS = (process.env.LEAD_REPORT_RECIPIENTS || 'trifused@gmail.com').split(',').map(e => e.trim());
const DEFAULT_INTERVAL_MINUTES = parseInt(process.env.LEAD_REPORT_INTERVAL_MINUTES || '60', 10);

// In-memory cache of settings (loaded from database)
let REPORT_RECIPIENTS = DEFAULT_RECIPIENTS;
let REPORT_INTERVAL_MINUTES = DEFAULT_INTERVAL_MINUTES;
let INITIAL_LOOKBACK_MINUTES = REPORT_INTERVAL_MINUTES;

let lastReportSentAt: Date | null = null;
let settingsLoaded = false;

// Load settings from database on startup
async function loadSettingsFromDatabase(): Promise<void> {
  try {
    const dbSettings = await storage.getReportSettings(SETTING_KEY);
    if (dbSettings) {
      REPORT_RECIPIENTS = dbSettings.recipients.split(',').map(e => e.trim()).filter(e => e);
      REPORT_INTERVAL_MINUTES = dbSettings.intervalMinutes;
      INITIAL_LOOKBACK_MINUTES = dbSettings.intervalMinutes;
      lastReportSentAt = dbSettings.lastSentAt || null;
      console.log(`[LeadReport] Loaded settings from database: interval=${REPORT_INTERVAL_MINUTES}min, recipients=${REPORT_RECIPIENTS.join(', ')}`);
    } else {
      // Create initial record in database with defaults
      await storage.upsertReportSettings(SETTING_KEY, {
        recipients: DEFAULT_RECIPIENTS.join(', '),
        intervalMinutes: DEFAULT_INTERVAL_MINUTES,
        isActive: 1,
      });
      console.log(`[LeadReport] Created default settings in database`);
    }
    settingsLoaded = true;
  } catch (error) {
    console.error('[LeadReport] Error loading settings from database:', error);
  }
}

interface LeadReportData {
  contactSubmissions: Awaited<ReturnType<typeof storage.getAllContactSubmissions>>;
  chatLeads: Awaited<ReturnType<typeof storage.getChatLeads>>;
  serviceLeads: Awaited<ReturnType<typeof storage.getAllServiceLeads>>;
  emailSubscribers: Awaited<ReturnType<typeof storage.getAllEmailSubscribers>>;
  latestActivity: ReportActivity[];
}

interface ReportActivity {
  category: string;
  details: string;
  occurredAt: Date;
}

interface UsageStats {
  graderScans: {
    total: number;
    recent: Awaited<ReturnType<typeof storage.getAllWebsiteGrades>>;
  };
  vibe2aScans: {
    total: number;
    recent: Awaited<ReturnType<typeof storage.getAllWebsiteGrades>>;
  };
  diagnosticScans: {
    total: number;
    recent: Awaited<ReturnType<typeof storage.getAllDiagnosticScans>>;
  };
  chatSessions: {
    total: number;
    recent: Awaited<ReturnType<typeof storage.getChatSessions>>;
    awaitingReply: Awaited<ReturnType<typeof storage.getChatSessions>>;
  };
  apiAnalytics: ApiAnalyticsReportData;
  latestActivity: ReportActivity[];
}

async function getLeadsSince(since: Date): Promise<LeadReportData> {
  const allContacts = await storage.getAllContactSubmissions();
  const allChatLeads = await storage.getChatLeads();
  const allServiceLeads = await storage.getAllServiceLeads();
  const allSubscribers = await storage.getAllEmailSubscribers();

  const latestActivity: ReportActivity[] = [];
  const addLatest = (category: string, details: string, occurredAt: Date | string | null | undefined) => {
    if (occurredAt) {
      const date = new Date(occurredAt);
      if (!Number.isNaN(date.getTime())) latestActivity.push({ category, details, occurredAt: date });
    }
  };
  const latestContact = allContacts[0];
  if (latestContact) {
    addLatest(
      'Contact form',
      `${latestContact.name} · ${latestContact.email} · ${latestContact.message}`,
      latestContact.createdAt,
    );
  }
  const latestChatLead = allChatLeads[0];
  if (latestChatLead) {
    addLatest(
      'Chat lead',
      `${latestChatLead.name} · ${latestChatLead.contactMethod}: ${latestChatLead.contactValue} · ${latestChatLead.inquiry}`,
      latestChatLead.createdAt,
    );
  }
  const latestServiceLead = allServiceLeads[0];
  if (latestServiceLead) {
    addLatest(
      'Service inquiry',
      `${latestServiceLead.businessName || latestServiceLead.email} · ${latestServiceLead.serviceInterests?.join(', ') || 'Service inquiry'}${latestServiceLead.message ? ` · ${latestServiceLead.message}` : ''}`,
      latestServiceLead.createdAt,
    );
  }
  const latestSubscriber = allSubscribers[0];
  if (latestSubscriber) {
    addLatest('Email subscriber', latestSubscriber.email, latestSubscriber.subscribedAt);
  }

  return {
    contactSubmissions: allContacts.filter(c => new Date(c.createdAt) > since),
    chatLeads: allChatLeads.filter(c => new Date(c.createdAt) > since),
    serviceLeads: allServiceLeads.filter(s => new Date(s.createdAt) > since),
    emailSubscribers: allSubscribers.filter(e => new Date(e.subscribedAt) > since),
    latestActivity,
  };
}

async function getUsageStats(since: Date): Promise<UsageStats> {
  const allGrades = await storage.getAllWebsiteGrades();
  const allScans = await storage.getAllDiagnosticScans();
  const allSessions = await storage.getChatSessions();
  const totalGraderScans = await storage.getWebsiteGradesCount("grader");
  const totalVibe2aScans = await storage.getWebsiteGradesCount("vibe2a");
  const totalScans = await storage.getDiagnosticScansCount();
  const totalSessions = await storage.getChatSessionsCount();
  const apiAnalytics = await getApiAnalyticsStats(since);
  const recentGrades = allGrades.filter(g => new Date(g.createdAt) > since);
  const latestActivity: ReportActivity[] = [];
  const latestGrade = allGrades[0];
  if (latestGrade) {
    latestActivity.push({
      category: latestGrade.source === 'vibe2a' ? 'Vibe2A scan' : 'Grader scan',
      details: `${latestGrade.url} · Score ${latestGrade.overallScore ?? 'not recorded'}`,
      occurredAt: new Date(latestGrade.createdAt),
    });
  }
  const latestDiagnostic = allScans[0];
  if (latestDiagnostic) {
    latestActivity.push({
      category: 'Diagnostic scan',
      details: latestDiagnostic.platform || 'Device diagnostic',
      occurredAt: new Date(latestDiagnostic.scannedAt),
    });
  }
  const latestChatSession = allSessions[0];
  if (latestChatSession?.lastMessageAt) {
    latestActivity.push({
      category: 'Chat session',
      details: `${latestChatSession.messageCount} messages · last message from ${latestChatSession.lastMessageRole || 'unknown'}${latestChatSession.lastMessageContent ? `: ${latestChatSession.lastMessageContent}` : ''}`,
      occurredAt: new Date(latestChatSession.lastMessageAt),
    });
  }

  return {
    graderScans: {
      total: totalGraderScans,
      recent: recentGrades.filter(g => (g.source ?? "grader") === "grader"),
    },
    vibe2aScans: {
      total: totalVibe2aScans,
      recent: recentGrades.filter(g => g.source === "vibe2a"),
    },
    diagnosticScans: {
      total: totalScans,
      recent: allScans.filter(s => new Date(s.scannedAt) > since),
    },
    chatSessions: {
      total: totalSessions,
      recent: allSessions.filter(s => s.lastMessageAt && new Date(s.lastMessageAt) > since),
      awaitingReply: allSessions.filter(s => isChatAwaitingReply(s.lastMessageRole) && s.lastMessageAt),
    },
    apiAnalytics,
    latestActivity,
  };
}

async function getTotalMetrics() {
  const [contacts, chatLeads, serviceLeads, subscribers, diagnostics, chatSessions] = await Promise.all([
    storage.getContactSubmissionsCount(),
    storage.getChatLeadsCount(),
    storage.getServiceLeadsCount(),
    storage.getEmailSubscribersCount(),
    storage.getDiagnosticScansCount(),
    storage.getChatSessionsCount(),
  ]);

  return { contacts, chatLeads, serviceLeads, subscribers, diagnostics, chatSessions };
}

function formatAge(date: Date, now: Date): string {
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

function ageColor(date: Date, now: Date): string {
  const diffMs = now.getTime() - date.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  return diffHours < 1 ? '#22d3ee' : '#64748b';
}

function escapeHtml(value: string | null | undefined): string {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

export function isChatAwaitingReply(lastMessageRole: string | null | undefined): boolean {
  return lastMessageRole === 'user';
}

function generateLeadReportHtml(
  data: LeadReportData, 
  usageStats: UsageStats,
  totalMetrics: Awaited<ReturnType<typeof getTotalMetrics>>,
  since: Date
): string {
  const now = new Date();
  const periodStart = format(since, 'MMM d, yyyy h:mm a');
  const periodEnd = format(now, 'MMM d, yyyy h:mm a');

  const totalNewLeads = 
    data.contactSubmissions.length + 
    data.chatLeads.length + 
    data.serviceLeads.length + 
    data.emailSubscribers.length;
  const recentActivityCount =
    totalNewLeads +
    usageStats.graderScans.recent.length +
    usageStats.vibe2aScans.recent.length +
    usageStats.diagnosticScans.recent.length +
    usageStats.chatSessions.recent.length;
  const latestActivityRows = [...data.latestActivity, ...usageStats.latestActivity]
    .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
    .slice(0, 8)
    .map((activity) => `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #22d3ee; white-space: nowrap;">${escapeHtml(activity.category)}</td>
        <td style="padding: 12px; color: #cbd5e1; word-break: break-word;">${escapeHtml(activity.details.slice(0, 220))}${activity.details.length > 220 ? '…' : ''}</td>
        <td style="padding: 12px; color: #94a3b8; font-size: 12px; white-space: nowrap;">${format(activity.occurredAt, 'MMM d, yyyy h:mm a')} · ${formatAge(activity.occurredAt, now)}</td>
      </tr>
    `).join('');
  const awaitingReplyRows = usageStats.chatSessions.awaitingReply
    .slice(0, 10)
    .map((session) => `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #22d3ee; font-family: monospace; font-size: 12px;">${escapeHtml(session.sessionId.slice(0, 12))}…</td>
        <td style="padding: 12px; color: #cbd5e1; word-break: break-word;">${escapeHtml((session.lastMessageContent || 'Visitor message').slice(0, 240))}${(session.lastMessageContent || '').length > 240 ? '…' : ''}</td>
        <td style="padding: 12px; color: #fbbf24; font-size: 12px; white-space: nowrap;">${session.lastMessageAt ? `${format(new Date(session.lastMessageAt), 'MMM d, yyyy h:mm a')} · ${formatAge(new Date(session.lastMessageAt), now)}` : 'Time unavailable'}</td>
      </tr>
    `).join('');

  let contactRows = '';
  for (const contact of data.contactSubmissions.slice(0, 20)) {
    const contactDate = new Date(contact.createdAt);
    const contactAge = formatAge(contactDate, now);
    const contactAgeColor = ageColor(contactDate, now);
    const safeName = escapeHtml(contact.name);
    const safeEmail = escapeHtml(contact.email);
    const safeCompany = escapeHtml(contact.company) || '-';
    contactRows += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #cbd5e1;">${safeName}</td>
        <td style="padding: 12px; color: #22d3ee;"><a href="mailto:${safeEmail}" style="color: #22d3ee;">${safeEmail}</a></td>
        <td style="padding: 12px; color: #94a3b8;">${safeCompany}</td>
        <td style="padding: 12px; color: #64748b; font-size: 12px;">${format(contactDate, 'MMM d, h:mm a')} · <span style="color: ${contactAgeColor};">${contactAge}</span></td>
      </tr>
    `;
  }

  let chatLeadRows = '';
  for (const lead of data.chatLeads.slice(0, 20)) {
    const chatDate = new Date(lead.createdAt);
    const chatAge = formatAge(chatDate, now);
    const chatAgeColor = ageColor(chatDate, now);
    const safeName = escapeHtml(lead.name) || '-';
    const safeContactMethod = escapeHtml(lead.contactMethod);
    const safeContactValue = escapeHtml(lead.contactValue);
    const rawInquiry = lead.inquiry || '';
    const safeInquiry = escapeHtml(rawInquiry.slice(0, 50)) + (rawInquiry.length > 50 ? '...' : '');
    chatLeadRows += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #cbd5e1;">${safeName}</td>
        <td style="padding: 12px; color: #22d3ee;">${safeContactMethod}: ${safeContactValue}</td>
        <td style="padding: 12px; color: #94a3b8;">${safeInquiry}</td>
        <td style="padding: 12px; color: #64748b; font-size: 12px;">${format(chatDate, 'MMM d, h:mm a')} · <span style="color: ${chatAgeColor};">${chatAge}</span></td>
      </tr>
    `;
  }

  let serviceLeadRows = '';
  for (const lead of data.serviceLeads.slice(0, 20)) {
    const rawServices = lead.serviceInterests?.map(s => escapeHtml(s)).join(', ') || '-';
    const serviceDate = new Date(lead.createdAt);
    const serviceAge = formatAge(serviceDate, now);
    const serviceAgeColor = ageColor(serviceDate, now);
    const safeBusinessName = escapeHtml(lead.businessName) || '-';
    const safeEmail = escapeHtml(lead.email);
    serviceLeadRows += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #cbd5e1;">${safeBusinessName}</td>
        <td style="padding: 12px; color: #22d3ee;"><a href="mailto:${safeEmail}" style="color: #22d3ee;">${safeEmail}</a></td>
        <td style="padding: 12px; color: #94a3b8;">${rawServices}</td>
        <td style="padding: 12px; color: #64748b; font-size: 12px;">${format(serviceDate, 'MMM d, h:mm a')} · <span style="color: ${serviceAgeColor};">${serviceAge}</span></td>
      </tr>
    `;
  }

  let subscriberRows = '';
  for (const sub of data.emailSubscribers.slice(0, 20)) {
    const subDate = new Date(sub.subscribedAt);
    const subAge = formatAge(subDate, now);
    const subAgeColor = ageColor(subDate, now);
    const safeEmail = escapeHtml(sub.email);
    subscriberRows += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #22d3ee;"><a href="mailto:${safeEmail}" style="color: #22d3ee;">${safeEmail}</a></td>
        <td style="padding: 12px; color: #64748b; font-size: 12px;">${format(subDate, 'MMM d, h:mm a')} · <span style="color: ${subAgeColor};">${subAge}</span></td>
      </tr>
    `;
  }

  let graderRows = '';
  for (const grade of [...usageStats.graderScans.recent, ...usageStats.vibe2aScans.recent]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)) {
    const gradeDate = new Date(grade.createdAt);
    const gradeAge = formatAge(gradeDate, now);
    const gradeAgeColor = ageColor(gradeDate, now);
    const safeUrl = escapeHtml(grade.url);
    graderRows += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #22d3ee;">${safeUrl}</td>
        <td style="padding: 12px; color: #cbd5e1;">${grade.overallScore || '-'}</td>
        <td style="padding: 12px; color: #64748b; font-size: 12px;">${format(gradeDate, 'MMM d, h:mm a')} · <span style="color: ${gradeAgeColor};">${gradeAge}</span></td>
      </tr>
    `;
  }

  let chatSessionRows = '';
  for (const session of usageStats.chatSessions.recent.slice(0, 10)) {
    const lastMsg = session.lastMessageAt ? format(new Date(session.lastMessageAt), 'MMM d, h:mm a') : '-';
    const safeSessionId = escapeHtml(session.sessionId.slice(0, 12));
    chatSessionRows += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
        <td style="padding: 12px; color: #22d3ee; font-family: monospace; font-size: 11px;">${safeSessionId}...</td>
        <td style="padding: 12px; color: #cbd5e1;">${session.messageCount}</td>
        <td style="padding: 12px; color: ${session.hasLead ? '#10b981' : '#64748b'};">${session.hasLead ? 'Yes' : 'No'}</td>
        <td style="padding: 12px; color: #64748b; font-size: 12px;">${lastMsg}</td>
      </tr>
    `;
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0a0a0f; color: #ffffff; margin: 0; padding: 40px 20px;">
      <div style="max-width: 800px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px;">
        
        <div style="text-align: center; margin-bottom: 32px;">
          <span style="display: inline-block; background: ${process.env.NODE_ENV === 'production' ? '#10b981' : '#f59e0b'}; color: #000; font-size: 11px; font-weight: bold; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; text-transform: uppercase;">${process.env.NODE_ENV === 'production' ? 'PROD' : 'DEV'}</span>
          <h1 style="color: #22d3ee; font-size: 28px; margin: 0 0 8px 0;">TriFused Analytics Report</h1>
          <p style="color: #94a3b8; margin: 0;">${periodStart} → ${periodEnd}</p>
        </div>

        <!-- New Leads Summary -->
        <div style="background: rgba(34, 211, 238, 0.1); border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 12px; padding: 24px; margin-bottom: 32px; text-align: center;">
          <p style="color: #94a3b8; margin: 0 0 8px 0; font-size: 14px;">New Leads This Period</p>
          <p style="color: #22d3ee; font-size: 48px; font-weight: bold; margin: 0;">${totalNewLeads}</p>
        </div>

        <!-- Lead Metrics Grid -->
        <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
          📊 Lead Metrics (New / Total)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px;">
          <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">Contact Forms</p>
            <p style="color: #ffffff; font-size: 24px; font-weight: bold; margin: 0;">${data.contactSubmissions.length} <span style="color: #64748b; font-size: 14px;">/ ${totalMetrics.contacts}</span></p>
          </div>
          <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">Chat Leads</p>
            <p style="color: #ffffff; font-size: 24px; font-weight: bold; margin: 0;">${data.chatLeads.length} <span style="color: #64748b; font-size: 14px;">/ ${totalMetrics.chatLeads}</span></p>
          </div>
          <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">Service Leads</p>
            <p style="color: #ffffff; font-size: 24px; font-weight: bold; margin: 0;">${data.serviceLeads.length} <span style="color: #64748b; font-size: 14px;">/ ${totalMetrics.serviceLeads}</span></p>
          </div>
          <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">Subscribers</p>
            <p style="color: #ffffff; font-size: 24px; font-weight: bold; margin: 0;">${data.emailSubscribers.length} <span style="color: #64748b; font-size: 14px;">/ ${totalMetrics.subscribers}</span></p>
          </div>
        </div>

        <!-- Usage Stats Grid -->
        <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
          📈 Platform Usage (New / Total)
        </h2>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px;">
          <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">🔍 Grader Scans</p>
            <p style="color: #10b981; font-size: 32px; font-weight: bold; margin: 0;">${usageStats.graderScans.recent.length} <span style="color: #64748b; font-size: 14px;">/ ${usageStats.graderScans.total}</span></p>
          </div>
          <div style="background: rgba(6, 182, 212, 0.1); border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">✨ Vibe2A Scans</p>
            <p style="color: #06b6d4; font-size: 32px; font-weight: bold; margin: 0;">${usageStats.vibe2aScans.recent.length} <span style="color: #64748b; font-size: 14px;">/ ${usageStats.vibe2aScans.total}</span></p>
          </div>
          <div style="background: rgba(139, 92, 246, 0.1); border: 1px solid rgba(139, 92, 246, 0.3); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">🖥️ Diagnostic Scans</p>
            <p style="color: #8b5cf6; font-size: 32px; font-weight: bold; margin: 0;">${usageStats.diagnosticScans.recent.length} <span style="color: #64748b; font-size: 14px;">/ ${totalMetrics.diagnostics}</span></p>
          </div>
          <div style="background: rgba(249, 115, 22, 0.1); border: 1px solid rgba(249, 115, 22, 0.3); border-radius: 8px; padding: 16px; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">💬 Chat Sessions</p>
            <p style="color: #f97316; font-size: 32px; font-weight: bold; margin: 0;">${usageStats.chatSessions.recent.length} <span style="color: #64748b; font-size: 14px;">/ ${totalMetrics.chatSessions}</span></p>
          </div>
        </div>

        ${renderApiAnalyticsSection(usageStats.apiAnalytics)}

        ${data.contactSubmissions.length > 0 ? `
        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            📧 Contact Form Submissions (${data.contactSubmissions.length})
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 2px solid rgba(34, 211, 238, 0.3);">
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Name</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Email</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Company</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Time</th>
              </tr>
            </thead>
            <tbody>
              ${contactRows}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${data.chatLeads.length > 0 ? `
        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            💬 Chat Leads (${data.chatLeads.length})
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 2px solid rgba(34, 211, 238, 0.3);">
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Name</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Contact</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Inquiry</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Time</th>
              </tr>
            </thead>
            <tbody>
              ${chatLeadRows}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${data.serviceLeads.length > 0 ? `
        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            🎯 Service Interest Leads (${data.serviceLeads.length})
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 2px solid rgba(34, 211, 238, 0.3);">
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Business</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Email</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Services</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Time</th>
              </tr>
            </thead>
            <tbody>
              ${serviceLeadRows}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${data.emailSubscribers.length > 0 ? `
        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            📬 New Email Subscribers (${data.emailSubscribers.length})
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 2px solid rgba(34, 211, 238, 0.3);">
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Email</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Subscribed</th>
              </tr>
            </thead>
            <tbody>
              ${subscriberRows}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${usageStats.graderScans.recent.length + usageStats.vibe2aScans.recent.length > 0 ? `
        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            🔍 Recent Website Scans (${usageStats.graderScans.recent.length + usageStats.vibe2aScans.recent.length})
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 2px solid rgba(16, 185, 129, 0.3);">
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">URL</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Score</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Time</th>
              </tr>
            </thead>
            <tbody>
              ${graderRows}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${usageStats.chatSessions.recent.length > 0 ? `
        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            💬 Recent Chat Sessions (${usageStats.chatSessions.recent.length})
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 2px solid rgba(249, 115, 22, 0.3);">
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Session ID</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Messages</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Lead?</th>
                <th style="padding: 12px; text-align: left; color: #94a3b8; font-size: 12px;">Last Activity</th>
              </tr>
            </thead>
            <tbody>
              ${chatSessionRows}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${recentActivityCount === 0 ? `
        <div style="background: rgba(34, 211, 238, 0.08); border: 1px solid rgba(34, 211, 238, 0.2); border-radius: 10px; padding: 20px; margin: 0 0 24px;">
          <p style="font-size: 17px; font-weight: 600; color: #e2e8f0; margin: 0 0 8px;">A quiet reporting period</p>
          <p style="font-size: 14px; line-height: 1.6; color: #94a3b8; margin: 0;">No new leads, scans, or chat activity were recorded between ${periodStart} and ${periodEnd}. The all-time totals above remain available, and the latest saved activity is listed below.</p>
        </div>
        ` : ''}

        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            Latest recorded activity
          </h2>
          <p style="color: #94a3b8; font-size: 13px; line-height: 1.5; margin: 0 0 12px;">Most recent saved item in each category, including activity before this report window.</p>
          ${latestActivityRows ? `
          <table style="width: 100%; border-collapse: collapse;">
            <thead><tr style="border-bottom: 2px solid rgba(34, 211, 238, 0.3);">
              <th style="padding: 10px 12px; text-align: left; color: #94a3b8; font-size: 12px;">Type</th>
              <th style="padding: 10px 12px; text-align: left; color: #94a3b8; font-size: 12px;">Details</th>
              <th style="padding: 10px 12px; text-align: left; color: #94a3b8; font-size: 12px;">When</th>
            </tr></thead>
            <tbody>${latestActivityRows}</tbody>
          </table>` : '<p style="color: #94a3b8; padding: 12px 0;">No historical activity has been recorded yet.</p>'}
        </div>

        <div style="margin-bottom: 32px;">
          <h2 style="color: #ffffff; font-size: 18px; margin-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
            Chat sessions awaiting a reply (${usageStats.chatSessions.awaitingReply.length})
          </h2>
          <p style="color: #94a3b8; font-size: 13px; line-height: 1.5; margin: 0 0 12px;">These sessions end with a visitor message and have no later saved assistant reply. Contact-form and service-lead reply status is not currently tracked.</p>
          ${awaitingReplyRows ? `
          <table style="width: 100%; border-collapse: collapse;">
            <thead><tr style="border-bottom: 2px solid rgba(251, 191, 36, 0.3);">
              <th style="padding: 10px 12px; text-align: left; color: #94a3b8; font-size: 12px;">Session</th>
              <th style="padding: 10px 12px; text-align: left; color: #94a3b8; font-size: 12px;">Last visitor message</th>
              <th style="padding: 10px 12px; text-align: left; color: #94a3b8; font-size: 12px;">When</th>
            </tr></thead>
            <tbody>${awaitingReplyRows}</tbody>
          </table>` : '<p style="color: #94a3b8; padding: 12px 0;">No saved chat sessions currently appear to be awaiting an assistant reply.</p>'}
        </div>

        <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 32px 0;">
        
        <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
          This is an automated report from TriFused. Reports are sent every ${REPORT_INTERVAL_MINUTES} minutes.<br>
          &copy; ${new Date().getFullYear()} TriFused. All rights reserved.
        </p>
      </div>
    </body>
    </html>
  `;
}

async function sendLeadReport() {
  try {
    // On first run, only look back INITIAL_LOOKBACK_MINUTES instead of all historical data
    const sinceCutoff = lastReportSentAt || subMinutes(new Date(), INITIAL_LOOKBACK_MINUTES);
    
    const [data, usageStats, totalMetrics] = await Promise.all([
      getLeadsSince(sinceCutoff),
      getUsageStats(sinceCutoff),
      getTotalMetrics(),
    ]);
    
    const html = generateLeadReportHtml(data, usageStats, totalMetrics, sinceCutoff);
    
    const totalNewLeads = 
      data.contactSubmissions.length + 
      data.chatLeads.length + 
      data.serviceLeads.length + 
      data.emailSubscribers.length;
    const recentGraderScans = usageStats.graderScans.recent.length;
    const recentVibe2aScans = usageStats.vibe2aScans.recent.length;
    const recentWebsiteScans = recentGraderScans + recentVibe2aScans;

    const totalActivity = totalNewLeads + recentWebsiteScans + usageStats.diagnosticScans.recent.length + usageStats.chatSessions.recent.length;

    const envPrefix = process.env.NODE_ENV === 'production' ? '[PROD]' : '[DEV]';
    const subject = totalActivity > 0 
      ? `${envPrefix} TriFused Analytics: ${totalNewLeads} Leads, ${recentGraderScans} Grader, ${recentVibe2aScans} Vibe2A, ${usageStats.chatSessions.recent.length} Chats`
      : `${envPrefix} TriFused Analytics: Quiet Period — Latest Activity Inside`;

    // Send to all recipients
    const sendPromises = REPORT_RECIPIENTS.map(recipient => 
      sendAndLogEmail({
        to: recipient,
        subject,
        html,
        emailType: 'lead_report',
        metadata: {
          contactSubmissions: data.contactSubmissions.length,
          chatLeads: data.chatLeads.length,
          serviceLeads: data.serviceLeads.length,
          emailSubscribers: data.emailSubscribers.length,
          websiteGrades: recentWebsiteScans,
          graderScans: recentGraderScans,
          vibe2aScans: recentVibe2aScans,
          diagnosticScans: usageStats.diagnosticScans.recent.length,
          periodStart: sinceCutoff.toISOString(),
          periodEnd: new Date().toISOString(),
        },
      })
    );

    const results = await Promise.all(sendPromises);
    const allSuccessful = results.every(r => r.success);

    if (allSuccessful) {
      console.log(`[LeadReport] Report sent successfully to ${REPORT_RECIPIENTS.join(', ')} (${totalNewLeads} leads, ${recentGraderScans} grader scans, ${recentVibe2aScans} Vibe2A scans, ${usageStats.diagnosticScans.recent.length} diagnostic scans)`);
      lastReportSentAt = new Date();
      // Update last sent timestamp in database
      await storage.updateReportSettingsLastSent(SETTING_KEY);
    } else {
      const failedRecipients = REPORT_RECIPIENTS.filter((_, i) => !results[i].success);
      console.error('[LeadReport] Failed to send report to:', failedRecipients.join(', '));
      // Still update timestamp if at least one succeeded to avoid duplicate sends
      if (results.some(r => r.success)) {
        lastReportSentAt = new Date();
        await storage.updateReportSettingsLastSent(SETTING_KEY);
      }
    }
  } catch (error) {
    console.error('[LeadReport] Error generating/sending report:', error);
  }
}

let schedulerInterval: NodeJS.Timeout | null = null;

export async function startLeadReportScheduler() {
  if (schedulerInterval) {
    console.log('[LeadReport] Scheduler already running');
    return;
  }

  // Load settings from database first
  await loadSettingsFromDatabase();

  console.log(`[LeadReport] Starting scheduler - reports will be sent every ${REPORT_INTERVAL_MINUTES} minutes to ${REPORT_RECIPIENTS.join(', ')}`);
  
  // Send first report after 1 minute to allow system to fully initialize
  setTimeout(() => {
    sendLeadReport();
  }, 60 * 1000);

  // Then send at configured interval
  schedulerInterval = setInterval(() => {
    sendLeadReport();
  }, REPORT_INTERVAL_MINUTES * 60 * 1000);
}

export function stopLeadReportScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    console.log('[LeadReport] Scheduler stopped');
  }
}

// Update settings dynamically (can be called from admin API) - persists to database
export async function updateReportSettings(options: {
  recipients?: string[];
  intervalMinutes?: number;
  updatedBy?: string;
}) {
  if (options.recipients) {
    REPORT_RECIPIENTS = options.recipients;
  }
  if (options.intervalMinutes && options.intervalMinutes >= 1) {
    REPORT_INTERVAL_MINUTES = options.intervalMinutes;
    INITIAL_LOOKBACK_MINUTES = options.intervalMinutes;
  }
  
  // IMPORTANT: Persist to database FIRST before restarting scheduler
  // so the new settings are loaded when scheduler restarts
  await storage.upsertReportSettings(SETTING_KEY, {
    recipients: REPORT_RECIPIENTS.join(', '),
    intervalMinutes: REPORT_INTERVAL_MINUTES,
    isActive: 1,
    updatedBy: options.updatedBy,
  });
  
  console.log(`[LeadReport] Settings updated and persisted: interval=${REPORT_INTERVAL_MINUTES}min, recipients=${REPORT_RECIPIENTS.join(', ')}`);
  
  // Restart the scheduler with new interval AFTER saving to database
  if (options.intervalMinutes && options.intervalMinutes >= 1 && schedulerInterval) {
    stopLeadReportScheduler();
    await startLeadReportScheduler();
  }
}

export function getReportSettings() {
  return {
    recipients: REPORT_RECIPIENTS,
    intervalMinutes: REPORT_INTERVAL_MINUTES,
  };
}

// Export for manual trigger from admin
export { sendLeadReport };
