export interface User {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  passwordHash: string | null;
  authProvider: string | null;
  emailVerified: number | null;
  emailVerifiedAt: Date | null;
  role: string;
  status: string;
  ftpAccess: number;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  termsAcceptedAt: Date | null;
  termsVersion: string | null;
  lastLoginAt: Date | null;
  suspendedAt: Date | null;
  suspendedReason: string | null;
  deletedAt: Date | null;
  onboardingMetadata: unknown;
  bookingSlug: string | null;
  bookingEnabled: number | null;
  bookingDuration: number | null;
  bookingTimezone: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ReportSubscription {
  id: string;
  userId: string;
  slug: string;
  targetUrl: string | null;
  companyName: string | null;
  brandColor: string | null;
  logoUrl: string | null;
  visibility: string;
  status: string;
  stripeSubscriptionId: string | null;
  lastScannedAt: Date | null;
  cachedGradeId: string | null;
  embedEnabled: number;
  apiEnabled: number;
  createdAt: Date;
  expiresAt: Date | null;
}