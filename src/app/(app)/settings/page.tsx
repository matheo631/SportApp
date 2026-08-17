import { InstallPwaCard } from "@/components/settings/InstallPwaCard";
import { ChangePasswordCard } from "@/components/settings/ChangePasswordCard";
import { EquipmentCard } from "@/components/settings/EquipmentCard";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Paramètres</h1>
        <p className="mt-1 text-sm text-muted">
          Réglages et informations sur l&apos;application.
        </p>
      </div>

      <InstallPwaCard />
      <EquipmentCard />
      <ChangePasswordCard />
    </div>
  );
}
