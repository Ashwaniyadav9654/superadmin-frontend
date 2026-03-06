import type { Metadata } from "next";
import DashboardClient from "@/components/frontend-pages/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard | AlignAi",
  description: "This is the AlignAi Admin Dashboard",
};

export default function Dashboard() {
  return <DashboardClient />;
}