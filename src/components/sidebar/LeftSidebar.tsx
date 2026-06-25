"use client";

import { useState, useCallback } from "react";
import { useProjectStore } from "@/lib/store";
import { saveProject, getAllProjects, deleteProject, exportProjectToJSON, importProjectFromJSON } from "@/lib/persistence";

export default function LeftSidebar() {
  const { project, setProject, newProject, addTable, markSaved, hasUnsavedChanges, undo, redo, historyPast, historyFuture, setSelection } = useProjectStore();
  const [savedProjects, setSavedProjects] = useState<Array<{ id: string; name: string; updatedAt: string }>>([]);
  const [showProjectList, setShowProjectList] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importError, setImportError] = useState("");
  const [importText, setImportText] = useState("");

  // Load projects list
  const loadProjects = useCallback(async () => {
    const projects = await getAllProjects();
    setSavedProjects(projects.map((p) => ({ id: p.id, name: p.name, updatedAt: p.updatedAt })));
    setShowProjectList(true);
  }, []);

  // Save current project
  const handleSave = useCallback(async () => {
    await saveProject(project);
    markSaved();
    alert("Project saved!");
  }, [markSaved, project]);

  // Load a project
  const handleLoad = useCallback(async (id: string) => {
    const projects = await getAllProjects();
    const found = projects.find((p) => p.id === id);
    if (found) {
      setProject(found);
      setShowProjectList(false);
    }
  }, [setProject]);

  // Delete a project
  const handleDelete = useCallback(async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this project?")) {
      await deleteProject(id);
      loadProjects();
    }
  }, [loadProjects]);

  // Export to JSON
  const handleExport = useCallback(() => {
    const json = exportProjectToJSON(project);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [project]);

  // Import from JSON
  const handleImport = useCallback(() => {
    try {
      setImportError("");
      const imported = importProjectFromJSON(importText);
      setProject(imported);
      setShowImportModal(false);
      setImportText("");
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Invalid JSON");
    }
  }, [importText, setProject]);

  // Create new table
  const handleAddTable = useCallback(() => {
    addTable({ x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 });
  }, [addTable]);

  return (
    <div className="w-64 h-full bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">ERD Studio</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}</p>
      </div>

      {/* Project actions */}
      <div className="p-3 space-y-2 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={newProject}
          className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
        >
          + New Project
        </button>
        
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            💾 Save
          </button>
          <button
            onClick={loadProjects}
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            📂 Load
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={undo}
            disabled={historyPast.length === 0}
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50"
          >
            Undo
          </button>
          <button
            onClick={redo}
            disabled={historyFuture.length === 0}
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50"
          >
            Redo
          </button>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            Export
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            Import
          </button>
        </div>
      </div>

      {/* Table list */}
      <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Tables</h2>
          <button
            onClick={handleAddTable}
            className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            + Add
          </button>
        </div>
        
        <div className="space-y-1">
          {project.tables.map((table) => (
            <div
              key={table.id}
              onClick={() => setSelection({ type: "table", tableId: table.id })}
              className="px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <div className="font-medium text-slate-700 dark:text-slate-200">{table.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {table.columns.length} column{table.columns.length !== 1 ? "s" : ""}
              </div>
            </div>
          ))}
          
          {project.tables.length === 0 && (
            <div className="text-sm text-slate-400 italic p-2">
              No tables yet. Click "Add" or double-click the canvas.
            </div>
          )}
        </div>
      </div>

      {/* Project list modal */}
      {showProjectList && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-96 max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <h2 className="font-semibold text-slate-800 dark:text-slate-100">Saved Projects</h2>
              <button
                onClick={() => setShowProjectList(false)}
                className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                ✕
              </button>
            </div>
            <div className="p-4 overflow-auto max-h-[60vh]">
              {savedProjects.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400 text-sm">No saved projects</p>
              ) : (
                <div className="space-y-2">
                  {savedProjects.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => handleLoad(p.id)}
                      className="p-3 bg-slate-50 dark:bg-slate-700 rounded cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-slate-800 dark:text-slate-100">{p.name}</span>
                        <button
                          onClick={(e) => handleDelete(p.id, e)}
                          className="text-red-500 hover:text-red-700 text-xs"
                        >
                          Delete
                        </button>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(p.updatedAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Import modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-[500px] max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <h2 className="font-semibold text-slate-800 dark:text-slate-100">Import Project</h2>
              <button
                onClick={() => { setShowImportModal(false); setImportError(""); setImportText(""); }}
                className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                ✕
              </button>
            </div>
            <div className="p-4">
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Paste JSON here..."
                className="w-full h-48 p-3 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm font-mono"
              />
              {importError && (
                <p className="text-red-500 text-sm mt-2">{importError}</p>
              )}
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => { setShowImportModal(false); setImportError(""); setImportText(""); }}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImport}
                  disabled={!importText.trim()}
                  className="px-4 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                >
                  Import
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}