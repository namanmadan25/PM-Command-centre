import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ControlCenter } from "@/components/layout/ControlCenter";

export default function SettingsPage() {
  return (
    <DashboardLayout title="Control Center" subtitle="Settings & Debug">
      <div style={{ height: "calc(100vh - 112px)", overflow: "hidden" }}>
        <ControlCenter />
      </div>
    </DashboardLayout>
  );
}
