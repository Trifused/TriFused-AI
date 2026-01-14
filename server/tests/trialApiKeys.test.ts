import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { apiService } from '../apiService';
import { storage } from '../storage';
import { db } from '../../db';
import { users, apiKeys, apiQuotas } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const BASE_URL = 'http://localhost:5000';

let testCounter = 0;
function getUniqueEmail() {
  return `trial-test-${Date.now()}-${++testCounter}@example.com`;
}

function getUniqueIP() {
  return `10.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${++testCounter}`;
}

async function makeTrialKeyRequest(email: string, ip?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (ip) {
    headers['X-Forwarded-For'] = ip;
  }
  
  const response = await fetch(`${BASE_URL}/api/keys/trial`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email }),
  });
  
  return {
    status: response.status,
    data: await response.json(),
  };
}

async function cleanupUser(email: string) {
  const user = await storage.getUserByEmail(email);
  if (user) {
    await db.delete(apiQuotas).where(eq(apiQuotas.userId, user.id));
    await db.delete(apiKeys).where(eq(apiKeys.userId, user.id));
    await db.delete(users).where(eq(users.id, user.id));
  }
}

describe('Trial API Key Generation - POST /api/keys/trial', () => {
  const createdEmails: string[] = [];

  afterAll(async () => {
    for (const email of createdEmails) {
      await cleanupUser(email);
    }
  });

  describe('Successful Key Generation', () => {
    it('should generate a trial API key for a new email', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);

      expect(result.status).toBe(200);
      expect(result.data.success).toBe(true);
      expect(result.data.apiKey).toBeDefined();
      expect(result.data.apiKey).toMatch(/^tf_/);
      expect(result.data.quota.total).toBe(10);
      expect(result.data.quota.remaining).toBe(10);
    });

    it('should create a user account with authProvider "trial"', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);
      expect(result.status).toBe(200);

      const user = await storage.getUserByEmail(email);
      expect(user).toBeDefined();
      expect(user?.authProvider).toBe('trial');
      expect(user?.role).toBe('guest');
    });

    it('should add 10 free scans to the user quota', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);
      expect(result.status).toBe(200);

      const user = await storage.getUserByEmail(email);
      expect(user).toBeDefined();

      const quota = await apiService.getUserQuota(user!.id);
      expect(quota.totalCalls).toBe(10);
      expect(quota.subscriptionCalls).toBe(10);
      expect(quota.usedCalls).toBe(0);
      expect(quota.remaining).toBe(10);
    });

    it('should return API key in correct format (tf_ prefix with hex)', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);
      expect(result.status).toBe(200);
      expect(result.data.apiKey).toMatch(/^tf_[a-f0-9]{64}$/);
    });

    it('should create key with name "Trial API Key"', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);
      expect(result.status).toBe(200);

      const user = await storage.getUserByEmail(email);
      const keys = await apiService.getApiKeysByUser(user!.id);
      
      const trialKey = keys.find(k => k.name === 'Trial API Key');
      expect(trialKey).toBeDefined();
      expect(trialKey?.isActive).toBe(1);
    });

    it('should set 30-day expiry on the key', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);
      expect(result.status).toBe(200);
      expect(result.data.expiresAt).toBeDefined();

      const expiresAt = new Date(result.data.expiresAt);
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
      
      const daysUntilExpiry = (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      expect(daysUntilExpiry).toBeGreaterThan(29);
      expect(daysUntilExpiry).toBeLessThan(31);
    });
  });

  describe('Email Validation', () => {
    it('should reject invalid email format', async () => {
      const result = await makeTrialKeyRequest('not-an-email', getUniqueIP());

      expect(result.status).toBe(400);
      expect(result.data.error).toBe('Invalid email format');
    });

    it('should reject empty email', async () => {
      const response = await fetch(`${BASE_URL}/api/keys/trial`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Forwarded-For': getUniqueIP(),
        },
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Email is required');
    });
  });

  describe('Rate Limiting', () => {
    it('should prevent second trial key request for same email', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const firstResult = await makeTrialKeyRequest(email, ip);
      expect(firstResult.status).toBe(200);

      const secondResult = await makeTrialKeyRequest(email, getUniqueIP());
      expect(secondResult.status).toBe(429);
      expect(secondResult.data.error).toContain('Trial key limit');
    });

    it('should include retryAfter in rate limit response', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      await makeTrialKeyRequest(email, ip);
      const secondResult = await makeTrialKeyRequest(email, getUniqueIP());
      
      expect(secondResult.status).toBe(429);
      expect(secondResult.data.retryAfter).toBeDefined();
      expect(secondResult.data.retryAfter).toBeGreaterThan(0);
    });
  });

  describe('API Key Validation', () => {
    it('should generate a valid API key that passes validation', async () => {
      const email = getUniqueEmail();
      const ip = getUniqueIP();
      createdEmails.push(email);

      const result = await makeTrialKeyRequest(email, ip);
      expect(result.status).toBe(200);

      const validated = await apiService.validateApiKey(result.data.apiKey);
      expect(validated).toBeDefined();
      expect(validated?.name).toBe('Trial API Key');
    });
  });
});
