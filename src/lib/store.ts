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

  setProject: (project: Project) => void;
  markSaved: () => void;
  newProject: () => void;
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

export const useProjectStore = create<ProjectState>((set, get) => ({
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

  setProject: (project) => set({ project: syncForeignKeyFlags(project), hasUnsavedChanges: false }),
  markSaved: () => set({ hasUnsavedChanges: false }),
  newProject: () => set({ project: createDefaultProject(), selectedItem: { type: "none" }, pendingRelationship: null, hasUnsavedChanges: true }),

  updateProjectName: (name) =>
    set((state) => ({
      project: { ...state.project, name, updatedAt: new Date().toISOString() },
      hasUnsavedChanges: true,
    })),

  updateProjectSettings: (newSettings) =>
    set((state) => ({
      project: {
        ...state.project,
        settings: { ...state.project.settings, ...newSettings },
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    })),

  addTable: (position) => {
    const newTable = createDefaultTable(position);
    set((state) => ({
      project: {
        ...state.project,
        tables: [...state.project.tables, newTable],
        updatedAt: new Date().toISOString(),
      },
      selectedItem: { type: "table", tableId: newTable.id },
      hasUnsavedChanges: true,
    }));
  },

  updateTable: (tableId, updates) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) =>
          table.id === tableId ? { ...table, ...updates, updatedAt: new Date().toISOString() } : table
        ),
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    })),

  deleteTable: (tableId) =>
    set((state) => ({
      project: syncForeignKeyFlags({
        ...state.project,
        tables: state.project.tables.filter((table) => table.id !== tableId),
        relationships: state.project.relationships.filter(
          (relationship) => relationship.sourceTableId !== tableId && relationship.targetTableId !== tableId
        ),
        updatedAt: new Date().toISOString(),
      }),
      selectedItem: { type: "none" },
      hasUnsavedChanges: true,
    })),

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

    set((current) => ({
      project: {
        ...current.project,
        tables: [...current.project.tables, newTable],
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    }));
  },

  moveTable: (tableId, position) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) => (table.id === tableId ? { ...table, position } : table)),
      },
      hasUnsavedChanges: true,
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

    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) =>
          table.id === tableId ? { ...table, columns: [...table.columns, newColumn], updatedAt: new Date().toISOString() } : table
        ),
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    }));
  },

  updateColumn: (tableId, columnId, updates) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                columns: table.columns.map((column) => (column.id === columnId ? { ...column, ...updates } : column)),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    })),

  deleteColumn: (tableId, columnId) =>
    set((state) => ({
      project: syncForeignKeyFlags({
        ...state.project,
        tables: state.project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                columns: table.columns.filter((column) => column.id !== columnId),
                indexes: (table.indexes ?? []).map((index) => ({
                  ...index,
                  columnIds: index.columnIds.filter((id) => id !== columnId),
                })).filter((index) => index.columnIds.length > 0),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        relationships: state.project.relationships.filter(
          (relationship) => relationship.sourceColumnId !== columnId && relationship.targetColumnId !== columnId
        ),
        updatedAt: new Date().toISOString(),
      }),
      hasUnsavedChanges: true,
    })),

  reorderColumns: (tableId, fromIndex, toIndex) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) => {
          if (table.id !== tableId) return table;
          const columns = [...table.columns];
          const [removed] = columns.splice(fromIndex, 1);
          columns.splice(toIndex, 0, removed);
          return { ...table, columns, updatedAt: new Date().toISOString() };
        }),
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    })),

  addIndex: (tableId) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) =>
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
      },
      hasUnsavedChanges: true,
    })),

  updateIndex: (tableId, indexId, updates) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                indexes: (table.indexes ?? []).map((index) => (index.id === indexId ? { ...index, ...updates } : index)),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    })),

  deleteIndex: (tableId, indexId) =>
    set((state) => ({
      project: {
        ...state.project,
        tables: state.project.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                indexes: (table.indexes ?? []).filter((index) => index.id !== indexId),
                updatedAt: new Date().toISOString(),
              }
            : table
        ),
        updatedAt: new Date().toISOString(),
      },
      hasUnsavedChanges: true,
    })),

  addRelationship: (relationship) =>
    set((state) => ({
      project: syncForeignKeyFlags({
        ...state.project,
        relationships: [...state.project.relationships, { ...relationship, id: uuidv4() }],
        updatedAt: new Date().toISOString(),
      }),
      pendingRelationship: null,
      hasUnsavedChanges: true,
    })),

  updateRelationship: (relationshipId, updates) =>
    set((state) => ({
      project: syncForeignKeyFlags({
        ...state.project,
        relationships: state.project.relationships.map((relationship) =>
          relationship.id === relationshipId ? { ...relationship, ...updates } : relationship
        ),
        updatedAt: new Date().toISOString(),
      }),
      hasUnsavedChanges: true,
    })),

  deleteRelationship: (relationshipId) =>
    set((state) => ({
      project: syncForeignKeyFlags({
        ...state.project,
        relationships: state.project.relationships.filter((relationship) => relationship.id !== relationshipId),
        updatedAt: new Date().toISOString(),
      }),
      selectedItem: state.selectedItem.relationshipId === relationshipId ? { type: "none" } : state.selectedItem,
      hasUnsavedChanges: true,
    })),

  openRelationshipModal: (sourceTableId, targetTableId) => set({ pendingRelationship: { sourceTableId, targetTableId } }),
  closeRelationshipModal: () => set({ pendingRelationship: null }),

  setSelection: (selection) => set({ selectedItem: selection }),
  clearSelection: () => set({ selectedItem: { type: "none" } }),

  toggleLeftSidebar: () => set((state) => ({ leftSidebarOpen: !state.leftSidebarOpen })),
  toggleRightSidebar: () => set((state) => ({ rightSidebarOpen: !state.rightSidebarOpen })),
  toggleSqlPanel: () => set((state) => ({ sqlPanelOpen: !state.sqlPanelOpen })),
  setSqlDialect: (dialect) => set({ sqlDialect: dialect }),
  setSqlScope: (scope) => set({ sqlScope: scope }),
}));