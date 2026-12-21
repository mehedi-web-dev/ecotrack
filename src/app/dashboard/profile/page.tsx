"use client";

import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ProfileManager } from "@/components/profile/profile-manager";

export default function CustomerProfilePage() {
  return (
    <CustomerGuard>
      <DashboardShell
        title="Customer Profile"
        subtitle="View your account details and update your display name or profile photo."
      >
        <ProfileManager />
      </DashboardShell>
    </CustomerGuard>
  );
}
