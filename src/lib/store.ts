import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import type {
  CanvasSelection,
  Column,
  Index,
  Project,
  ProjectSettings,
  Relationship,
  SQLDialect,
  Table,
} from "@/lib/types";

const defaultSettings: ProjectSettings = {
  defaultDialect: "postgres",
  namingConvention: "snake_case",
  quoteIdentifiers: false,
  includeDropStatements: false,
  includeComments: true,
  includeIndexes: true,
};

const HISTORY_LIMIT = 50;

const syncForeignKeyFlags = (project: Project): Project => {
  const foreignKeyColumnIds = new Set(project.relationships.map((relationship) => relationship.sourceColumnId));

  return {
    ...project,
    tables: project.tables.map((table) => ({
      ...table,
      columns: table.columns.map((column) => ({
        ...column,
        isForeignKey: foreignKeyColumnIds.has(column.id),
      })),
    })),
  };
};

const createDefaultTable = (position: { x: number; y: number }): Table => {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    name: "new_table",
    position,
    columns: [
      {
        id: uuidv4(),
        name: "id",
        dataType: "integer",
        isPrimaryKey: true,
        isForeignKey: false,
        isNullable: false,
        isUnique: true,
        isAutoIncrement: true,
      },
    ],
    indexes: [],
    createdAt: now,
    updatedAt: now,
  };
};

const createDefaultProject = (): Project => {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    name: "Untitled Project",
    tables: [],
    relationships: [],
    settings: { ...defaultSettings },
    createdAt: now,
    updatedAt: now,
  };
};

type PendingRelationship = {
  sourceTableId: string;
  targetTableId: string;
};

type ProjectState = {
  project: Project;
  selectedItem: CanvasSelection;
  canvasZoom: number;
  canvasPan: { x: number; y: number };
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  sqlPanelOpen: boolean;
  sqlDialect: SQLDialect;
  sqlScope: "full" | "table" | "table-relationships";
  pendingRelationship: PendingRelationship | null;
  hasUnsavedChanges: boolean;
  historyPast: Project[];
  historyFuture: Project[];

  setProject: (project: Project) => void;
  markSaved: () => void;
  newProject: () => void;
  undo: () => void;
  redo: () => void;
  updateProjectName: (name: string) => void;
  updateProjectSettings: (settings: Partial<ProjectSettings>) => void;

  addTable: (position: { x: number; y: number }) => void;
  updateTable: (tableId: string, updates: Partial<Table>) => void;
  deleteTable: (tableId: string) => void;
  duplicateTable: (tableId: string) => void;
  moveTable: (tableId: string, position: { x: number; y: number }) => void;

  addColumn: (tableId: string) => void;
  updateColumn: (tableId: string, columnId: string, updates: Partial<Column>) => void;
  deleteColumn: (tableId: string, columnId: string) => void;
  reorderColumns: (tableId: string, fromIndex: number, toIndex: number) => void;

  addIndex: (tableId: string) => void;
  updateIndex: (tableId: string, indexId: string, updates: Partial<Index>) => void;
  deleteIndex: (tableId: string, indexId: string) => void;

  addRelationship: (relationship: Omit<Relationship, "id">) => void;
  updateRelationship: (relationshipId: string, updates: Partial<Relationship>) => void;
  deleteRelationship: (relationshipId: string) => void;
  openRelationshipModal: (sourceTableId: string, targetTableId: string) => void;
  closeRelationshipModal: () => void;

  setSelection: (selection: CanvasSelection) => void;
  clearSelection: () => void;

  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  toggleSqlPanel: () => void;
  setSqlDialect: (dialect: SQLDialect) => void;
  setSqlScope: (scope: "full" | "table" | "table-relationships") => void;
};

const pushHistory = (history: Project[], project: Project) => [...history, project].slice(-HISTORY_LIMIT);

export const useProjectStore = create<ProjectState>((set, get) => {
  const commitProject = (
    updater: (project: Project) => Project,
    options?: { selection?: CanvasSelection; clearFuture?: boolean; pendingRelationship?: PendingRelationship | null }
  ) => {
    set((state) => {
      const nextProject = syncForeignKeyFlags(updater(state.project));
      return {
        project: nextProject,
        selectedItem: options?.selection ?? state.selectedItem,
        pendingRelationship: options?.pendingRelationship ?? state.pendingRelationship,
        hasUnsavedChanges: true,
        historyPast: pushHistory(state.historyPast, state.project),
        historyFuture: options?.clearFuture === false ? state.historyFuture : [],
      };
    });
  };

  return {
    project: createDefaultProject(),
    selectedItem: { type: "none" },
    canvasZoom: 1,
    canvasPan: { x: 0, y: 0 },
    leftSidebarOpen: true,
    rightSidebarOpen: true,
    sqlPanelOpen: true,
    sqlDialect: "postgres",
    sqlScope: "full",
    pendingRelationship: null,
    hasUnsavedChanges: false,
    historyPast: [],
    historyFuture: [],

    setProject: (project) =>
      set({
        project: syncForeignKeyFlags(project),
        hasUnsavedChanges: false,
        historyPast: [],
        historyFuture: [],
        selectedItem: { type: "none" },
        pendingRelationship: null,
      }),

    markSaved: () => set({ hasUnsavedChanges: false }),

    newProject: () =>
      commitProject(
        () => createDefaultProject(),
        { selection: { type: "none" }, pendingRelationship: null }
      ),

    undo: () => {
      const state = get();
      const previous = state.historyPast[state.historyPast.length - 1];
      if (!previous) return;
      set({
        project: previous,
        selectedItem: { type: "none" },
        pendingRelationship: null,
        hasUnsavedChanges: true,
        historyPast: state.historyPast.slice(0, -1),
        historyFuture: [state.project, ...state.historyFuture].slice(0, HISTORY_LIMIT),
      });
    },

    redo: () => {
      const state = get();
      const next = state.historyFuture[0];
      if (!next) return;
      set({
        project: next,
        selectedItem: { type: "none" },
        pendingRelationship: null,
        hasUnsavedChanges: true,
        historyPast: pushHistory(state.historyPast, state.project),
        historyFuture: state.historyFuture.slice(1),
      });
    },

    updateProjectName: (name) =>
      commitProject((project) => ({ ...project, name, updatedAt: new Date().toISOString() })),

    updateProjectSettings: (newSettings) =>
      commitProject((project) => ({
        ...project,
        settings: { ...project.settings, ...newSettings },
        updatedAt: new Date().toISOString(),
      })),

    addTable: (position) => {
      const newTable = createDefaultTable(position);
      commitProject(
        (project) => ({
          ...project,
          tables: [...project.tables, newTable],
          updatedAt: new Date().toISOString(),
        }),
        { selection: { type: "table", tableId: newTable.id } }
      );
    },

    updateTable: (tableId, updates) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId ? { ...table, ...updates, updatedAt: new Date().toISOString() } : table
        ),
        updatedAt: new Date().toISOString(),
      })),

    deleteTable: (tableId) =>
      commitProject(
        (project) => ({
          ...project,
          tables: project.tables.filter((table) => table.id !== tableId),
          relationships: project.relationships.filter(
            (relationship) => relationship.sourceTableId !== tableId && relationship.targetTableId !== tableId
          ),
          updatedAt: new Date().toISOString(),
        }),
        { selection: { type: "none" } }
      ),

    duplicateTable: (tableId) => {
      const state = get();
      const table = state.project.tables.find((item) => item.id === tableId);
      if (!table) return;

      const now = new Date().toISOString();
      const newTable: Table = {
        ...table,
        id: uuidv4(),
        name: `${table.name}_copy`,
        position: { x: table.position.x + 50, y: table.position.y + 50 },
        columns: table.columns.map((column) => ({ ...column, id: uuidv4(), isForeignKey: false })),
        indexes: [],
        createdAt: now,
        updatedAt: now,
      };

      commitProject((project) => ({
        ...project,
        tables: [...project.tables, newTable],
        updatedAt: new Date().toISOString(),
      }));
    },

    moveTable: (tableId, position) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) => (table.id === tableId ? { ...table, position } : table)),
      })),

    addColumn: (tableId) => {
      const newColumn: Column = {
        id: uuidv4(),
        name: "new_column",
        dataType: "varchar",
        length: 255,
        isPrimaryKey: false,
        isForeignKey: false,
        isNullable: true,
        isUnique: false,
        isAutoIncrement: false,
      };

      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId ? { ...table, columns: [...table.columns, newColumn], updatedAt: new Date().toISOString() } : table
        ),
        updatedAt: new Date().toISOString(),
      }));
    },

    updateColumn: (tableId, columnId, updates) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                columns: table.columns.map((column) => (column.id === columnId ? { ...column, ...updates } : column)),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      })),

    deleteColumn: (tableId, columnId) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                columns: table.columns.filter((column) => column.id !== columnId),
                indexes: (table.indexes ?? [])
                  .map((index) => ({ ...index, columnIds: index.columnIds.filter((id) => id !== columnId) }))
                  .filter((index) => index.columnIds.length > 0),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        relationships: project.relationships.filter(
          (relationship) => relationship.sourceColumnId !== columnId && relationship.targetColumnId !== columnId
        ),
        updatedAt: new Date().toISOString(),
      })),

    reorderColumns: (tableId, fromIndex, toIndex) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) => {
          if (table.id !== tableId) return table;
          const columns = [...table.columns];
          const [removed] = columns.splice(fromIndex, 1);
          columns.splice(toIndex, 0, removed);
          return { ...table, columns, updatedAt: new Date().toISOString() };
        }),
        updatedAt: new Date().toISOString(),
      })),

    addIndex: (tableId) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                indexes: [
                  ...(table.indexes ?? []),
                  {
                    id: uuidv4(),
                    name: `idx_${table.name}_${table.columns[0]?.name ?? "column"}`,
                    columnIds: table.columns[0] ? [table.columns[0].id] : [],
                    isUnique: false,
                  },
                ],
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      })),

    updateIndex: (tableId, indexId, updates) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                indexes: (table.indexes ?? []).map((index) => (index.id === indexId ? { ...index, ...updates } : index)),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      })),

    deleteIndex: (tableId, indexId) =>
      commitProject((project) => ({
        ...project,
        tables: project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                indexes: (table.indexes ?? []).filter((index) => index.id !== indexId),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      })),

    addRelationship: (relationship) =>
      commitProject(
        (project) => ({
          ...project,
          relationships: [...project.relationships, { ...relationship, id: uuidv4() }],
          updatedAt: new Date().toISOString(),
        }),
        { pendingRelationship: null }
      ),

    updateRelationship: (relationshipId, updates) =>
      commitProject((project) => ({
        ...project,
        relationships: project.relationships.map((relationship) =>
          relationship.id === relationshipId ? { ...relationship, ...updates } : relationship
        ),
        updatedAt: new Date().toISOString(),
      })),

    deleteRelationship: (relationshipId) =>
      commitProject(
        (project) => ({
          ...project,
          relationships: project.relationships.filter((relationship) => relationship.id !== relationshipId),
          updatedAt: new Date().toISOString(),
        }),
        { selection: { type: "none" } }
      ),

    openRelationshipModal: (sourceTableId, targetTableId) => set({ pendingRelationship: { sourceTableId, targetTableId } }),
    closeRelationshipModal: () => set({ pendingRelationship: null }),

    setSelection: (selection) => set({ selectedItem: selection }),
    clearSelection: () => set({ selectedItem: { type: "none" } }),

    toggleLeftSidebar: () => set((state) => ({ leftSidebarOpen: !state.leftSidebarOpen })),
    toggleRightSidebar: () => set((state) => ({ rightSidebarOpen: !state.rightSidebarOpen })),
    toggleSqlPanel: () => set((state) => ({ sqlPanelOpen: !state.sqlPanelOpen })),
    setSqlDialect: (dialect) => set({ sqlDialect: dialect }),
    setSqlScope: (scope) => set({ sqlScope: scope }),
  };
});
