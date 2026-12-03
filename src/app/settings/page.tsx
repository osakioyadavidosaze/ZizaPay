import { AppShell } from "@/components/AppShell";
import { SettingsForm } from "@/components/SettingsForm";
import { requireBusiness } from "@/lib/business";

export default async function SettingsPage() {
  const business = await requireBusiness();

  return (
    <AppShell business={business}>
      <SettingsForm business={business} />
    </AppShell>
  );
}
