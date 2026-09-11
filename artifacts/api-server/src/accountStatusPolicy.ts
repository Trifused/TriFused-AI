export function canUseProtectedLocalSession(status: string | null | undefined): boolean {
  return status === "active";
}

export function canVerifyMagicLinkForExistingAccount(
  status: string | null | undefined,
): boolean {
  return status === "active" || status === "pending";
}