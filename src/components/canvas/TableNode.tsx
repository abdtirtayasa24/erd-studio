"use client";

import { memo, useCallback } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { Table } from "@/lib/types";
import { useProjectStore } from "@/lib/store";

interface TableNodeData {
  table: Table;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TableNode(props: any) {
  const { id, data } = props as { id: string; data: TableNodeData };
  const { table } = data;
  const { selectedItem, setSelection } = useProjectStore();
  
  const isSelected = selectedItem.type === "table" && selectedItem.tableId === table.id;
  
  const handleClick = useCallback(() => {
    setSelection({ type: "table", tableId: table.id });
  }, [setSelection, table.id]);
  
  return (
    <div
      className={`min-w-[200px] bg-white dark:bg-slate-800 rounded-lg shadow-lg border-2 transition-colors ${
        isSelected
          ? "border-blue-500 ring-2 ring-blue-200"
          : "border-slate-300 dark:border-slate-600"
      }`}
      onClick={handleClick}
    >
      {/* Header */}
      <div className="px-3 py-2 bg-slate-100 dark:bg-slate-700 rounded-t-lg border-b border-slate-300 dark:border-slate-600">
        <div className="flex items-center gap-2">
          <Handle
            type="target"
            position={Position.Left}
            className="!w-2 !h-2 !bg-blue-400"
            id="rel-source"
          />
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {table.name}
          </span>
          <Handle
            type="source"
            position={Position.Right}
            className="!w-2 !h-2 !bg-blue-400"
            id="rel-target"
          />
        </div>
        {table.description && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            {table.description}
          </div>
        )}
      </div>
      
      {/* Columns */}
      <div className="py-1">
        {table.columns.map((column) => (
          <div
            key={column.id}
            className="px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-750"
          >
            {/* Column indicators */}
            <div className="flex gap-0.5">
              {column.isPrimaryKey && (
                <span className="text-yellow-500" title="Primary Key">
                  🔑
                </span>
              )}
              {column.isForeignKey && (
                <span className="text-blue-500" title="Foreign Key">
                  🔗
                </span>
              )}
              {column.isUnique && !column.isPrimaryKey && (
                <span className="text-green-500" title="Unique">
                  📇
                </span>
              )}
            </div>
            
            {/* Column name */}
            <span className="text-sm text-slate-700 dark:text-slate-200 flex-1 truncate">
              {column.name}
            </span>
            
            {/* Column type */}
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {column.dataType}
              {column.length ? `(${column.length})` : ""}
              {column.isAutoIncrement && " ↑"}
            </span>
          </div>
        ))}
        
        {table.columns.length === 0 && (
          <div className="px-3 py-2 text-sm text-slate-400 italic">
            No columns
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(TableNode);