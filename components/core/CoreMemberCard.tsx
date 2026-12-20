"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Instagram, Linkedin } from "lucide-react";
import type { CoreMemberRecord } from "@/lib/services/core-members";

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function CoreMemberCard({
  member,
  highlight = false,
}: {
  member: CoreMemberRecord;
  highlight?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(member.photoUrl) && !imgFailed;
  const tagText = member.role || (highlight ? "Current Board" : null);

  return (
    <article
      className={`group flex flex-col border bg-background transition-colors duration-300 ${
        highlight
          ? "border-foreground/30 hover:border-primary"
          : "border-border hover:border-foreground/50"
      }`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
        {showPhoto ? (
          <Image
            src={member.photoUrl!}
            alt={`${member.name}${member.role ? ` — ${member.role}` : ""} (${member.batch})`}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, (min-width: 640px) 45vw, 90vw"
            onError={() => setImgFailed(true)}
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center">
            <span className="flex size-20 items-center justify-center border border-border bg-background font-display text-2xl text-foreground">
              {getInitials(member.name)}
            </span>
            <span className="label text-muted-foreground">Photo unavailable</span>
          </div>
        )}

        {tagText && (
          <span
            className={`label absolute left-3 top-3 px-2.5 py-1 ${
              highlight
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-background text-foreground"
            }`}
          >
            {tagText}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 border-t border-border p-4 sm:p-5">
        <div>
          <p className="font-mono text-xs tabular text-primary">{member.batch}</p>
          <h3 className="mt-1.5 text-xl font-bold leading-snug tracking-[-0.02em] text-foreground">
            {member.name}
          </h3>
          {member.role && (
            <p className="mt-1 text-sm text-muted-foreground">{member.role}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {member.linkedinUrl && (
            <a
              href={member.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} on LinkedIn`}
              className="group/link inline-flex h-9 items-center gap-2 border border-foreground/20 px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Linkedin className="size-3.5" />
              <span>LinkedIn</span>
              <ArrowUpRight className="size-3 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
            </a>
          )}

          {member.instagramUrl && (
            <a
              href={member.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} on Instagram (${member.instagramHandle ?? "profile"})`}
              className="group/link inline-flex h-9 max-w-full items-center gap-2 border border-border px-3 text-xs font-semibold text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              <Instagram className="size-3.5 shrink-0" />
              <span className="truncate">{member.instagramHandle ?? "Instagram"}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
