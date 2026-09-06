import { google } from 'googleapis';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';

async function getAccessToken(): Promise<string> {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken || !hostname) {
    throw new Error('Google Calendar not connected');
  }

  const response = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-calendar',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  );

  if (!response.ok) {
    throw new Error('Google Calendar not connected');
  }

  const data = await response.json();
  const connectionSettings = data.items?.[0];
  const accessToken = connectionSettings?.settings?.access_token || connectionSettings?.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Calendar not connected');
  }
  return accessToken;
}

export async function getUncachableGoogleCalendarClient() {
  const accessToken = await getAccessToken();
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });
  return google.calendar({ version: 'v3', auth: oauth2Client });
}

export interface NormalizedCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: string;
  end: string;
  isAllDay: boolean;
  htmlLink?: string;
}

export async function getCalendarEvents(maxResults: number = 10): Promise<NormalizedCalendarEvent[]> {
  const calendar = await getUncachableGoogleCalendarClient();
  const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin: new Date().toISOString(),
    maxResults,
    singleEvents: true,
    orderBy: 'startTime',
  });
  
  const events = response.data.items || [];
  return events.map(event => ({
    id: event.id || '',
    summary: event.summary || 'No title',
    description: event.description || undefined,
    start: event.start?.dateTime || event.start?.date || '',
    end: event.end?.dateTime || event.end?.date || '',
    isAllDay: !event.start?.dateTime,
    htmlLink: event.htmlLink || undefined,
  }));
}

export async function isCalendarConnected(): Promise<boolean> {
  try {
    await getAccessToken();
    return true;
  } catch {
    return false;
  }
}

export interface FreeBusySlot {
  start: string;
  end: string;
}

export interface AvailableSlot {
  start: string;
  end: string;
  formatted: string;
}

export async function getFreeBusy(
  startDate: Date,
  endDate: Date
): Promise<FreeBusySlot[]> {
  const calendar = await getUncachableGoogleCalendarClient();
  
  const response = await calendar.freebusy.query({
    requestBody: {
      timeMin: startDate.toISOString(),
      timeMax: endDate.toISOString(),
      items: [{ id: 'primary' }],
    },
  });

  const busySlots = response.data.calendars?.primary?.busy || [];
  return busySlots.map(slot => ({
    start: slot.start || '',
    end: slot.end || '',
  }));
}

function padZero(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export async function getAvailableSlots(
  dateStr: string,
  durationMinutes: number = 30,
  workdayStart: number = 9,
  workdayEnd: number = 17,
  timezone: string = 'America/New_York'
): Promise<AvailableSlot[]> {
  const startTimeStr = `${dateStr}T${padZero(workdayStart)}:00:00`;
  const endTimeStr = `${dateStr}T${padZero(workdayEnd)}:00:00`;
  
  const startOfDayUtc = fromZonedTime(startTimeStr, timezone);
  const endOfDayUtc = fromZonedTime(endTimeStr, timezone);
  
  const busySlots = await getFreeBusy(startOfDayUtc, endOfDayUtc);
  
  const availableSlots: AvailableSlot[] = [];
  let currentTime = new Date(startOfDayUtc);
  const now = new Date();
  
  while (currentTime < endOfDayUtc) {
    const slotEnd = new Date(currentTime.getTime() + durationMinutes * 60 * 1000);
    
    if (slotEnd > endOfDayUtc) break;
    
    const isConflict = busySlots.some(busy => {
      const busyStart = new Date(busy.start);
      const busyEnd = new Date(busy.end);
      return (currentTime < busyEnd && slotEnd > busyStart);
    });
    
    if (!isConflict && currentTime > now) {
      const formattedTime = formatInTimeZone(
        currentTime,
        timezone,
        'h:mm a'
      );
      
      availableSlots.push({
        start: currentTime.toISOString(),
        end: slotEnd.toISOString(),
        formatted: formattedTime,
      });
    }
    
    currentTime = new Date(currentTime.getTime() + durationMinutes * 60 * 1000);
  }
  
  return availableSlots;
}

export interface CreateEventParams {
  summary: string;
  description?: string;
  startTime: string;
  endTime: string;
  attendeeEmail?: string;
  attendeeName?: string;
  timezone?: string;
}

export async function createCalendarEvent(params: CreateEventParams): Promise<NormalizedCalendarEvent> {
  const calendar = await getUncachableGoogleCalendarClient();
  const eventTimezone = params.timezone || 'America/New_York';
  
  const event: any = {
    summary: params.summary,
    description: params.description || '',
    start: {
      dateTime: params.startTime,
      timeZone: eventTimezone,
    },
    end: {
      dateTime: params.endTime,
      timeZone: eventTimezone,
    },
    conferenceData: {
      createRequest: {
        requestId: `booking-${Date.now()}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
  };
  
  if (params.attendeeEmail) {
    event.attendees = [{
      email: params.attendeeEmail,
      displayName: params.attendeeName || params.attendeeEmail,
    }];
  }
  
  const response = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: event,
    conferenceDataVersion: 1,
    sendUpdates: 'all',
  });
  
  const created = response.data;
  return {
    id: created.id || '',
    summary: created.summary || 'No title',
    description: created.description || undefined,
    start: created.start?.dateTime || created.start?.date || '',
    end: created.end?.dateTime || created.end?.date || '',
    isAllDay: !created.start?.dateTime,
    htmlLink: created.htmlLink || undefined,
  };
}
