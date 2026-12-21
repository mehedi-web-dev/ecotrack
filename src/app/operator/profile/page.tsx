"use client";

import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { ProfileManager } from "@/components/profile/profile-manager";

export default function OperatorProfilePage() {
  return (
    <OperatorGuard>
      <OperatorShell
        title="Operator Profile"
        subtitle="View your account details and update your display name or profile photo."
      >
        <ProfileManager />
      </OperatorShell>
    </OperatorGuard>
  );
}
