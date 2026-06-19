import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BusinessReviewModule } from "@/components/modules/BusinessReviewModule";

export default function BusinessReviewPage() {
  return (
    <DashboardLayout title="Business Review" subtitle="WBR · MBR · QBR">
      <BusinessReviewModule />
    </DashboardLayout>
  );
}
