"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { CoreMemberCard } from "@/components/core/CoreMemberCard";
import type { CoreYearGroup } from "@/lib/services/core-members";

const pad = (n: number) => String(n).padStart(2, "0");

export default function CoreMembersClientView({
  groups,
  totalMembers,
  error,
}: {
  groups: CoreYearGroup[];
  totalMembers: number;
  error: string | null;
}) {
  const [selectedYear, setSelectedYear] = useState<string>("all");

  const filteredGroups = useMemo(() => {
    return groups.filter(
      (g) => selectedYear === "all" || g.batch === selectedYear
    );
  }, [groups, selectedYear]);

  const visibleCount = useMemo(
    () => filteredGroups.reduce((acc, g) => acc + g.members.length, 0),
    [filteredGroups]
  );

  const yearRangeLabel =
    groups.length > 1
      ? `${groups[groups.length - 1].batch}–${groups[0].batch}`
      : groups[0]?.batch ?? "ACE";

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 sm:px-8 sm:pb-36">
      <PageHeader
        title="Core Members"
        description={
          totalMembers > 0
            ? `${totalMembers} board members across ${yearRangeLabel} — portraits and profiles loaded live from Supabase.`
            : `Board members archive across ${yearRangeLabel}. Portraits and social links load live from Supabase.`
        }
      />

      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <Link
          href="/#team"
          className="group inline-flex items-center gap-2 label text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          <span>Back to home team section</span>
        </Link>
        <span className="font-mono text-xs tabular text-muted-foreground">
          {pad(visibleCount)} / {pad(totalMembers)} shown
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-10 border border-destructive bg-background p-5 text-sm text-destructive"
        >
          <p className="font-semibold">
            Could not load core members from Supabase.
          </p>
          <p className="mt-1 font-mono text-xs">{error}</p>
        </div>
      )}

      {/* Year Filter Bar */}
      <section
        aria-label="Filter core members by year"
        className="mb-14 border-b border-border pb-10"
      >
        <p className="label mb-3 text-muted-foreground">
          Board Years ({groups.length})
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedYear("all")}
            className={`h-10 cursor-pointer border px-4 text-sm font-semibold transition-colors ${
              selectedYear === "all"
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-background text-foreground hover:border-primary"
            }`}
          >
            All Years
            <span className="ml-2 font-mono text-xs tabular opacity-75">
              {totalMembers}
            </span>
          </button>
          {groups.map((group) => (
            <button
              key={group.batch}
              type="button"
              onClick={() => setSelectedYear(group.batch)}
              className={`h-10 cursor-pointer border px-4 text-sm font-semibold transition-colors ${
                selectedYear === group.batch
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
              }`}
            >
              {group.batch}
              <span className="ml-2 font-mono text-xs tabular opacity-75">
                {group.members.length}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Year-by-year sections */}
      <div className="space-y-16 sm:space-y-20">
        {filteredGroups.map((group) => {
          const yearIndex = groups.findIndex((g) => g.batch === group.batch);
          const count = group.members.length;
          return (
            <section
              key={group.batch}
              id={`year-${group.batch}`}
              aria-labelledby={`heading-${group.batch}`}
              className="border-b border-border pb-16 last:border-b-0 sm:pb-20"
            >
              <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs tabular text-muted-foreground">
                      {pad(yearIndex + 1)} / {pad(groups.length)}
                    </span>
                    {group.isCurrent && (
                      <span className="label bg-primary px-2 py-0.5 text-primary-foreground">
                        Current Board
                      </span>
                    )}
                  </div>
                  <h2
                    id={`heading-${group.batch}`}
                    className="mt-1 font-display text-[clamp(2.25rem,5vw,4.5rem)] leading-none tabular"
                  >
                    {group.batch}
                  </h2>
                </div>

                <span className="font-mono text-xs tabular text-muted-foreground">
                  {pad(count)} {count === 1 ? "member" : "members"}
                </span>
              </div>

              {count === 1 ? (
                <div className="max-w-sm">
                  <CoreMemberCard
                    member={group.members[0]}
                    highlight={group.members[0].isCurrent}
                  />
                </div>
              ) : count > 1 ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.members.map((member) => (
                    <CoreMemberCard
                      key={member.id}
                      member={member}
                      highlight={member.isCurrent}
                    />
                  ))}
                </div>
              ) : (
                <div className="border border-dashed border-border p-8">
                  <p className="label text-muted-foreground">
                    No core member portraits published yet for {group.batch}.
                  </p>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom CTA */}
      <div className="mt-16 flex flex-col gap-6 border-t border-border pt-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-lg leading-snug">
          Looking for the leaders running each of the 11 specialized clusters?
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/clusters/heads"
            className="group inline-flex h-14 w-fit items-center gap-6 border border-foreground/25 px-6 font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            Cluster heads
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/events/recruitment"
            className="group inline-flex h-14 w-fit items-center gap-6 bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            See recruitment
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}
