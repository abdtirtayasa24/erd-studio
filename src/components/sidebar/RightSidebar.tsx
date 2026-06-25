"use client";

import { useCallback, useMemo } from "react";
import { useProjectStore } from "@/lib/store";
import type { Column, LogicalDataType } from "@/lib/types";

const DATA_TYPES: LogicalDataType[] = [
  "integer", "bigint", "smallint", "decimal", "float", "double",
  "boolean", "varchar", "text", "date", "datetime", "timestamp", "time",
  "uuid", "json",
];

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
  } = useProjectStore();

  // Get selected table
  const selectedTable = useMemo(() => {
    if (selectedItem.type === "table" && selectedItem.tableId) {
      return project.tables.find((t) => t.id === selectedItem.tableId);
    }
    return null;
  }, [selectedItem, project.tables]);

  // Get selected column
  const selectedColumn = useMemo(() => {
    if (selectedItem.type === "column" && selectedItem.tableId && selectedItem.columnId) {
      const table = project.tables.find((t) => t.id === selectedItem.tableId);
      return table?.columns.find((c) => c.id === selectedItem.columnId);
    }
    return null;
  }, [selectedItem, project.tables]);

  // Table handlers
  const handleTableNameChange = useCallback((name: string) => {
    if (selectedTable) {
      updateTable(selectedTable.id, { name });
    }
  }, [selectedTable, updateTable]);

  const handleTableDescriptionChange = useCallback((description: string) => {
    if (selectedTable) {
      updateTable(selectedTable.id, { description });
    }
  }, [selectedTable, updateTable]);

  const handleDeleteTable = useCallback(() => {
    if (selectedTable && confirm(`Delete table "${selectedTable.name}"?`)) {
      deleteTable(selectedTable.id);
    }
  }, [selectedTable, deleteTable]);

  const handleDuplicateTable = useCallback(() => {
    if (selectedTable) {
      duplicateTable(selectedTable.id);
    }
  }, [selectedTable, duplicateTable]);

  // Column handlers
  const handleColumnNameChange = useCallback((name: string) => {
    if (selectedTable && selectedItem.columnId) {
      updateColumn(selectedTable.id, selectedItem.columnId, { name });
    }
  }, [selectedTable, selectedItem.columnId, updateColumn]);

  const handleColumnTypeChange = useCallback((dataType: LogicalDataType) => {
    if (selectedTable && selectedItem.columnId) {
      updateColumn(selectedTable.id, selectedItem.columnId, { dataType });
    }
  }, [selectedTable, selectedItem.columnId, updateColumn]);

  const handleColumnLengthChange = useCallback((length: number | undefined) => {
    if (selectedTable && selectedItem.columnId) {
      updateColumn(selectedTable.id, selectedItem.columnId, { length: length || undefined });
    }
  }, [selectedTable, selectedItem.columnId, updateColumn]);

  const handleColumnToggle = useCallback((field: keyof Column) => {
    if (selectedTable && selectedItem.columnId) {
      const column = selectedTable.columns.find((c) => c.id === selectedItem.columnId);
      if (column) {
        updateColumn(selectedTable.id, selectedItem.columnId, { [field]: !column[field] });
      }
    }
  }, [selectedTable, selectedItem.columnId, updateColumn]);

  const handleDeleteColumn = useCallback(() => {
    if (selectedTable && selectedItem.columnId && confirm("Delete this column?")) {
      deleteColumn(selectedTable.id, selectedItem.columnId);
    }
  }, [selectedTable, selectedItem.columnId, deleteColumn]);

  // No selection
  if (!selectedTable) {
    return (
      <div className="w-72 h-full bg-slate-50 dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 flex items-center justify-center">
        <p className="text-slate-400 dark:text-slate-500 text-sm">
          Select a table to edit
        </p>
      </div>
    );
  }

  return (
    <div className="w-72 h-full bg-slate-50 dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 overflow-auto">
      {/* Table details */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">Table Details</h2>
        
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Name</label>
            <input
              type="text"
              value={selectedTable.name}
              onChange={(e) => handleTableNameChange(e.target.value)}
              className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>
          
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Description</label>
            <textarea
              value={selectedTable.description || ""}
              onChange={(e) => handleTableDescriptionChange(e.target.value)}
              rows={2}
              className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={handleDuplicateTable}
              className="flex-1 px-2 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
            >
              Duplicate
            </button>
            <button
              onClick={handleDeleteTable}
              className="flex-1 px-2 py-1.5 text-xs bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Columns list */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Columns</h2>
          <button
            onClick={() => addColumn(selectedTable.id)}
            className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            + Add
          </button>
        </div>
        
        <div className="space-y-1">
          {selectedTable.columns.map((column) => (
            <div
              key={column.id}
              onClick={() => useProjectStore.getState().setSelection({ type: "column", tableId: selectedTable.id, columnId: column.id })}
              className={`px-2 py-1.5 text-sm border rounded cursor-pointer transition-colors ${
                selectedItem.columnId === column.id
                  ? "bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{column.name}</span>
                <span className="text-xs text-slate-400 dark:text-slate-500">{column.dataType}</span>
                {column.isPrimaryKey && <span className="text-yellow-500">🔑</span>}
                {column.isAutoIncrement && <span className="text-blue-500">↑</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Column details */}
      {selectedColumn && (
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Column Details</h2>
            <button
              onClick={handleDeleteColumn}
              className="text-xs px-2 py-1 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400"
            >
              Delete
            </button>
          </div>
          
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Name</label>
              <input
                type="text"
                value={selectedColumn.name}
                onChange={(e) => handleColumnNameChange(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
            </div>
            
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Data Type</label>
              <select
                value={selectedColumn.dataType}
                onChange={(e) => handleColumnTypeChange(e.target.value as LogicalDataType)}
                className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                {DATA_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            
            {(selectedColumn.dataType === "varchar" || selectedColumn.dataType === "decimal") && (
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {selectedColumn.dataType === "varchar" ? "Length" : "Precision"}
                </label>
                <input
                  type="number"
                  value={selectedColumn.length || selectedColumn.precision || ""}
                  onChange={(e) => handleColumnLengthChange(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                />
              </div>
            )}
            
            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={selectedColumn.isPrimaryKey}
                  onChange={() => handleColumnToggle("isPrimaryKey")}
                  className="rounded"
                />
                Primary Key
              </label>
              
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={selectedColumn.isNullable}
                  onChange={() => handleColumnToggle("isNullable")}
                  className="rounded"
                />
                Nullable
              </label>
              
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={selectedColumn.isUnique}
                  onChange={() => handleColumnToggle("isUnique")}
                  className="rounded"
                />
                Unique
              </label>
              
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={selectedColumn.isAutoIncrement}
                  onChange={() => handleColumnToggle("isAutoIncrement")}
                  className="rounded"
                />
                Auto Increment
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}