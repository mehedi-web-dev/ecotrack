export const USER_ROLES = ["customer", "operator", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_REDIRECT_MAP: Record<UserRole, string> = {
  customer: "/dashboard",
  operator: "/operator/dashboard",
  admin: "/admin/dashboard",
};

/**
 * Type guard checking whether a value is a recognized EcoTrack user role.
 */
export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  );
}

/**
 * Resolves the post-authentication destination route for a user role.
 */
export function getRoleRedirectPath(role: unknown): string {
  if (isUserRole(role)) {
    return ROLE_REDIRECT_MAP[role];
  }
  return ROLE_REDIRECT_MAP.customer;
}
