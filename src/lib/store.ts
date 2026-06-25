import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import type {
  Project,
  Table,
  Column,
  Relationship,
  ProjectSettings,
  CanvasSelection,
  SQLDialect,
} from "@/lib/types";

// Default project settings
const defaultSettings: ProjectSettings = {
  defaultDialect: "postgres",
  namingConvention: "snake_case",
  quoteIdentifiers: false,
  includeDropStatements: false,
  includeComments: true,
  includeIndexes: true,
};

// Create a default table with id column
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
    createdAt: now,
    updatedAt: now,
  };
};

// Create a default project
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

type ProjectState = {
  // Project data
  project: Project;
  
  // Canvas state
  selectedItem: CanvasSelection;
  canvasZoom: number;
  canvasPan: { x: number; y: number };
  
  // UI state
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  sqlPanelOpen: boolean;
  sqlDialect: SQLDialect;
  sqlScope: "full" | "table" | "table-relationships";
  
  // Project actions
  setProject: (project: Project) => void;
  newProject: () => void;
  updateProjectName: (name: string) => void;
  updateProjectSettings: (settings: Partial<ProjectSettings>) => void;
  
  // Table actions
  addTable: (position: { x: number; y: number }) => void;
  updateTable: (tableId: string, updates: Partial<Table>) => void;
  deleteTable: (tableId: string) => void;
  duplicateTable: (tableId: string) => void;
  moveTable: (tableId: string, position: { x: number; y: number }) => void;
  
  // Column actions
  addColumn: (tableId: string) => void;
  updateColumn: (tableId: string, columnId: string, updates: Partial<Column>) => void;
  deleteColumn: (tableId: string, columnId: string) => void;
  reorderColumns: (tableId: string, fromIndex: number, toIndex: number) => void;
  
  // Relationship actions
  addRelationship: (relationship: Omit<Relationship, "id">) => void;
  updateRelationship: (relationshipId: string, updates: Partial<Relationship>) => void;
  deleteRelationship: (relationshipId: string) => void;
  
  // Selection actions
  setSelection: (selection: CanvasSelection) => void;
  clearSelection: () => void;
  
  // UI actions
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  toggleSqlPanel: () => void;
  setSqlDialect: (dialect: SQLDialect) => void;
  setSqlScope: (scope: "full" | "table" | "table-relationships") => void;
};

export const useProjectStore = create<ProjectState>((set, get) => ({
  // Initial state
  project: createDefaultProject(),
  selectedItem: { type: "none" },
  canvasZoom: 1,
  canvasPan: { x: 0, y: 0 },
  leftSidebarOpen: true,
  rightSidebarOpen: true,
  sqlPanelOpen: true,
  sqlDialect: "postgres",
  sqlScope: "full",
  
  // Project actions
  setProject: (project) => set({ project }),
  
  newProject: () => set({ project: createDefaultProject(), selectedItem: { type: "none" } }),
  
  updateProjectName: (name) => set((state) => ({
    project: {
      ...state.project,
      name,
      updatedAt: new Date().toISOString(),
    },
  })),
  
  updateProjectSettings: (newSettings) => set((state) => ({
    project: {
      ...state.project,
      settings: { ...state.project.settings, ...newSettings },
      updatedAt: new Date().toISOString(),
    },
  })),
  
  // Table actions
  addTable: (position) => {
    const newTable = createDefaultTable(position);
    set((state) => ({
      project: {
        ...state.project,
        tables: [...state.project.tables, newTable],
        updatedAt: new Date().toISOString(),
      },
      selectedItem: { type: "table", tableId: newTable.id },
    }));
  },
  
  updateTable: (tableId, updates) => set((state) => ({
    project: {
      ...state.project,
      tables: state.project.tables.map((t) =>
        t.id === tableId
          ? { ...t, ...updates, updatedAt: new Date().toISOString() }
          : t
      ),
      updatedAt: new Date().toISOString(),
    },
  })),
  
  deleteTable: (tableId) => set((state) => {
    // Also remove relationships involving this table
    const relationships = state.project.relationships.filter(
      (r) => r.sourceTableId !== tableId && r.targetTableId !== tableId
    );
    return {
      project: {
        ...state.project,
        tables: state.project.tables.filter((t) => t.id !== tableId),
        relationships,
        updatedAt: new Date().toISOString(),
      },
      selectedItem: { type: "none" },
    };
  }),
  
  duplicateTable: (tableId) => {
    const state = get();
    const table = state.project.tables.find((t) => t.id === tableId);
    if (!table) return;
    
    const now = new Date().toISOString();
    const newTable: Table = {
      ...table,
      id: uuidv4(),
      name: `${table.name}_copy`,
      position: { x: table.position.x + 50, y: table.position.y + 50 },
      columns: table.columns.map((c) => ({ ...c, id: uuidv4() })),
      createdAt: now,
      updatedAt: now,
    };
    
    set((state) => ({
      project: {
        ...state.project,
        tables: [...state.project.tables, newTable],
        updatedAt: new Date().toISOString(),
      },
    }));
  },
  
  moveTable: (tableId, position) => set((state) => ({
    project: {
      ...state.project,
      tables: state.project.tables.map((t) =>
        t.id === tableId ? { ...t, position } : t
      ),
    },
  })),
  
  // Column actions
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
        tables: state.project.tables.map((t) =>
          t.id === tableId
            ? { ...t, columns: [...t.columns, newColumn], updatedAt: new Date().toISOString() }
            : t
        ),
        updatedAt: new Date().toISOString(),
      },
    }));
  },
  
  updateColumn: (tableId, columnId, updates) => set((state) => ({
    project: {
      ...state.project,
      tables: state.project.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              columns: t.columns.map((c) =>
                c.id === columnId ? { ...c, ...updates } : c
              ),
              updatedAt: new Date().toISOString(),
            }
          : t
      ),
      updatedAt: new Date().toISOString(),
    },
  })),
  
  deleteColumn: (tableId, columnId) => set((state) => {
    // Also remove relationships involving this column
    const relationships = state.project.relationships.filter(
      (r) => r.sourceColumnId !== columnId && r.targetColumnId !== columnId
    );
    return {
      project: {
        ...state.project,
        tables: state.project.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                columns: t.columns.filter((c) => c.id !== columnId),
                updatedAt: new Date().toISOString(),
              }
            : t
        ),
        relationships,
        updatedAt: new Date().toISOString(),
      },
    };
  }),
  
  reorderColumns: (tableId, fromIndex, toIndex) => set((state) => ({
    project: {
      ...state.project,
      tables: state.project.tables.map((t) => {
        if (t.id !== tableId) return t;
        const columns = [...t.columns];
        const [removed] = columns.splice(fromIndex, 1);
        columns.splice(toIndex, 0, removed);
        return { ...t, columns, updatedAt: new Date().toISOString() };
      }),
      updatedAt: new Date().toISOString(),
    },
  })),
  
  // Relationship actions
  addRelationship: (relationship) => {
    const newRelationship: Relationship = {
      ...relationship,
      id: uuidv4(),
    };
    set((state) => ({
      project: {
        ...state.project,
        relationships: [...state.project.relationships, newRelationship],
        updatedAt: new Date().toISOString(),
      },
    }));
  },
  
  updateRelationship: (relationshipId, updates) => set((state) => ({
    project: {
      ...state.project,
      relationships: state.project.relationships.map((r) =>
        r.id === relationshipId ? { ...r, ...updates } : r
      ),
      updatedAt: new Date().toISOString(),
    },
  })),
  
  deleteRelationship: (relationshipId) => set((state) => ({
    project: {
      ...state.project,
      relationships: state.project.relationships.filter((r) => r.id !== relationshipId),
      updatedAt: new Date().toISOString(),
    },
  })),
  
  // Selection actions
  setSelection: (selection) => set({ selectedItem: selection }),
  clearSelection: () => set({ selectedItem: { type: "none" } }),
  
  // UI actions
  toggleLeftSidebar: () => set((state) => ({ leftSidebarOpen: !state.leftSidebarOpen })),
  toggleRightSidebar: () => set((state) => ({ rightSidebarOpen: !state.rightSidebarOpen })),
  toggleSqlPanel: () => set((state) => ({ sqlPanelOpen: !state.sqlPanelOpen })),
  setSqlDialect: (dialect) => set({ sqlDialect: dialect }),
  setSqlScope: (scope) => set({ sqlScope: scope }),
}));