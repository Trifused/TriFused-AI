import { db } from "@workspace/db";
import { eq, sql, desc, and } from "drizzle-orm";
import { apiKeys, apiQuotas, apiUsageLogs, apiCallPacks, apiTiers, type ApiTier } from "@workspace/db";
import crypto from "crypto";

class ApiService {
  private generateApiKey(): { key: string; hash: string; prefix: string } {
    const key = `tf_${crypto.randomBytes(32).toString('hex')}`;
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const prefix = key.substring(0, 12);
    return { key, hash, prefix };
  }

  async createApiKey(userId: string, name: string, expiresAt?: Date) {
    const { key, hash, prefix } = this.generateApiKey();
    
    const [apiKey] = await db.insert(apiKeys).values({
      userId,
      name,
      keyHash: hash,
      keyPrefix: prefix,
      expiresAt,
      isActive: 1,
    }).returning();

    return { ...apiKey, fullKey: key };
  }

  async getApiKeysByUser(userId: string) {
    return await db.select({
      id: apiKeys.id,
      name: apiKeys.name,
      keyPrefix: apiKeys.keyPrefix,
      lastUsedAt: apiKeys.lastUsedAt,
      expiresAt: apiKeys.expiresAt,
      isActive: apiKeys.isActive,
      createdAt: apiKeys.createdAt,
    }).from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .orderBy(desc(apiKeys.createdAt));
  }

  async getAllApiKeys() {
    return await db.select({
      id: apiKeys.id,
      userId: apiKeys.userId,
      name: apiKeys.name,
      keyPrefix: apiKeys.keyPrefix,
      lastUsedAt: apiKeys.lastUsedAt,
      expiresAt: apiKeys.expiresAt,
      isActive: apiKeys.isActive,
      createdAt: apiKeys.createdAt,
    }).from(apiKeys)
      .orderBy(desc(apiKeys.createdAt));
  }

  async getApiKeyById(keyId: string) {
    const [apiKey] = await db.select().from(apiKeys)
      .where(eq(apiKeys.id, keyId));
    return apiKey;
  }

  async validateApiKey(key: string) {
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const [apiKey] = await db.select().from(apiKeys)
      .where(and(
        eq(apiKeys.keyHash, hash),
        eq(apiKeys.isActive, 1)
      ));
    
    if (!apiKey) return null;
    
    if (apiKey.expiresAt && new Date(apiKey.expiresAt) < new Date()) {
      return null;
    }

    await db.update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, apiKey.id));

    return apiKey;
  }

  async revokeApiKey(keyId: string, userId: string) {
    const [updated] = await db.update(apiKeys)
      .set({ isActive: 0 })
      .where(and(
        eq(apiKeys.id, keyId),
        eq(apiKeys.userId, userId)
      ))
      .returning();
    return updated;
  }

  async deleteApiKey(keyId: string, userId: string) {
    await db.delete(apiKeys)
      .where(and(
        eq(apiKeys.id, keyId),
        eq(apiKeys.userId, userId)
      ));
  }

  async getOrCreateQuota(userId: string) {
    let [quota] = await db.select().from(apiQuotas)
      .where(eq(apiQuotas.userId, userId));
    
    if (!quota) {
      [quota] = await db.insert(apiQuotas).values({
        userId,
        totalCalls: 0,
        usedCalls: 0,
        subscriptionCalls: 0,
        packCalls: 0,
      }).returning();
    }
    
    return quota;
  }

  async getUserQuota(userId: string) {
    const quota = await this.getOrCreateQuota(userId);
    const remaining = quota.totalCalls - quota.usedCalls;
    return {
      ...quota,
      remaining: Math.max(0, remaining),
    };
  }

  async addSubscriptionCalls(userId: string, calls: number, resetDate?: Date) {
    const quota = await this.getOrCreateQuota(userId);
    
    await db.update(apiQuotas)
      .set({
        subscriptionCalls: quota.subscriptionCalls + calls,
        totalCalls: quota.totalCalls + calls,
        resetAt: resetDate || null,
        updatedAt: new Date(),
      })
      .where(eq(apiQuotas.userId, userId));
  }

  async addPackCalls(userId: string, calls: number, stripeSessionId?: string) {
    const quota = await this.getOrCreateQuota(userId);
    
    await db.insert(apiCallPacks).values({
      userId,
      packSize: calls,
      callsRemaining: calls,
      stripeSessionId,
    });

    await db.update(apiQuotas)
      .set({
        packCalls: quota.packCalls + calls,
        totalCalls: quota.totalCalls + calls,
        updatedAt: new Date(),
      })
      .where(eq(apiQuotas.userId, userId));
  }

  async consumeApiCall(userId: string, apiKeyId: string, endpoint: string, method: string, statusCode: number, responseTimeMs: number, ipAddress?: string, userAgent?: string, metadata?: { gradeId?: string; shareToken?: string; url?: string; score?: number }) {
    let result: { success: boolean; remaining: number } = { success: false, remaining: 0 };

    await this.getOrCreateQuota(userId);

    try {
      await db.transaction(async (tx) => {
        // Atomically decrement used_calls only when quota is available.
        // The WHERE condition ties the check and the update into one statement,
        // preventing concurrent requests from overrunning the limit.
        const updateResult = await tx.execute(sql`
          UPDATE api_quotas
          SET used_calls = used_calls + 1, updated_at = NOW()
          WHERE user_id = ${userId} AND total_calls > used_calls
          RETURNING user_id, total_calls, used_calls, subscription_calls, pack_calls
        `);

        if (updateResult.rows.length === 0) {
          throw new Error('QUOTA_EXCEEDED');
        }

        const updated = updateResult.rows[0] as {
          user_id: string;
          total_calls: number;
          used_calls: number;
          subscription_calls: number;
          pack_calls: number;
        };

        const remaining = updated.total_calls - updated.used_calls;

        // Determine whether this call came from a pack bucket.
        // subscription_calls - used_calls will be negative when the user
        // has spent past their subscription allowance and is drawing on packs.
        const subscriptionRemaining = updated.subscription_calls - updated.used_calls;
        if (subscriptionRemaining < 0) {
          const packUpdateResult = await tx.execute(sql`
            UPDATE api_call_packs
            SET calls_remaining = calls_remaining - 1
            WHERE id = (
              SELECT id FROM api_call_packs
              WHERE user_id = ${userId} AND calls_remaining > 0
              ORDER BY purchased_at ASC
              LIMIT 1
            ) AND calls_remaining > 0
            RETURNING id
          `);

          if (packUpdateResult.rows.length > 0) {
            await tx.execute(sql`
              UPDATE api_quotas
              SET pack_calls = GREATEST(0, pack_calls - 1), updated_at = NOW()
              WHERE user_id = ${userId}
            `);
          }
        }

        // Log the API call inside the transaction so it only lands when
        // the quota deduction succeeds.
        await tx.insert(apiUsageLogs).values({
          userId,
          apiKeyId,
          endpoint,
          method,
          statusCode,
          responseTimeMs,
          ipAddress,
          userAgent,
          metadata: metadata || null,
        });

        result = { success: true, remaining };
      });
    } catch (err: any) {
      if (err.message === 'QUOTA_EXCEEDED') {
        return { success: false, remaining: 0 };
      }
      throw err;
    }

    return result;
  }

  /**
   * Atomically reserve one API quota unit before performing any expensive work.
   * This prevents concurrent requests from triggering multiple unpaid scans.
   * Call logApiCall() afterward to record the outcome.
   * Returns { reserved: true } when a quota slot was secured, { reserved: false } when
   * the quota is exhausted.
   */
  async reserveApiCall(userId: string): Promise<{ reserved: boolean; remaining: number }> {
    await this.getOrCreateQuota(userId);

    const result = { reserved: false, remaining: 0 };

    try {
      await db.transaction(async (tx) => {
        const updateResult = await tx.execute(sql`
          UPDATE api_quotas
          SET used_calls = used_calls + 1, updated_at = NOW()
          WHERE user_id = ${userId} AND total_calls > used_calls
          RETURNING user_id, total_calls, used_calls, subscription_calls, pack_calls
        `);

        if (updateResult.rows.length === 0) {
          throw new Error('QUOTA_EXCEEDED');
        }

        const updated = updateResult.rows[0] as {
          user_id: string;
          total_calls: number;
          used_calls: number;
          subscription_calls: number;
          pack_calls: number;
        };

        const remaining = updated.total_calls - updated.used_calls;

        // Deduct from the oldest pack when the subscription allowance is spent.
        // A single UPDATE with a subquery ensures the pack decrement and the
        // guard condition (calls_remaining > 0) are evaluated atomically,
        // preventing counter drift under concurrency.
        const subscriptionRemaining = updated.subscription_calls - updated.used_calls;
        if (subscriptionRemaining < 0) {
          const packUpdateResult = await tx.execute(sql`
            UPDATE api_call_packs
            SET calls_remaining = calls_remaining - 1
            WHERE id = (
              SELECT id FROM api_call_packs
              WHERE user_id = ${userId} AND calls_remaining > 0
              ORDER BY purchased_at ASC
              LIMIT 1
            ) AND calls_remaining > 0
            RETURNING id
          `);

          if (packUpdateResult.rows.length > 0) {
            await tx.execute(sql`
              UPDATE api_quotas
              SET pack_calls = GREATEST(0, pack_calls - 1), updated_at = NOW()
              WHERE user_id = ${userId}
            `);
          }
        }

        result.reserved = true;
        result.remaining = remaining;
      });
    } catch (err: any) {
      if (err.message === 'QUOTA_EXCEEDED') {
        return { reserved: false, remaining: 0 };
      }
      throw err;
    }

    return result;
  }

  async logApiCall(
    endpoint: string,
    method: string,
    statusCode: number,
    responseTimeMs: number,
    userId?: string | null,
    apiKeyId?: string | null,
    ipAddress?: string,
    userAgent?: string,
    metadata?: Record<string, any> | null
  ) {
    try {
      await db.insert(apiUsageLogs).values({
        userId: userId || null,
        apiKeyId: apiKeyId || null,
        endpoint,
        method,
        statusCode,
        responseTimeMs,
        ipAddress,
        userAgent,
        metadata: metadata || null,
      });
    } catch (err) {
      console.error("Failed to log API call:", err);
    }
  }

  async getAllUsageLogs(limit: number = 100, offset: number = 0) {
    return await db.select().from(apiUsageLogs)
      .orderBy(desc(apiUsageLogs.calledAt))
      .limit(limit)
      .offset(offset);
  }

  async getAllUsageStats(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const summary = await db.execute(sql`
      SELECT 
        COUNT(*) as total_calls,
        COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as authenticated_calls,
        COUNT(CASE WHEN user_id IS NULL THEN 1 END) as anonymous_calls,
        COUNT(CASE WHEN status_code >= 200 AND status_code < 300 THEN 1 END) as success_calls,
        COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_calls,
        AVG(response_time_ms) as avg_response_time
      FROM api_usage_logs
      WHERE called_at >= ${startDate}
    `);

    const byEndpoint = await db.execute(sql`
      SELECT 
        endpoint,
        method,
        COUNT(*) as calls,
        AVG(response_time_ms) as avg_response_time,
        COUNT(CASE WHEN status_code >= 400 THEN 1 END) as errors
      FROM api_usage_logs
      WHERE called_at >= ${startDate}
      GROUP BY endpoint, method
      ORDER BY calls DESC
    `);

    const byDay = await db.execute(sql`
      SELECT 
        DATE(called_at) as date,
        COUNT(*) as calls,
        COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as authenticated,
        COUNT(CASE WHEN user_id IS NULL THEN 1 END) as anonymous
      FROM api_usage_logs
      WHERE called_at >= ${startDate}
      GROUP BY DATE(called_at)
      ORDER BY date ASC
    `);

    const byUser = await db.execute(sql`
      SELECT 
        COALESCE(u.first_name || ' ' || u.last_name, u.email, 'user-' || LEFT(l.user_id::text, 8)) as label,
        l.user_id,
        COUNT(*) as calls
      FROM api_usage_logs l
      LEFT JOIN users u ON u.id::text = l.user_id
      WHERE l.called_at >= ${startDate} AND l.user_id IS NOT NULL
      GROUP BY l.user_id, u.first_name, u.last_name, u.email
      ORDER BY calls DESC
      LIMIT 10
    `);

    const byHour = await db.execute(sql`
      SELECT 
        EXTRACT(HOUR FROM called_at) as hour,
        COUNT(*) as calls
      FROM api_usage_logs
      WHERE called_at >= ${startDate}
      GROUP BY EXTRACT(HOUR FROM called_at)
      ORDER BY hour ASC
    `);

    return {
      summary: summary.rows[0] || {},
      byEndpoint: byEndpoint.rows,
      byDay: byDay.rows,
      byUser: byUser.rows,
      byHour: byHour.rows,
    };
  }

  async getUsageStats(userId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const result = await db.execute(sql`
      SELECT 
        DATE(called_at) as date,
        COUNT(*) as calls,
        AVG(response_time_ms) as avg_response_time
      FROM api_usage_logs
      WHERE user_id = ${userId} AND called_at >= ${startDate}
      GROUP BY DATE(called_at)
      ORDER BY date DESC
    `);
    
    return result.rows;
  }

  async getRecentUsage(userId: string, limit: number = 50) {
    return await db.select().from(apiUsageLogs)
      .where(eq(apiUsageLogs.userId, userId))
      .orderBy(desc(apiUsageLogs.calledAt))
      .limit(limit);
  }

  async getCallPacks(userId: string) {
    return await db.select().from(apiCallPacks)
      .where(eq(apiCallPacks.userId, userId))
      .orderBy(desc(apiCallPacks.purchasedAt));
  }

  async addCallPack(userId: string, packSize: number, stripeSessionId: string) {
    const [pack] = await db.insert(apiCallPacks).values({
      userId,
      packSize,
      callsRemaining: packSize,
      stripeSessionId,
    }).returning();
    return pack;
  }

  async getUserDiscount(userId: string): Promise<number> {
    const result = await db.execute(sql`
      SELECT p.metadata->>'discount_percent' as discount
      FROM stripe.subscriptions s
      JOIN stripe.subscription_items si ON si.subscription = s.id
      JOIN stripe.prices pr ON si.price = pr.id
      JOIN stripe.products p ON pr.product = p.id
      JOIN users u ON u.stripe_customer_id = s.customer
      WHERE u.id = ${userId} 
        AND s.status IN ('active', 'trialing')
        AND p.metadata->>'discount_percent' IS NOT NULL
      ORDER BY (p.metadata->>'discount_percent')::int DESC
      LIMIT 1
    `);
    
    const row = result.rows[0] as any;
    return row?.discount ? parseInt(row.discount) : 0;
  }

  // Tier management methods
  async getAllTiers(): Promise<ApiTier[]> {
    return await db.select().from(apiTiers).orderBy(apiTiers.sortOrder);
  }

  async getTierByName(name: string): Promise<ApiTier | null> {
    const [tier] = await db.select().from(apiTiers).where(eq(apiTiers.name, name));
    return tier || null;
  }

  async getTierById(tierId: string): Promise<ApiTier | null> {
    const [tier] = await db.select().from(apiTiers).where(eq(apiTiers.id, tierId));
    return tier || null;
  }

  async getUserTier(userId: string): Promise<ApiTier | null> {
    const quota = await this.getOrCreateQuota(userId);
    if (!quota.tierId) {
      // Default to free tier
      return await this.getTierByName('free');
    }
    return await this.getTierById(quota.tierId);
  }

  async setUserTier(userId: string, tierName: string): Promise<void> {
    const tier = await this.getTierByName(tierName);
    if (!tier) throw new Error(`Tier ${tierName} not found`);
    
    await this.getOrCreateQuota(userId);
    
    await db.update(apiQuotas)
      .set({
        tierId: tier.id,
        subscriptionCalls: tier.monthlyLimit,
        totalCalls: tier.monthlyLimit,
        updatedAt: new Date(),
      })
      .where(eq(apiQuotas.userId, userId));
  }

  // Check and reset daily/monthly quotas
  async checkAndResetQuotas(userId: string): Promise<void> {
    const quota = await this.getOrCreateQuota(userId);
    const now = new Date();
    const updates: Record<string, any> = {};

    // Check daily reset (reset if last reset was on a different day)
    if (quota.lastDailyReset) {
      const lastDaily = new Date(quota.lastDailyReset);
      if (lastDaily.toDateString() !== now.toDateString()) {
        updates.dailyUsed = 0;
        updates.lastDailyReset = now;
      }
    }

    // Check monthly reset (reset if last reset was in a different month)
    if (quota.lastMonthlyReset) {
      const lastMonthly = new Date(quota.lastMonthlyReset);
      if (lastMonthly.getMonth() !== now.getMonth() || lastMonthly.getFullYear() !== now.getFullYear()) {
        updates.monthlyUsed = 0;
        updates.usedCalls = 0;
        updates.lastMonthlyReset = now;
      }
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = now;
      await db.update(apiQuotas).set(updates).where(eq(apiQuotas.userId, userId));
    }
  }

  // Get quota with tier info and remaining calls
  async getUserQuotaWithTier(userId: string): Promise<{
    quota: typeof apiQuotas.$inferSelect;
    tier: ApiTier | null;
    dailyRemaining: number;
    monthlyRemaining: number;
    canUseGtmetrix: boolean;
  }> {
    await this.checkAndResetQuotas(userId);
    const quota = await this.getOrCreateQuota(userId);
    const tier = await this.getUserTier(userId);

    const dailyLimit = tier?.dailyLimit || 5;
    const monthlyLimit = tier?.monthlyLimit || 50;

    return {
      quota,
      tier,
      dailyRemaining: Math.max(0, dailyLimit - (quota.dailyUsed || 0)),
      monthlyRemaining: Math.max(0, monthlyLimit - (quota.monthlyUsed || 0)),
      canUseGtmetrix: tier?.gtmetrixEnabled === 1,
    };
  }

  // Consume a scan with tier-based cost
  async consumeScan(userId: string, scanType: 'basic' | 'gtmetrix' = 'basic'): Promise<{
    success: boolean;
    error?: string;
    dailyRemaining: number;
    monthlyRemaining: number;
  }> {
    await this.checkAndResetQuotas(userId);
    const quota = await this.getOrCreateQuota(userId);
    const tier = await this.getUserTier(userId);

    const dailyLimit = tier?.dailyLimit || 5;
    const monthlyLimit = tier?.monthlyLimit || 50;
    const cost = scanType === 'gtmetrix' ? (tier?.gtmetrixCost || 3) : (tier?.basicScanCost || 1);

    // Check GTmetrix permission
    if (scanType === 'gtmetrix' && tier?.gtmetrixEnabled !== 1) {
      return {
        success: false,
        error: 'GTmetrix scans require Pro tier or higher',
        dailyRemaining: Math.max(0, dailyLimit - (quota.dailyUsed || 0)),
        monthlyRemaining: Math.max(0, monthlyLimit - (quota.monthlyUsed || 0)),
      };
    }

    // Check daily limit
    if ((quota.dailyUsed || 0) + cost > dailyLimit) {
      return {
        success: false,
        error: 'Daily scan limit reached',
        dailyRemaining: 0,
        monthlyRemaining: Math.max(0, monthlyLimit - (quota.monthlyUsed || 0)),
      };
    }

    // Check monthly limit
    if ((quota.monthlyUsed || 0) + cost > monthlyLimit) {
      return {
        success: false,
        error: 'Monthly scan limit reached',
        dailyRemaining: Math.max(0, dailyLimit - (quota.dailyUsed || 0)),
        monthlyRemaining: 0,
      };
    }

    // Deduct the cost
    await db.update(apiQuotas)
      .set({
        dailyUsed: (quota.dailyUsed || 0) + cost,
        monthlyUsed: (quota.monthlyUsed || 0) + cost,
        usedCalls: (quota.usedCalls || 0) + cost,
        updatedAt: new Date(),
      })
      .where(eq(apiQuotas.userId, userId));

    return {
      success: true,
      dailyRemaining: Math.max(0, dailyLimit - (quota.dailyUsed || 0) - cost),
      monthlyRemaining: Math.max(0, monthlyLimit - (quota.monthlyUsed || 0) - cost),
    };
  }
}

export const apiService = new ApiService();
