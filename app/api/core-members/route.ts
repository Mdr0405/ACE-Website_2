import { NextRequest, NextResponse } from "next/server";
import { fetchAllCoreMembers } from "@/lib/services/core-members";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const batchParam = searchParams.get("batch") ?? searchParams.get("year");
  const currentParam = searchParams.get("current");

  const { members, error } = await fetchAllCoreMembers();
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  const filtered = members.filter((member) => {
    if (batchParam && member.batch !== batchParam.trim()) return false;
    if (currentParam === "true" && !member.isCurrent) return false;
    if (currentParam === "false" && member.isCurrent) return false;
    return true;
  });

  return NextResponse.json({
    count: filtered.length,
    members: filtered,
  });
}
