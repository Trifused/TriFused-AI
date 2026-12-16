import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '@workspace/db';
import { users, emailVerificationTokens, passwordResetTokens, magicLinkTokens, websiteGrades, userWebsites, userWebsiteScans } from '@workspace/db';
import { eq, and, gt, isNull } from 'drizzle-orm';
import {
  sendAndLogEmail,
  sendNewAccountNotificationEmail,
  sendWelcomeEmail,
  sendVibe2AScanReportEmail,
  getTransactionalSender,
  getTransactionalAppBaseUrl,
  type EmailBrand,
} from './emailService';
import { tokenService } from './tokenService';
import { getWelcomeEmailSettings } from './welcomeEmailSettings';
import {
  canUseProtectedLocalSession,
  canVerifyMagicLinkForExistingAccount,
} from './accountStatusPolicy';

const SALT_ROUNDS = 12;
const FREE_SIGNUP_TOKENS = 100;
const TOKEN_EXPIRY_HOURS = 24;
const MAGIC_LINK_EXPIRY_MINUTES = 15;
const APP_BASE_URL = process.env.APP_BASE_URL || 'https://trifused.com';

function getAuthBaseUrl(brand: EmailBrand): string {
  return brand === 'vibe2a' ? getTransactionalAppBaseUrl('vibe2a') : APP_BASE_URL;
}


function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function registerUser(
  email: string, 
  password: string, 
  firstName?: string, 
  lastName?: string,
  gradeShareToken?: string,
  brand: EmailBrand = 'trifused',
): Promise<{ success: boolean; userId?: string; verificationEmailSent?: boolean; error?: string }> {
  try {
    const existing = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (existing.length > 0) {
      return { success: false, error: 'An account with this email already exists' };
    }

    const passwordHash = await hashPassword(password);
    const result = await db.insert(users).values({
      email: email.toLowerCase(),
      firstName,
      lastName,
      passwordHash,
      authProvider: 'local',
      emailVerified: 0,
      role: 'guest',
      status: 'pending',
      onboardingMetadata: brand === 'vibe2a' ? { source: 'vibe2a' } : null,
    }).returning();

    const userId = result[0].id;
    const verification = await sendVerificationEmail(userId, email, gradeShareToken, brand);
    if (!verification.success) {
      console.error('[Auth] Verification email was not sent:', verification.error);
    }
    void sendNewAccountNotificationEmail({
      userId,
      email: email.toLowerCase(),
      firstName,
      lastName,
      provider: "local",
      status: "pending",
      signupDate: result[0].createdAt || new Date(),
    }).then((notification) => {
      if (!notification.success) {
        console.error("[Auth] New account notification failed:", notification.error);
      }
    });

    return { success: true, userId, verificationEmailSent: verification.success };
  } catch (error: any) {
    console.error('Registration error:', error);
    return { success: false, error: error.message || 'Registration failed' };
  }
}

export async function loginUser(email: string, password: string): Promise<{ success: boolean; user?: any; error?: string }> {
  try {
    const userResults = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (userResults.length === 0) {
      return { success: false, error: 'Invalid email or password' };
    }

    const user = userResults[0];
    
    if (!canUseProtectedLocalSession(user.status)) {
      return {
        success: false,
        error: user.status === 'suspended' || user.status === 'banned'
          ? 'Your account has been suspended'
          : 'Invalid email or password',
      };
    }

    if (!user.passwordHash) {
      return { success: false, error: 'Please use social login for this account' };
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return { success: false, error: 'Invalid email or password' };
    }

    if (!user.emailVerified) {
      return { success: false, error: 'Please verify your email address first' };
    }

    await db.update(users).set({ lastLoginAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));

    return { 
      success: true, 
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profileImageUrl: user.profileImageUrl,
      }
    };
  } catch (error: any) {
    console.error('Login error:', error);
    return { success: false, error: 'Login failed' };
  }
}

export async function sendVerificationEmail(
  userId: string,
  email: string,
  gradeShareToken?: string,
  brand: EmailBrand = 'trifused',
): Promise<{ success: boolean; error?: string }> {
  try {
    const token = generateSecureToken();
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

    await db.insert(emailVerificationTokens).values({
      userId,
      token,
      expiresAt,
      gradeShareToken: gradeShareToken || null,
    });

    const verifyUrl = `${getAuthBaseUrl(brand)}/auth?mode=verify-email&token=${encodeURIComponent(token)}`;

    const result = await sendAndLogEmail({
      to: email,
      from: getTransactionalSender(brand),
      subject: brand === 'vibe2a' ? 'Verify your Vibe2A email address' : 'Verify your email address - TriFused',
      html: generateVerificationEmailHtml(verifyUrl, brand),
      emailType: 'verification',
      metadata: { userId },
    });

    return { success: result.success, error: result.error };
  } catch (error: any) {
    console.error('Send verification email error:', error);
    return { success: false, error: error.message };
  }
}

export async function verifyEmail(token: string): Promise<{ success: boolean; error?: string }> {
  try {
    const consumed = await db.update(emailVerificationTokens)
      .set({ usedAt: new Date() })
      .where(and(
        eq(emailVerificationTokens.token, token),
        gt(emailVerificationTokens.expiresAt, new Date()),
        isNull(emailVerificationTokens.usedAt)
      ))
      .returning();

    if (consumed.length === 0) {
      const existing = await db.select()
        .from(emailVerificationTokens)
        .where(eq(emailVerificationTokens.token, token));
      if (existing.length > 0 && existing[0].usedAt) {
        return { success: false, error: 'This link has already been used' };
      }
      return { success: false, error: 'Invalid or expired verification link' };
    }

    const verificationToken = consumed[0];

    await db.update(users)
      .set({ 
        emailVerified: 1, 
        emailVerifiedAt: new Date(),
        status: 'active',
        role: 'validated',
        updatedAt: new Date() 
      })
      .where(eq(users.id, verificationToken.userId));

    // Grant free signup tokens to new user
    try {
      await tokenService.creditTokens({
        userId: verificationToken.userId,
        amount: FREE_SIGNUP_TOKENS,
        source: 'signup_bonus',
        description: `Welcome bonus: ${FREE_SIGNUP_TOKENS} free tokens`,
        referenceType: 'signup',
        idempotencyKey: `signup_bonus_${verificationToken.userId}`,
      });
      console.log(`[Auth] Granted ${FREE_SIGNUP_TOKENS} free tokens to user ${verificationToken.userId}`);
    } catch (tokenError) {
      console.error('[Auth] Failed to grant signup tokens:', tokenError);
      // Don't fail verification if token grant fails
    }

    let linkedGradeForReport: any = null;

    // Link website grade to user if gradeShareToken was provided during signup
    if (verificationToken.gradeShareToken) {
      try {
        // Get the grade details first
        const [grade] = await db.select()
          .from(websiteGrades)
          .where(eq(websiteGrades.shareToken, verificationToken.gradeShareToken));
        
        const [verifyingUser] = await db.select().from(users).where(eq(users.id, verificationToken.userId));
        const gradeUnclaimed = !grade?.userId || grade.userId === verificationToken.userId;
        const emailMatches =
          !grade?.email ||
          Boolean(verifyingUser?.email && grade.email.toLowerCase() === verifyingUser.email.toLowerCase());
        
        if (grade && gradeUnclaimed && emailMatches) {
          // Link the grade to the user
          await db.update(websiteGrades)
            .set({ userId: verificationToken.userId })
            .where(eq(websiteGrades.shareToken, verificationToken.gradeShareToken));
          console.log(`[Auth] Linked grade ${verificationToken.gradeShareToken} to user ${verificationToken.userId}`);
          
          // Check if website already exists for this user
          const [existingWebsite] = await db.select()
            .from(userWebsites)
            .where(and(eq(userWebsites.userId, verificationToken.userId), eq(userWebsites.url, grade.url)));
          
          let websiteId: string;
          
          if (!existingWebsite) {
            // Add the website to user_websites
            const hostname = new URL(grade.url).hostname;
            const [newWebsite] = await db.insert(userWebsites).values({
              userId: verificationToken.userId,
              url: grade.url,
              name: hostname,
              lastScannedAt: grade.createdAt,
              lastGradeId: grade.id,
              lastShareToken: grade.shareToken,
              lastScore: grade.overallScore,
              scanCount: 1,
              isActive: 1,
            }).returning();
            websiteId = newWebsite.id;
            console.log(`[Auth] Created user website ${websiteId} for ${grade.url}`);
          } else {
            // Update existing website with latest scan info
            websiteId = existingWebsite.id;
            await db.update(userWebsites)
              .set({
                lastScannedAt: grade.createdAt,
                lastGradeId: grade.id,
                lastShareToken: grade.shareToken,
                lastScore: grade.overallScore,
              })
              .where(eq(userWebsites.id, websiteId));
            console.log(`[Auth] Updated existing website ${websiteId} for ${grade.url}`);
          }
          
          // Link the scan to the user website (check if already linked)
          const [existingScan] = await db.select()
            .from(userWebsiteScans)
            .where(and(eq(userWebsiteScans.userWebsiteId, websiteId), eq(userWebsiteScans.gradeId, grade.id)));
          
          if (!existingScan) {
            await db.insert(userWebsiteScans).values({
              userWebsiteId: websiteId,
              gradeId: grade.id,
            });
            console.log(`[Auth] Linked scan ${grade.id} to user website ${websiteId}`);
            linkedGradeForReport = grade;
          }
        } else if (!grade) {
          console.log(`[Auth] No grade found with shareToken ${verificationToken.gradeShareToken}`);
        } else if (!gradeUnclaimed) {
          console.log(`[Auth] Grade ${verificationToken.gradeShareToken} already claimed by another user — skipping link`);
        } else {
          console.log(`[Auth] Grade ${verificationToken.gradeShareToken} email does not match verified user — skipping link`);
        }
      } catch (gradeError) {
        console.error('[Auth] Failed to link grade to user:', gradeError);
        // Don't fail verification if grade linking fails
      }
    }

    const [verifiedUser] = await db.select().from(users).where(eq(users.id, verificationToken.userId));
    const brand: EmailBrand = verifiedUser?.onboardingMetadata?.source === 'vibe2a' ? 'vibe2a' : 'trifused';

    try {
      const welcomeSettings = await getWelcomeEmailSettings();
      if (welcomeSettings.autoSendOnVerification && verifiedUser?.email) {
        await sendWelcomeEmail({
          userId: verifiedUser.id,
          email: verifiedUser.email,
          firstName: verifiedUser.firstName,
          lastName: verifiedUser.lastName,
          signupDate: verifiedUser.createdAt || new Date(),
          freeTokens: FREE_SIGNUP_TOKENS,
          brand,
        }, welcomeSettings.ccEmail || undefined);
        console.log(`[Auth] Welcome email sent to ${verifiedUser.email}`);
      }
    } catch (welcomeError) {
      console.error('[Auth] Failed to send welcome email:', welcomeError);
    }

    if (brand === 'vibe2a' && linkedGradeForReport && verifiedUser?.email) {
      const reportResult = await sendVibe2AScanReportEmail(verifiedUser.email, linkedGradeForReport);
      if (!reportResult.success) {
        console.error('[Auth] Failed to send Vibe2A signup scan report:', reportResult.error);
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('Verify email error:', error);
    return { success: false, error: 'Verification failed' };
  }
}

export async function sendPasswordResetEmail(email: string): Promise<{ success: boolean; error?: string }> {
  try {
    const userResults = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (userResults.length === 0) {
      return { success: true };
    }

    const user = userResults[0];
    const brand: EmailBrand =
      (user.onboardingMetadata as { source?: string } | null)?.source === 'vibe2a'
        ? 'vibe2a'
        : 'trifused';
    const token = generateSecureToken();
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      token,
      expiresAt,
    });

    const resetUrl = `${getAuthBaseUrl(brand)}/auth?mode=reset-password&token=${encodeURIComponent(token)}`;

    const result = await sendAndLogEmail({
      to: email,
      from: getTransactionalSender(brand),
      subject: brand === 'vibe2a' ? 'Reset your Vibe2A password' : 'Reset your password - TriFused',
      html: generatePasswordResetEmailHtml(resetUrl, brand),
      emailType: 'password_reset',
      metadata: { userId: user.id },
    });

    return { success: result.success, error: result.error };
  } catch (error: any) {
    console.error('Send password reset email error:', error);
    return { success: false, error: error.message };
  }
}

export async function resetPassword(token: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
  try {
    const consumed = await db.update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(
        eq(passwordResetTokens.token, token),
        gt(passwordResetTokens.expiresAt, new Date()),
        isNull(passwordResetTokens.usedAt)
      ))
      .returning();

    if (consumed.length === 0) {
      const existing = await db.select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.token, token));
      if (existing.length > 0 && existing[0].usedAt) {
        return { success: false, error: 'This link has already been used' };
      }
      return { success: false, error: 'Invalid or expired reset link' };
    }

    const resetToken = consumed[0];
    const passwordHash = await hashPassword(newPassword);

    await db.update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, resetToken.userId));

    return { success: true };
  } catch (error: any) {
    console.error('Reset password error:', error);
    return { success: false, error: 'Password reset failed' };
  }
}

export async function sendMagicLink(
  email: string,
  gradeShareToken?: string,
  brand: EmailBrand = 'trifused',
): Promise<{ success: boolean; error?: string }> {
  try {
    const token = generateSecureToken();
    const expiresAt = new Date(Date.now() + MAGIC_LINK_EXPIRY_MINUTES * 60 * 1000);

    await db.insert(magicLinkTokens).values({
      email: email.toLowerCase(),
      token,
      expiresAt,
      gradeShareToken: gradeShareToken || null,
    });

    const magicUrl = `${getAuthBaseUrl(brand)}/auth?mode=magic-link&token=${encodeURIComponent(token)}&source=${brand}`;

    const result = await sendAndLogEmail({
      to: email,
      from: getTransactionalSender(brand),
      subject: brand === 'vibe2a' ? 'Your Vibe2A sign-in link' : 'Your login link - TriFused',
      html: generateMagicLinkEmailHtml(magicUrl, brand),
      emailType: 'magic_link',
      metadata: { email: email.toLowerCase() },
    });

    return { success: result.success, error: result.error };
  } catch (error: any) {
    console.error('Send magic link error:', error);
    return { success: false, error: error.message };
  }
}

export async function verifyMagicLink(
  token: string,
  brand: EmailBrand = 'trifused',
): Promise<{ success: boolean; user?: any; error?: string }> {
  try {
    const consumed = await db.update(magicLinkTokens)
      .set({ usedAt: new Date() })
      .where(and(
        eq(magicLinkTokens.token, token),
        gt(magicLinkTokens.expiresAt, new Date()),
        isNull(magicLinkTokens.usedAt)
      ))
      .returning();

    if (consumed.length === 0) {
      const existing = await db.select()
        .from(magicLinkTokens)
        .where(eq(magicLinkTokens.token, token));
      if (existing.length > 0 && existing[0].usedAt) {
        return { success: false, error: 'This link has already been used' };
      }
      return { success: false, error: 'Invalid or expired link' };
    }

    const magicToken = consumed[0];

    let userResults = await db.select().from(users).where(eq(users.email, magicToken.email));
    let isNewUser = false;
    
    if (userResults.length === 0) {
      const result = await db.insert(users).values({
        email: magicToken.email,
        authProvider: 'magic_link',
        emailVerified: 1,
        emailVerifiedAt: new Date(),
        role: 'validated',
        status: 'active',
        onboardingMetadata: brand === 'vibe2a' ? { source: 'vibe2a' } : null,
      }).returning();
      userResults = result;
      isNewUser = true;
    } else {
      const existingUser = userResults[0];
      if (!canVerifyMagicLinkForExistingAccount(existingUser.status)) {
        return { success: false, error: 'This account is unavailable' };
      }
      await db.update(users)
        .set({ 
          lastLoginAt: new Date(), 
          emailVerified: 1,
          emailVerifiedAt: existingUser.emailVerifiedAt || new Date(),
          status: existingUser.status === 'pending' ? 'active' : existingUser.status,
          updatedAt: new Date() 
        })
        .where(eq(users.id, existingUser.id));
      userResults[0] = {
        ...existingUser,
        status: existingUser.status === 'pending' ? 'active' : existingUser.status,
      };
    }

    const user = userResults[0];

    // Grant free signup tokens to new users created via magic link
    if (isNewUser) {
      void sendNewAccountNotificationEmail({
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        provider: "magic_link",
        status: "active",
        signupDate: user.createdAt || new Date(),
      }).then((notification) => {
        if (!notification.success) {
          console.error("[Auth] New magic-link account notification failed:", notification.error);
        }
      });

      try {
        await tokenService.creditTokens({
          userId: user.id,
          amount: FREE_SIGNUP_TOKENS,
          source: 'signup_bonus',
          description: `Welcome bonus: ${FREE_SIGNUP_TOKENS} free tokens`,
          referenceType: 'signup',
          idempotencyKey: `signup_bonus_${user.id}`,
        });
        console.log(`[Auth] Granted ${FREE_SIGNUP_TOKENS} free tokens to new magic link user ${user.id}`);
      } catch (tokenError) {
        console.error('[Auth] Failed to grant signup tokens:', tokenError);
      }

      // Send welcome email for new magic link users
      try {
        const welcomeSettings = await getWelcomeEmailSettings();
        if (welcomeSettings.autoSendOnVerification && user.email) {
          await sendWelcomeEmail({
            userId: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            signupDate: user.createdAt || new Date(),
            freeTokens: FREE_SIGNUP_TOKENS,
            brand,
          }, welcomeSettings.ccEmail || undefined);
          console.log(`[Auth] Welcome email sent to new magic link user ${user.email}`);
        }
      } catch (welcomeError) {
        console.error('[Auth] Failed to send welcome email:', welcomeError);
      }
    }

    // Link website grade to user if gradeShareToken was provided during signup
    if (magicToken.gradeShareToken) {
      try {
        // Get the grade details first
        const [grade] = await db.select()
          .from(websiteGrades)
          .where(eq(websiteGrades.shareToken, magicToken.gradeShareToken));
        
        const gradeUnclaimed = !grade?.userId || grade.userId === user.id;
        const emailMatches =
          !grade?.email ||
          Boolean(magicToken.email && grade.email.toLowerCase() === magicToken.email.toLowerCase());
        
        if (grade && gradeUnclaimed && emailMatches) {
          // Link the grade to the user
          await db.update(websiteGrades)
            .set({ userId: user.id })
            .where(eq(websiteGrades.shareToken, magicToken.gradeShareToken));
          console.log(`[Auth] Linked grade ${magicToken.gradeShareToken} to user ${user.id}`);
          
          // Check if website already exists for this user
          const [existingWebsite] = await db.select()
            .from(userWebsites)
            .where(and(eq(userWebsites.userId, user.id), eq(userWebsites.url, grade.url)));
          
          let websiteId: string;
          
          if (!existingWebsite) {
            // Add the website to user_websites
            const hostname = new URL(grade.url).hostname;
            const [newWebsite] = await db.insert(userWebsites).values({
              userId: user.id,
              url: grade.url,
              name: hostname,
              lastScannedAt: grade.createdAt,
              lastGradeId: grade.id,
              lastShareToken: grade.shareToken,
              lastScore: grade.overallScore,
              scanCount: 1,
              isActive: 1,
            }).returning();
            websiteId = newWebsite.id;
            console.log(`[Auth] Created user website ${websiteId} for ${grade.url}`);
          } else {
            // Update existing website with latest scan info
            websiteId = existingWebsite.id;
            await db.update(userWebsites)
              .set({
                lastScannedAt: grade.createdAt,
                lastGradeId: grade.id,
                lastShareToken: grade.shareToken,
                lastScore: grade.overallScore,
              })
              .where(eq(userWebsites.id, websiteId));
            console.log(`[Auth] Updated existing website ${websiteId} for ${grade.url}`);
          }
          
          // Link the scan to the user website (check if already linked)
          const [existingScan] = await db.select()
            .from(userWebsiteScans)
            .where(and(eq(userWebsiteScans.userWebsiteId, websiteId), eq(userWebsiteScans.gradeId, grade.id)));
          
          if (!existingScan) {
            await db.insert(userWebsiteScans).values({
              userWebsiteId: websiteId,
              gradeId: grade.id,
            });
            console.log(`[Auth] Linked scan ${grade.id} to user website ${websiteId}`);
            if (brand === 'vibe2a' && user.email) {
              const reportResult = await sendVibe2AScanReportEmail(user.email, grade);
              if (!reportResult.success) {
                console.error('[Auth] Failed to send Vibe2A signup scan report:', reportResult.error);
              }
            }
          }
        } else if (!grade) {
          console.log(`[Auth] No grade found with shareToken ${magicToken.gradeShareToken}`);
        } else if (!gradeUnclaimed) {
          console.log(`[Auth] Grade ${magicToken.gradeShareToken} already claimed by another user — skipping link`);
        } else {
          console.log(`[Auth] Grade ${magicToken.gradeShareToken} email does not match magic link email — skipping link`);
        }
      } catch (gradeError) {
        console.error('[Auth] Failed to link grade to user:', gradeError);
      }
    }

    return { 
      success: true, 
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profileImageUrl: user.profileImageUrl,
      }
    };
  } catch (error: any) {
    console.error('Verify magic link error:', error);
    return { success: false, error: 'Login failed' };
  }
}

export async function resendVerificationEmail(email: string): Promise<{ success: boolean; error?: string }> {
  try {
    const userResults = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (userResults.length === 0) {
      return { success: true };
    }

    const user = userResults[0];
    if (user.emailVerified) {
      return { success: false, error: 'Email is already verified' };
    }

    const brand: EmailBrand =
      (user.onboardingMetadata as { source?: string } | null)?.source === 'vibe2a'
        ? 'vibe2a'
        : 'trifused';
    return sendVerificationEmail(user.id, email, undefined, brand);
  } catch (error: any) {
    console.error('Resend verification error:', error);
    return { success: false, error: error.message };
  }
}

function generateVerificationEmailHtml(verifyUrl: string, brand: EmailBrand = 'trifused'): string {
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0f; color: #fff; padding: 40px 20px; margin: 0; }
    .container { max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px; }
    h1 { color: #22d3ee; margin: 0 0 16px; font-size: 24px; }
    p { color: #94a3b8; line-height: 1.6; margin: 0 0 16px; }
    .button { display: inline-block; background: linear-gradient(135deg, #22d3ee, #0891b2); color: #0a0a0f; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .footer { color: #64748b; font-size: 12px; margin-top: 32px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.1); }
  </style>
</head>
<body>
  <div class="container">
    <h1>Verify Your Email</h1>
    <p>Thanks for signing up for ${brandName}! Please verify your email address to complete your registration.</p>
    <a href="${verifyUrl}" class="button">Verify Email Address</a>
    <p>This link expires in 24 hours. If you didn't create an account, you can safely ignore this email.</p>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${brandName}${brand === 'vibe2a' ? ' by TriFused' : ''}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
}

function generatePasswordResetEmailHtml(resetUrl: string, brand: EmailBrand = 'trifused'): string {
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0f; color: #fff; padding: 40px 20px; margin: 0; }
    .container { max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px; }
    h1 { color: #22d3ee; margin: 0 0 16px; font-size: 24px; }
    p { color: #94a3b8; line-height: 1.6; margin: 0 0 16px; }
    .button { display: inline-block; background: linear-gradient(135deg, #22d3ee, #0891b2); color: #0a0a0f; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .footer { color: #64748b; font-size: 12px; margin-top: 32px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.1); }
  </style>
</head>
<body>
  <div class="container">
    <h1>Reset Your Password</h1>
    <p>We received a request to reset your ${brandName} password. Click the button below to choose a new password.</p>
    <a href="${resetUrl}" class="button">Reset Password</a>
    <p>This link expires in 24 hours. If you didn't request a password reset, you can safely ignore this email.</p>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${brandName}${brand === 'vibe2a' ? ' by TriFused' : ''}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
}

function generateMagicLinkEmailHtml(magicUrl: string, brand: EmailBrand = 'trifused'): string {
  const brandName = brand === 'vibe2a' ? 'Vibe2A' : 'TriFused';
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0f; color: #fff; padding: 40px 20px; margin: 0; }
    .container { max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; border: 1px solid rgba(34, 211, 238, 0.2); padding: 40px; }
    h1 { color: #22d3ee; margin: 0 0 16px; font-size: 24px; }
    p { color: #94a3b8; line-height: 1.6; margin: 0 0 16px; }
    .button { display: inline-block; background: linear-gradient(135deg, #22d3ee, #0891b2); color: #0a0a0f; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .footer { color: #64748b; font-size: 12px; margin-top: 32px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.1); }
  </style>
</head>
<body>
  <div class="container">
    <h1>Your Login Link</h1>
    <p>Click the button below to sign in to your ${brandName} account. No password needed!</p>
    <a href="${magicUrl}" class="button">Sign In</a>
    <p>This link expires in 15 minutes. If you didn't request this link, you can safely ignore this email.</p>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${brandName}${brand === 'vibe2a' ? ' by TriFused' : ''}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
}
