import { describe, it, expect } from 'vitest';
import { db } from '../../db';
import { users, userWebsites, userWebsiteScans, websiteGrades, magicLinkTokens } from '@shared/schema';
import { eq, desc } from 'drizzle-orm';
import { verifyMagicLink, sendMagicLink } from '../localAuth';

describe('Vibe2A Onboarding Flow - End to End', () => {
  const testWebsiteUrl = 'https://www.o4x4o.com';
  
  async function runOnboardingFlow(testNumber: number) {
    const uniqueEmail = `onboard-test-${Date.now()}-${testNumber}@example.com`;
    
    console.log(`\n=== Onboarding Test ${testNumber} ===`);
    console.log(`Email: ${uniqueEmail}`);
    
    // Step 1: Scan the website (simulating grader scan)
    console.log('Step 1: Scanning website...');
    const gradeResponse = await fetch('http://localhost:5000/api/grade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: testWebsiteUrl }),
    });
    
    expect(gradeResponse.ok).toBe(true);
    const gradeResult = await gradeResponse.json();
    const shareToken = gradeResult.shareToken;
    console.log(`Grade completed. Share token: ${shareToken}, Score: ${gradeResult.overallScore}`);
    expect(shareToken).toBeTruthy();
    
    // Step 2: Send magic link with gradeShareToken
    console.log('Step 2: Sending magic link...');
    const magicLinkResult = await sendMagicLink(uniqueEmail, shareToken);
    expect(magicLinkResult.success).toBe(true);
    console.log('Magic link sent successfully');
    
    // Step 3: Get the magic link token from DB
    const [magicToken] = await db.select()
      .from(magicLinkTokens)
      .where(eq(magicLinkTokens.email, uniqueEmail))
      .orderBy(desc(magicLinkTokens.createdAt));
    
    expect(magicToken).toBeTruthy();
    console.log('Magic token retrieved from DB');
    
    // Step 4: Verify magic link (this creates the user and links the website)
    console.log('Step 3: Verifying magic link...');
    const verifyResult = await verifyMagicLink(magicToken.token);
    expect(verifyResult.success).toBe(true);
    expect(verifyResult.user).toBeTruthy();
    console.log(`User created: ${verifyResult.user?.id}`);
    
    // Step 5: Verify the website was added to user_websites
    console.log('Step 4: Verifying website was linked...');
    const userWebsitesList = await db.select()
      .from(userWebsites)
      .where(eq(userWebsites.userId, verifyResult.user!.id));
    
    expect(userWebsitesList.length).toBeGreaterThan(0);
    const linkedWebsite = userWebsitesList.find(w => w.url.includes('o4x4o.com'));
    expect(linkedWebsite).toBeTruthy();
    console.log(`Website linked: ${linkedWebsite?.url}, Score: ${linkedWebsite?.lastScore}`);
    
    // Step 6: Verify the scan was linked
    console.log('Step 5: Verifying scan was linked...');
    const scans = await db.select()
      .from(userWebsiteScans)
      .where(eq(userWebsiteScans.userWebsiteId, linkedWebsite!.id));
    
    expect(scans.length).toBeGreaterThan(0);
    console.log(`Scan linked: ${scans[0].gradeId}`);
    
    console.log(`\n✓ Onboarding Test ${testNumber} PASSED`);
    console.log(`  User: ${verifyResult.user?.email}`);
    console.log(`  Website: ${linkedWebsite?.url}`);
    console.log(`  Scans: ${scans.length}`);
    
    return {
      userId: verifyResult.user!.id,
      email: verifyResult.user!.email,
      websiteId: linkedWebsite!.id,
      scans: scans.length,
    };
  }
  
  it('should complete onboarding flow 4 times creating 4 users with websites', async () => {
    const results = [];
    
    for (let i = 1; i <= 4; i++) {
      const result = await runOnboardingFlow(i);
      results.push(result);
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('\n=== FINAL RESULTS ===');
    console.log(`Created ${results.length} users with linked websites:`);
    results.forEach((r, i) => {
      console.log(`  ${i + 1}. ${r.email} - Website ID: ${r.websiteId}`);
    });
    
    expect(results.length).toBe(4);
    
    // Verify all users are unique
    const uniqueUserIds = new Set(results.map(r => r.userId));
    expect(uniqueUserIds.size).toBe(4);
    
    console.log('\n✓ All 4 onboarding flows completed successfully!');
  }, 120000); // 2 minute timeout for 4 scans
});
