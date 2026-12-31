"use client";

import Link from "next/link";
import { Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { CanvasProject } from "../model";
import { timeAgo } from "@/shared/lib/utils";
import { CanvasPreview } from "./canvas-preview";
import { Dropdown, MenuItem } from "@/shared/ui";

export function CanvasProjectCard({
  project,
  onRename,
  onDuplicate,
  onDelete,
}: {
  project: CanvasProject;
  onRename: (p: CanvasProject) => void;
  onDuplicate: (p: CanvasProject) => void;
  onDelete: (p: CanvasProject) => void;
}) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/canvas/${project.id}`} className="relative block aspect-[4/3] overflow-hidden bg-bg-soft nv-paper">
        <CanvasPreview project={project} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-[10px] font-semibold text-ink-soft shadow-soft backdrop-blur">
          {project.width} × {project.height}
        </span>
      </Link>
      <div className="absolute right-2.5 top-2.5">
        <Dropdown
          trigger={(p) => (
            <button type="button" {...p} aria-label={`Options for ${project.name}`} className="grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur transition-colors hover:bg-surface">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        >
          {(close) => (
            <>
              <Link href={`/canvas/${project.id}`} onClick={close} className="block"><MenuItem icon={<Pencil />}>Open canvas</MenuItem></Link>
              <MenuItem icon={<Pencil />} onClick={() => { close(); onRename(project); }}>Rename</MenuItem>
              <MenuItem icon={<Copy />} onClick={() => { close(); onDuplicate(project); }}>Duplicate</MenuItem>
              <MenuItem icon={<Trash2 />} danger onClick={() => { close(); onDelete(project); }}>Delete</MenuItem>
            </>
          )}
        </Dropdown>
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <Link href={`/canvas/${project.id}`} className="block truncate font-serif text-base font-semibold text-ink transition-colors hover:text-primary">{project.name}</Link>
          <p className="mt-0.5 text-xs text-ink-soft">Edited {timeAgo(project.updatedAt)} · {project.elements.length} element{project.elements.length === 1 ? "" : "s"}</p>
        </div>
      </div>
    </article>
  );
}
