"use client";

import { useEffect } from "react";
import { saveProject } from "@/lib/persistence";
import { useProjectStore } from "@/lib/store";

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return target.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export default function KeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = async (event: KeyboardEvent) => {
      const store = useProjectStore.getState();

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        await saveProject(store.project);
        store.markSaved();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          store.redo();
        } else {
          store.undo();
        }
        return;
      }

      if (isEditableTarget(event.target)) return;

      if (event.key === "Escape") {
        store.clearSelection();
        return;
      }

      if (event.key !== "Delete" && event.key !== "Backspace") return;

      const { selectedItem } = store;
      if (selectedItem.type === "table" && selectedItem.tableId) {
        store.deleteTable(selectedItem.tableId);
      } else if (selectedItem.type === "column" && selectedItem.tableId && selectedItem.columnId) {
        store.deleteColumn(selectedItem.tableId, selectedItem.columnId);
      } else if (selectedItem.type === "relationship" && selectedItem.relationshipId) {
        store.deleteRelationship(selectedItem.relationshipId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
