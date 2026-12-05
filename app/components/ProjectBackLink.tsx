"use client";

import Link from "next/link";
import { useProjectNavigation } from "./ProjectTransition";

export function ProjectBackLink() {
  const { closeProject } = useProjectNavigation();
  return <Link className="project-detail-back" href="/engineer#projects" onClick={(event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    closeProject();
  }}>Back to projects</Link>;
}
