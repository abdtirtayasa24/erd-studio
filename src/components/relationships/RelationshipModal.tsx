"use client";

import { useEffect, useMemo, useState } from "react";
import { useProjectStore } from "@/lib/store";

const ACTION_OPTIONS = ["CASCADE", "SET NULL", "RESTRICT", "NO ACTION"] as const;
const TYPE_OPTIONS = ["many-to-one", "one-to-many", "one-to-one"] as const;

export default function RelationshipModal() {
  const { project, pendingRelationship, addRelationship, closeRelationshipModal } = useProjectStore();

  const sourceTable = useMemo(
    () => project.tables.find((table) => table.id === pendingRelationship?.sourceTableId),
    [project.tables, pendingRelationship?.sourceTableId]
  );
  const targetTable = useMemo(
    () => project.tables.find((table) => table.id === pendingRelationship?.targetTableId),
    [project.tables, pendingRelationship?.targetTableId]
  );

  const defaultSourceColumnId = sourceTable?.columns.find((column) => !column.isPrimaryKey)?.id ?? sourceTable?.columns[0]?.id ?? "";
  const defaultTargetColumnId = targetTable?.columns.find((column) => column.isPrimaryKey || column.isUnique)?.id ?? targetTable?.columns[0]?.id ?? "";

  const [sourceColumnId, setSourceColumnId] = useState(defaultSourceColumnId);
  const [targetColumnId, setTargetColumnId] = useState(defaultTargetColumnId);
  const [type, setType] = useState<(typeof TYPE_OPTIONS)[number]>("many-to-one");
  const [onDelete, setOnDelete] = useState<(typeof ACTION_OPTIONS)[number]>("CASCADE");
  const [onUpdate, setOnUpdate] = useState<(typeof ACTION_OPTIONS)[number]>("CASCADE");
  const [name, setName] = useState("");

  useEffect(() => {
    setSourceColumnId(defaultSourceColumnId);
    setTargetColumnId(defaultTargetColumnId);
    setType("many-to-one");
    setOnDelete("CASCADE");
    setOnUpdate("CASCADE");
    setName("");
  }, [defaultSourceColumnId, defaultTargetColumnId, pendingRelationship?.sourceTableId, pendingRelationship?.targetTableId]);

  if (!pendingRelationship || !sourceTable || !targetTable) return null;

  const handleSave = () => {
    if (!sourceColumnId || !targetColumnId) return;

    addRelationship({
      sourceTableId: sourceTable.id,
      sourceColumnId,
      targetTableId: targetTable.id,
      targetColumnId,
      type,
      onDelete,
      onUpdate,
      name: name.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white shadow-xl dark:bg-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <div>
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Create relationship</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sourceTable.name} → {targetTable.name}
            </p>
          </div>
          <button onClick={closeRelationshipModal} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
            ✕
          </button>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Source column</label>
            <select
              value={sourceColumnId}
              onChange={(event) => setSourceColumnId(event.target.value)}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              {sourceTable.columns.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Target column</label>
            <select
              value={targetColumnId}
              onChange={(event) => setTargetColumnId(event.target.value)}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              {targetTable.columns.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Relationship type</label>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as (typeof TYPE_OPTIONS)[number])}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Constraint name</label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={`fk_${sourceTable.name}_${targetTable.name}`}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">ON DELETE</label>
            <select
              value={onDelete}
              onChange={(event) => setOnDelete(event.target.value as (typeof ACTION_OPTIONS)[number])}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              {ACTION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">ON UPDATE</label>
            <select
              value={onUpdate}
              onChange={(event) => setOnUpdate(event.target.value as (typeof ACTION_OPTIONS)[number])}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              {ACTION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 dark:border-slate-700">
          <button onClick={closeRelationshipModal} className="px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!sourceColumnId || !targetColumnId}
            className="rounded bg-blue-500 px-3 py-1.5 text-sm text-white hover:bg-blue-600 disabled:opacity-50"
          >
            Create relationship
          </button>
        </div>
      </div>
    </div>
  );
}
