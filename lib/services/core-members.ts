import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export const CORE_MEMBERS_BUCKET = "core-members";

/** Canonical board years displayed on the core members page (newest first). */
export const DEFAULT_BOARD_YEARS = ["2027", "2026", "2025", "2024"] as const;

type CoreMemberRow = Tables<"core_members">;

export interface CoreMemberRecord {
  id: string;
  name: string;
  batch: string;
  role: string | null;
  photo: string | null;
  photoUrl: string | null;
  linkedinUrl: string | null;
  instagramHandle: string | null;
  instagramUrl: string | null;
  isCurrent: boolean;
  displayOrder: number;
}

export interface CoreYearGroup {
  batch: string;
  isCurrent: boolean;
  members: CoreMemberRecord[];
}

function parseYearSortValue(batch: string): number {
  const match = batch.match(/\d{4}/);
  return match ? Number(match[0]) : 0;
}

function compareBatchesDesc(a: string, b: string): number {
  const diff = parseYearSortValue(b) - parseYearSortValue(a);
  if (diff !== 0) return diff;
  return b.localeCompare(a);
}

/**
 * Normalizes a LinkedIn URL stored in the database.
 * Accepts full http(s) URLs or bare domains like `linkedin.com/in/username`.
 * Rejects unsafe schemes (e.g. `javascript:`).
 */
export function normalizeLinkedInUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (hasScheme && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  const candidate = hasScheme ? trimmed : `https://${trimmed.replace(/^\/+/, "")}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Normalizes an optional Instagram handle or URL.
 * Accepts `@handle`, `handle`, `instagram.com/handle`, or full `https://instagram.com/handle`.
 */
export function normalizeInstagram(
  raw: string | null | undefined
): { handle: string; url: string } | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (hasScheme && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  if (hasScheme || /instagram\.com/i.test(trimmed)) {
    const candidate = hasScheme ? trimmed : `https://${trimmed.replace(/^\/+/, "")}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
      const segment = parsed.pathname.split("/").filter(Boolean)[0];
      const cleanHandle = segment ? segment.replace(/^@+/, "") : "";
      return {
        handle: cleanHandle ? `@${cleanHandle}` : "Instagram",
        url: parsed.toString(),
      };
    } catch {
      return null;
    }
  }

  const cleanHandle = trimmed.replace(/^@+/, "").replace(/^\/+|\/+$/g, "");
  if (!cleanHandle) return null;
  return {
    handle: `@${cleanHandle}`,
    url: `https://www.instagram.com/${encodeURIComponent(cleanHandle)}/`,
  };
}

/**
 * Resolves a stored `photo` value into a public Supabase Storage URL in the
 * `core-members` bucket (or passes through an explicit http/https URL).
 */
export function resolveCoreMemberPhotoUrl(
  photo: string | null | undefined,
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
): string | null {
  const trimmed = photo?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const cleanPath = trimmed
    .replace(/^\/+/, "")
    .replace(new RegExp(`^${CORE_MEMBERS_BUCKET}/`), "");
  if (!cleanPath || !supabaseUrl) return null;

  const encodedPath = cleanPath
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${CORE_MEMBERS_BUCKET}/${encodedPath}`;
}

function mapRow(
  row: CoreMemberRow,
  supabase: Awaited<ReturnType<typeof createClient>>
): CoreMemberRecord {
  const rawPhoto = row.photo?.trim() ?? null;
  let photoUrl: string | null = null;

  if (rawPhoto) {
    if (/^https?:\/\//i.test(rawPhoto)) {
      photoUrl = rawPhoto;
    } else {
      const cleanPath = rawPhoto
        .replace(/^\/+/, "")
        .replace(new RegExp(`^${CORE_MEMBERS_BUCKET}/`), "");
      photoUrl = cleanPath
        ? supabase.storage.from(CORE_MEMBERS_BUCKET).getPublicUrl(cleanPath).data.publicUrl
        : null;
    }
  }

  const instagram = normalizeInstagram(row.instagram_id);

  return {
    id: row.id,
    name: row.name.trim(),
    batch: row.batch.trim(),
    role: row.role?.trim() || null,
    photo: rawPhoto,
    photoUrl,
    linkedinUrl: normalizeLinkedInUrl(row.linkedin_url),
    instagramHandle: instagram?.handle ?? null,
    instagramUrl: instagram?.url ?? null,
    isCurrent: row.is_current,
    displayOrder: row.display_order,
  };
}

/**
 * Fetches all core / board members from Supabase ordered by year descending,
 * current flag, display order, and creation time.
 */
export async function fetchAllCoreMembers(): Promise<{
  members: CoreMemberRecord[];
  error: string | null;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("core_members")
      .select(
        "id, name, batch, role, photo, linkedin_url, instagram_id, is_current, display_order, created_at"
      )
      .order("batch", { ascending: false })
      .order("is_current", { ascending: false })
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      return { members: [], error: error.message };
    }

    const rows = (data ?? []) as CoreMemberRow[];
    const members = rows
      .map((row) => mapRow(row, supabase))
      .sort((a, b) => {
        const batchDiff = compareBatchesDesc(a.batch, b.batch);
        if (batchDiff !== 0) return batchDiff;
        if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
        return a.displayOrder - b.displayOrder;
      });

    return { members, error: null };
  } catch (err) {
    return {
      members: [],
      error: err instanceof Error ? err.message : "Failed to fetch core members",
    };
  }
}

/**
 * Fetches all core members grouped by board year (including canonical 2024–2027 years).
 */
export async function fetchCoreMembersGroupedByYear(): Promise<{
  groups: CoreYearGroup[];
  totalMembers: number;
  error: string | null;
}> {
  const { members, error } = await fetchAllCoreMembers();

  const byBatch = new Map<string, CoreMemberRecord[]>();
  for (const year of DEFAULT_BOARD_YEARS) {
    byBatch.set(year, []);
  }
  for (const member of members) {
    const existing = byBatch.get(member.batch);
    if (existing) {
      existing.push(member);
    } else {
      byBatch.set(member.batch, [member]);
    }
  }

  const sortedBatches = Array.from(byBatch.keys()).sort(compareBatchesDesc);
  const groups: CoreYearGroup[] = sortedBatches.map((batch) => {
    const yearMembers = byBatch.get(batch) ?? [];
    return {
      batch,
      isCurrent: yearMembers.some((m) => m.isCurrent),
      members: yearMembers,
    };
  });

  return {
    groups,
    totalMembers: members.length,
    error,
  };
}
