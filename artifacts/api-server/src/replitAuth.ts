import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { db } from "@workspace/db";
import { websiteGrades, users, userWebsites, userWebsiteScans } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  sendNewAccountNotificationEmail,
  sendWelcomeEmail,
  sendVibe2AScanReportEmail,
} from "./emailService";
import { canUseProtectedLocalSession } from "./accountStatusPolicy";
import { getWelcomeEmailSettings } from "./welcomeEmailSettings";

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl,
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

const SUPERUSER_EMAILS = [
  "trifused@gmail.com",
];

async function upsertUser(claims: any): Promise<boolean> {
  const email = claims["email"];
  const userId = claims["sub"];
  const existingUser = await storage.getUser(userId);
  
  let role = existingUser?.role || "guest";
  if (email && SUPERUSER_EMAILS.includes(email.toLowerCase()) && role !== "superuser") {
    role = "superuser";
  }

  await storage.upsertUser({
    id: userId,
    email: email,
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
    role: role,
  });
  return !existingUser;
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user: any = {};
    updateUserSession(user, tokens);
    // Store claims on user for later processing
    const claims = tokens.claims();
    user.claims = claims;
    // Just upsert user without onboarding context - that happens in callback
    const isNewUser = await upsertUser(claims);
    user.isNewUser = isNewUser;
    if (isNewUser) {
      void sendNewAccountNotificationEmail({
        userId: claims["sub"],
        email: claims["email"],
        firstName: claims["first_name"],
        lastName: claims["last_name"],
        provider: "replit",
        status: "active",
      }).then((notification) => {
        if (!notification.success) {
          console.error("[Auth] New OAuth account notification failed:", notification.error);
        }
      });
    }
    verified(null, user);
  };

  const registeredStrategies = new Set<string>();

  const ensureStrategy = (domain: string) => {
    const strategyName = `replitauth:${domain}`;
    if (!registeredStrategies.has(strategyName)) {
      const strategy = new Strategy(
        {
          name: strategyName,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
      registeredStrategies.add(strategyName);
    }
  };

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  function isSafeReturnUrl(url: string): boolean {
    if (!url) return false;
    return url.startsWith('/') && !url.startsWith('//');
  }

  app.get("/api/login", (req, res, next) => {
    // Store returnTo URL in session for use after OAuth callback
    // Only allow relative paths to prevent open redirect attacks
    const returnTo = req.query.returnTo as string;
    if (returnTo && req.session) {
      (req.session as any).returnTo = isSafeReturnUrl(returnTo) ? returnTo : '/portal/dashboard';
    }
    
    // Store onboarding context for linking after OAuth callback
    if (req.session) {
      const onboardingContext: any = {};
      
      // Capture gradeShareToken for linking website grade to user
      if (req.query.gradeShareToken) {
        onboardingContext.gradeShareToken = req.query.gradeShareToken as string;
      }
      
      // Capture offer selection from vibe2a
      if (req.query.offerId) {
        onboardingContext.offerId = req.query.offerId as string;
      }
      if (req.query.offerName) {
        onboardingContext.offerName = req.query.offerName as string;
      }
      
      // Capture website URL that was graded
      if (req.query.websiteUrl) {
        onboardingContext.websiteUrl = req.query.websiteUrl as string;
      }
      
      // Capture source page
      if (req.query.source) {
        onboardingContext.source = req.query.source as string;
      } else {
        const forwardedHost = String(req.get("x-forwarded-host") || req.get("host") || req.hostname)
          .split(",")[0]
          .trim()
          .split(":")[0]
          .toLowerCase();
        if (forwardedHost === "vibe2a.com" || forwardedHost.endsWith(".vibe2a.com")) {
          onboardingContext.source = "vibe2a";
        }
      }
      
      // Capture niche selection
      if (req.query.niche) {
        onboardingContext.niche = req.query.niche as string;
      }
      
      // Capture session tracking data (clickPath, pageViews, utmParams)
      if (req.query.clickPath) {
        try {
          onboardingContext.clickPath = JSON.parse(req.query.clickPath as string);
        } catch (e) {
          console.error('[Auth] Failed to parse clickPath:', e);
        }
      }
      if (req.query.pageViews) {
        try {
          onboardingContext.pageViews = JSON.parse(req.query.pageViews as string);
        } catch (e) {
          console.error('[Auth] Failed to parse pageViews:', e);
        }
      }
      if (req.query.utmParams) {
        try {
          onboardingContext.utmParams = JSON.parse(req.query.utmParams as string);
        } catch (e) {
          console.error('[Auth] Failed to parse utmParams:', e);
        }
      }
      if (req.query.sessionDuration) {
        onboardingContext.sessionDuration = parseInt(req.query.sessionDuration as string, 10);
      }
      
      if (Object.keys(onboardingContext).length > 0) {
        (req.session as any).onboardingContext = onboardingContext;
        console.log('[Auth] Stored onboarding context:', JSON.stringify(onboardingContext));
      }
    }
    
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    ensureStrategy(req.hostname);
    
    // Get stored returnTo URL from session
    const returnTo = (req.session as any)?.returnTo || "/portal/dashboard";
    // Get onboarding context from session
    const onboardingContext = (req.session as any)?.onboardingContext;
    
    // Clear stored session data
    if (req.session) {
      delete (req.session as any).returnTo;
      delete (req.session as any).onboardingContext;
    }
    
    passport.authenticate(`replitauth:${req.hostname}`, async (err: any, user: any, info: any) => {
      if (err) {
        console.error('[Auth] Callback error:', err);
        return res.redirect('/api/login');
      }
      if (!user) {
        console.error('[Auth] No user returned:', info);
        return res.redirect('/api/login');
      }
      
      // Log in the user
      req.login(user, async (loginErr) => {
        if (loginErr) {
          console.error('[Auth] Login error:', loginErr);
          return res.redirect('/api/login');
        }
        
        // Process onboarding context after successful login
        if (onboardingContext && Object.keys(onboardingContext).length > 0) {
          const userId = user.claims?.sub;
          let linkedGradeForReport: any = null;
          if (userId) {
            console.log(`[Auth] Processing onboarding context for user ${userId}:`, JSON.stringify(onboardingContext));
            
            // Link website grade to user if gradeShareToken was provided
            if (onboardingContext.gradeShareToken) {
              try {
                // Get the grade details first
                const [grade] = await db.select()
                  .from(websiteGrades)
                  .where(eq(websiteGrades.shareToken, onboardingContext.gradeShareToken));
                
                const userEmail = user.claims?.email as string | undefined;
                const gradeUnclaimed = !grade?.userId || grade.userId === userId;
                const emailMatches =
                  !grade?.email ||
                  Boolean(
                    userEmail &&
                      grade.email.toLowerCase() === userEmail.toLowerCase(),
                  );
                
                if (grade && gradeUnclaimed && emailMatches) {
                  // Link the grade to the user
                  await db.update(websiteGrades)
                    .set({ userId: userId })
                    .where(eq(websiteGrades.shareToken, onboardingContext.gradeShareToken));
                  console.log(`[Auth] Linked grade ${onboardingContext.gradeShareToken} to user ${userId}`);
                  
                  // Check if website already exists for this user
                  const [existingWebsite] = await db.select()
                    .from(userWebsites)
                    .where(and(eq(userWebsites.userId, userId), eq(userWebsites.url, grade.url)));
                  
                  let websiteId: string;
                  
                  if (!existingWebsite) {
                    // Add the website to user_websites
                    const hostname = new URL(grade.url).hostname;
                    const [newWebsite] = await db.insert(userWebsites).values({
                      userId: userId,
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
                        scanCount: (existingWebsite.scanCount || 0) + 1,
                      })
                      .where(eq(userWebsites.id, websiteId));
                    console.log(`[Auth] Updated existing website ${websiteId} with new scan`);
                  }
                  
                  // Link the scan to user_website_scans
                  const existingScans = await db.select()
                    .from(userWebsiteScans)
                    .where(and(
                      eq(userWebsiteScans.userWebsiteId, websiteId),
                      eq(userWebsiteScans.gradeId, grade.id)
                    ));
                  
                  if (existingScans.length === 0) {
                    await db.insert(userWebsiteScans).values({
                      userWebsiteId: websiteId,
                      gradeId: grade.id,
                    });
                    console.log(`[Auth] Linked scan ${grade.id} to website ${websiteId}`);
                    linkedGradeForReport = grade;
                  }
                } else if (!grade) {
                  console.log(`[Auth] No grade found with shareToken ${onboardingContext.gradeShareToken}`);
                } else if (!gradeUnclaimed) {
                  console.log(`[Auth] Grade ${onboardingContext.gradeShareToken} already claimed by another user — skipping link`);
                } else {
                  console.log(`[Auth] Grade ${onboardingContext.gradeShareToken} email does not match authenticated user — skipping link`);
                }
              } catch (gradeError) {
                console.error('[Auth] Failed to link grade to user:', gradeError);
              }
            }
            
            // Store onboarding metadata on user record
            try {
              const existingUser = await storage.getUser(userId);
              if (!existingUser?.onboardingMetadata) {
                const metadata = {
                  source: onboardingContext.source || 'oauth',
                  signupTimestamp: new Date().toISOString(),
                  gradeShareToken: onboardingContext.gradeShareToken,
                  websiteUrl: onboardingContext.websiteUrl,
                  offerId: onboardingContext.offerId,
                  offerName: onboardingContext.offerName,
                  niche: onboardingContext.niche,
                  clickPath: onboardingContext.clickPath,
                  pageViews: onboardingContext.pageViews,
                  utmParams: onboardingContext.utmParams,
                  sessionDuration: onboardingContext.sessionDuration,
                };
                
                await db.update(users)
                  .set({ 
                    onboardingMetadata: metadata,
                    updatedAt: new Date()
                  })
                  .where(eq(users.id, userId));
                console.log(`[Auth] Stored onboarding metadata for user ${userId}`);
              }
            } catch (metaError) {
              console.error('[Auth] Failed to store onboarding metadata:', metaError);
            }

            if (user.isNewUser && onboardingContext.source === "vibe2a" && user.claims?.email) {
              try {
                const welcomeSettings = await getWelcomeEmailSettings();
                if (welcomeSettings.autoSendOnVerification) {
                  const welcomeResult = await sendWelcomeEmail({
                    userId,
                    email: user.claims.email,
                    firstName: user.claims.first_name,
                    lastName: user.claims.last_name,
                    signupDate: new Date(),
                    brand: "vibe2a",
                  }, welcomeSettings.ccEmail || undefined);
                  if (!welcomeResult.success) {
                    console.error("[Auth] Failed to send Vibe2A welcome email:", welcomeResult.error);
                  }
                }
              } catch (welcomeError) {
                console.error("[Auth] Failed to send Vibe2A welcome email:", welcomeError);
              }
            }

            if (onboardingContext.source === "vibe2a" && linkedGradeForReport && user.claims?.email) {
              const reportResult = await sendVibe2AScanReportEmail(user.claims.email, linkedGradeForReport);
              if (!reportResult.success) {
                console.error("[Auth] Failed to send Vibe2A signup scan report:", reportResult.error);
              }
            }
          }
        }
        
        // Redirect to the intended destination
        return res.redirect(returnTo);
      });
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const localUser = (req.session as any)?.localUser;
  if (localUser?.id) {
    const dbUser = await storage.getUser(localUser.id);
    if (!dbUser || !canUseProtectedLocalSession(dbUser.status)) {
      (req.session as any).localUser = null;
      return res.status(401).json({
        message: dbUser?.status === "suspended" || dbUser?.status === "banned"
          ? "Account suspended"
          : "Unauthorized",
      });
    }
    (req as any).user = {
      claims: {
        sub: dbUser.id,
        email: dbUser.email,
        first_name: dbUser.firstName,
        last_name: dbUser.lastName,
      },
      authProvider: dbUser.authProvider,
    };
    return next();
  }

  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now > user.expires_at) {
    const refreshToken = user.refresh_token;
    if (!refreshToken) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    try {
      const config = await getOidcConfig();
      const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
      updateUserSession(user, tokenResponse);
    } catch (error) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
  }

  // Check database account status to enforce immediate suspension/ban
  const userId = user.claims?.sub;
  if (userId) {
    try {
      const dbUser = await storage.getUser(userId);
      if (!dbUser || dbUser.status === 'suspended' || dbUser.status === 'banned') {
        if (dbUser?.status === 'suspended' || dbUser?.status === 'banned') {
          req.logout(() => {});
        }
        res.status(401).json({ message: dbUser ? "Account suspended" : "Unauthorized" });
        return;
      }
    } catch (error) {
      // DB unavailable — deny access rather than risk allowing a suspended/banned user
      res.status(503).json({ message: "Service temporarily unavailable" });
      return;
    }
  }

  return next();
};
