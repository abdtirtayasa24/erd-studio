"use client";

import { useEffect } from "react";
import { saveProject } from "@/lib/persistence";
import { useProjectStore } from "@/lib/store";

export default function AutosaveManager() {
  const { project, hasUnsavedChanges, markSaved } = useProjectStore();

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const timeout = window.setTimeout(async () => {
      await saveProject(project);
      markSaved();
    }, 2000);

    return () => window.clearTimeout(timeout);
  }, [hasUnsavedChanges, markSaved, project]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!useProjectStore.getState().hasUnsavedChanges) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  return null;
}
