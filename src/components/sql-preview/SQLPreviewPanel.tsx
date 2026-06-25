"use client";

import { useEffect, useRef, useMemo, useCallback } from "react";
import { EditorView, basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import { useProjectStore } from "@/lib/store";
import { generateSQL } from "@/lib/sql-generator";
import { validateProject } from "@/lib/validation";

export default function SQLPreviewPanel() {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  
  const {
    project,
    selectedItem,
    sqlDialect,
    sqlScope,
    setSqlDialect,
    setSqlScope,
  } = useProjectStore();

  // Determine which tables to generate SQL for
  const tableId = useMemo(() => {
    if ((sqlScope === "table" || sqlScope === "table-relationships") && selectedItem.type === "table") {
      return selectedItem.tableId;
    }
    if (sqlScope === "table-relationships" && selectedItem.type === "relationship") {
      const relationship = project.relationships.find((item) => item.id === selectedItem.relationshipId);
      return relationship?.sourceTableId;
    }
    return undefined;
  }, [project.relationships, sqlScope, selectedItem]);

  // Generate SQL
  const { sql, warnings } = useMemo(() => {
    const result = generateSQL(
      {
        dialect: sqlDialect,
        tables: project.tables,
        relationships: project.relationships,
        options: {
          includeComments: project.settings.includeComments,
          includeIndexes: project.settings.includeIndexes,
          quoteIdentifiers: project.settings.quoteIdentifiers,
          postgresIdentityMode: "identity",
        },
      },
      tableId,
      sqlScope === "table-relationships"
    );
    
    // Also get validation warnings
    const validationWarnings = validateProject(project);
    
    return {
      sql: result.sql,
      warnings: [...result.warnings, ...validationWarnings],
    };
  }, [project, sqlDialect, sqlScope, tableId]);

  // Update editor when SQL changes
  useEffect(() => {
    if (!editorRef.current) return;
    
    // Clean up existing view
    if (viewRef.current) {
      viewRef.current.destroy();
    }
    
    const state = EditorState.create({
      doc: sql || "-- No tables yet. Add a table to generate SQL.",
      extensions: [
        basicSetup,
        EditorView.editable.of(false),
        EditorView.theme({
          "&": {
            height: "100%",
            fontSize: "13px",
          },
          ".cm-scroller": {
            overflow: "auto",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
          },
          ".cm-content": {
            padding: "8px 0",
          },
          ".cm-gutters": {
            backgroundColor: "#f8fafc",
            borderRight: "1px solid #e2e8f0",
          },
        }),
      ],
    });
    
    viewRef.current = new EditorView({
      state,
      parent: editorRef.current,
    });
    
    return () => {
      if (viewRef.current) {
        viewRef.current.destroy();
      }
    };
  }, [sql, sqlDialect]);

  // Copy to clipboard
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(sql);
      alert("SQL copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }, [sql]);

  // Download SQL file
  const handleDownload = useCallback(() => {
    const blob = new Blob([sql], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "_")}_${sqlDialect}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  }, [sql, project.name, sqlDialect]);

  return (
    <div className="h-64 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex flex-col">
      {/* Toolbar */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">SQL Preview</span>
          
          {/* Dialect selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Dialect:</label>
            <select
              value={sqlDialect}
              onChange={(e) => setSqlDialect(e.target.value as "mysql" | "postgres")}
              className="text-xs px-2 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200"
            >
              <option value="postgres">PostgreSQL</option>
              <option value="mysql">MySQL</option>
            </select>
          </div>
          
          {/* Scope selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Scope:</label>
            <select
              value={sqlScope}
              onChange={(e) => setSqlScope(e.target.value as "full" | "table" | "table-relationships")}
              className="text-xs px-2 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200"
            >
              <option value="full">Full Project</option>
              <option value="table">Selected Table</option>
              <option value="table-relationships">Table + Relationships</option>
            </select>
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-3 py-1 text-xs bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
          >
            📋 Copy
          </button>
          <button
            onClick={handleDownload}
            className="px-3 py-1 text-xs bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
          >
            💾 Download
          </button>
        </div>
      </div>
      
      {/* Editor */}
      <div className="flex-1 flex">
        <div ref={editorRef} className="flex-1 overflow-hidden" />
        
        {/* Warnings panel */}
        {warnings.length > 0 && (
          <div className="w-64 border-l border-slate-200 dark:border-slate-700 overflow-auto p-2 bg-yellow-50 dark:bg-yellow-900/20">
            <h3 className="text-xs font-semibold text-yellow-700 dark:text-yellow-400 mb-2">
              Warnings ({warnings.length})
            </h3>
            <div className="space-y-1">
              {warnings.map((warning, idx) => (
                <div
                  key={idx}
                  className="text-xs text-yellow-700 dark:text-yellow-400 p-1 bg-yellow-100 dark:bg-yellow-900/30 rounded"
                >
                  {warning.message}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}