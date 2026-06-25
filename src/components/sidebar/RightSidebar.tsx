"use client";

import { useCallback, useMemo } from "react";
import { useProjectStore } from "@/lib/store";
import type { Column, LogicalDataType, Relationship } from "@/lib/types";

const DATA_TYPES: LogicalDataType[] = [
  "integer", "bigint", "smallint", "decimal", "float", "double",
  "boolean", "varchar", "text", "date", "datetime", "timestamp", "time",
  "uuid", "json",
];
const RELATIONSHIP_TYPES: Relationship["type"][] = ["many-to-one", "one-to-many", "one-to-one"];
const ACTION_OPTIONS: NonNullable<Relationship["onDelete"]>[] = ["CASCADE", "SET NULL", "RESTRICT", "NO ACTION"];

export default function RightSidebar() {
  const {
    project,
    selectedItem,
    updateTable,
    deleteTable,
    duplicateTable,
    addColumn,
    updateColumn,
    deleteColumn,
    updateRelationship,
    deleteRelationship,
    setSelection,
  } = useProjectStore();

  const selectedTable = useMemo(() => {
    if (selectedItem.type === "table" && selectedItem.tableId) {
      return project.tables.find((table) => table.id === selectedItem.tableId) ?? null;
    }
    if (selectedItem.type === "column" && selectedItem.tableId) {
      return project.tables.find((table) => table.id === selectedItem.tableId) ?? null;
    }
    return null;
  }, [project.tables, selectedItem]);

  const selectedColumn = useMemo(() => {
    if (selectedItem.type === "column" && selectedItem.tableId && selectedItem.columnId) {
      return selectedTable?.columns.find((column) => column.id === selectedItem.columnId) ?? null;
    }
    return null;
  }, [selectedItem, selectedTable]);

  const selectedRelationship = useMemo(() => {
    if (selectedItem.type !== "relationship" || !selectedItem.relationshipId) return null;
    return project.relationships.find((relationship) => relationship.id === selectedItem.relationshipId) ?? null;
  }, [project.relationships, selectedItem]);

  const relationshipSourceTable = useMemo(
    () => project.tables.find((table) => table.id === selectedRelationship?.sourceTableId) ?? null,
    [project.tables, selectedRelationship?.sourceTableId]
  );
  const relationshipTargetTable = useMemo(
    () => project.tables.find((table) => table.id === selectedRelationship?.targetTableId) ?? null,
    [project.tables, selectedRelationship?.targetTableId]
  );

  const handleColumnToggle = useCallback((field: keyof Column) => {
    if (!selectedTable || !selectedColumn) return;
    updateColumn(selectedTable.id, selectedColumn.id, { [field]: !selectedColumn[field] });
  }, [selectedColumn, selectedTable, updateColumn]);

  if (selectedRelationship && relationshipSourceTable && relationshipTargetTable) {
    const sourceColumn = relationshipSourceTable.columns.find((column) => column.id === selectedRelationship.sourceColumnId);
    const targetColumn = relationshipTargetTable.columns.find((column) => column.id === selectedRelationship.targetColumnId);

    return (
      <div className="w-72 h-full overflow-auto border-l border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Relationship Details</h2>
            <button
              onClick={() => deleteRelationship(selectedRelationship.id)}
              className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-600 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400"
            >
              Delete
            </button>
          </div>

          <div className="space-y-3">
            <div className="rounded border border-slate-200 bg-white p-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {relationshipSourceTable.name}.{sourceColumn?.name} → {relationshipTargetTable.name}.{targetColumn?.name}
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Constraint name</label>
              <input
                value={selectedRelationship.name ?? ""}
                onChange={(event) => updateRelationship(selectedRelationship.id, { name: event.target.value || undefined })}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Type</label>
              <select
                value={selectedRelationship.type}
                onChange={(event) => updateRelationship(selectedRelationship.id, { type: event.target.value as Relationship["type"] })}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                {RELATIONSHIP_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">ON DELETE</label>
                <select
                  value={selectedRelationship.onDelete ?? "CASCADE"}
                  onChange={(event) => updateRelationship(selectedRelationship.id, { onDelete: event.target.value as Relationship["onDelete"] })}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                >
                  {ACTION_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">ON UPDATE</label>
                <select
                  value={selectedRelationship.onUpdate ?? "CASCADE"}
                  onChange={(event) => updateRelationship(selectedRelationship.id, { onUpdate: event.target.value as Relationship["onUpdate"] })}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                >
                  {ACTION_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedTable) {
    return (
      <div className="flex h-full w-72 items-center justify-center border-l border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
        <p className="text-sm text-slate-400 dark:text-slate-500">Select a table or relationship to edit</p>
      </div>
    );
  }

  return (
    <div className="w-72 h-full overflow-auto border-l border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-700">
        <h2 className="mb-3 text-sm font-semibold text-slate-600 dark:text-slate-300">Table Details</h2>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Name</label>
            <input
              type="text"
              value={selectedTable.name}
              onChange={(event) => updateTable(selectedTable.id, { name: event.target.value })}
              className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Description</label>
            <textarea
              value={selectedTable.description || ""}
              onChange={(event) => updateTable(selectedTable.id, { description: event.target.value })}
              rows={2}
              className="w-full resize-none rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => duplicateTable(selectedTable.id)}
              className="flex-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Duplicate
            </button>
            <button
              onClick={() => {
                if (confirm(`Delete table "${selectedTable.name}"?`)) deleteTable(selectedTable.id);
              }}
              className="flex-1 rounded border border-red-200 bg-red-50 px-2 py-1.5 text-xs text-red-600 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="border-b border-slate-200 p-4 dark:border-slate-700">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Columns</h2>
          <button onClick={() => addColumn(selectedTable.id)} className="rounded bg-blue-500 px-2 py-1 text-xs text-white hover:bg-blue-600">
            + Add
          </button>
        </div>

        <div className="space-y-1">
          {selectedTable.columns.map((column) => (
            <div
              key={column.id}
              onClick={() => setSelection({ type: "column", tableId: selectedTable.id, columnId: column.id })}
              className={`cursor-pointer rounded border px-2 py-1.5 text-sm transition-colors ${
                selectedItem.columnId === column.id
                  ? "border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/30"
                  : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-750"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{column.name}</span>
                <span className="text-xs text-slate-400 dark:text-slate-500">{column.dataType}</span>
                {column.isPrimaryKey && <span className="text-yellow-500">🔑</span>}
                {column.isForeignKey && <span className="text-blue-500">🔗</span>}
                {column.isAutoIncrement && <span className="text-blue-500">↑</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedColumn && (
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Column Details</h2>
            <button
              onClick={() => {
                if (confirm("Delete this column?")) deleteColumn(selectedTable.id, selectedColumn.id);
              }}
              className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-600 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400"
            >
              Delete
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Name</label>
              <input
                type="text"
                value={selectedColumn.name}
                onChange={(event) => updateColumn(selectedTable.id, selectedColumn.id, { name: event.target.value })}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Data Type</label>
              <select
                value={selectedColumn.dataType}
                onChange={(event) => updateColumn(selectedTable.id, selectedColumn.id, { dataType: event.target.value as LogicalDataType })}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                {DATA_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {(selectedColumn.dataType === "varchar" || selectedColumn.dataType === "decimal") && (
              <div>
                <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                  {selectedColumn.dataType === "varchar" ? "Length" : "Precision"}
                </label>
                <input
                  type="number"
                  value={selectedColumn.length || selectedColumn.precision || ""}
                  onChange={(event) => updateColumn(selectedTable.id, selectedColumn.id, { length: parseInt(event.target.value, 10) || undefined })}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>
            )}

            <div className="space-y-2 pt-2">
              {(["isPrimaryKey", "isNullable", "isUnique", "isAutoIncrement"] as const).map((field) => (
                <label key={field} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input type="checkbox" checked={selectedColumn[field]} onChange={() => handleColumnToggle(field)} className="rounded" />
                  {field === "isPrimaryKey"
                    ? "Primary Key"
                    : field === "isNullable"
                      ? "Nullable"
                      : field === "isUnique"
                        ? "Unique"
                        : "Auto Increment"}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
