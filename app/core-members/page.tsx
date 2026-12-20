import type { Metadata } from "next";
import { fetchCoreMembersGroupedByYear } from "@/lib/services/core-members";
import CoreMembersClientView from "./CoreMembersClientView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Core Members · ACE SASTRA",
  description:
    "Meet the core and board members who have led ACE SASTRA across 2024, 2025, 2026, and 2027.",
};

export default async function CoreMembersPage() {
  const { groups, totalMembers, error } = await fetchCoreMembersGroupedByYear();

  return (
    <CoreMembersClientView
      groups={groups}
      totalMembers={totalMembers}
      error={error}
    />
  );
}
