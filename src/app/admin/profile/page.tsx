"use client";

import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProfileManager } from "@/components/profile/profile-manager";

export default function AdminProfilePage() {
  return (
    <AdminGuard>
      <AdminShell
        title="Admin Profile"
        subtitle="View your account details and update your display name or profile photo."
      >
        <ProfileManager />
      </AdminShell>
    </AdminGuard>
  );
}
