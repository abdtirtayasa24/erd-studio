# ERD Studio - Domain Context

## Project Overview
- **Name**: ERD Studio
- **Type**: Interactive database ERD designer web application
- **Core Value**: Visual design of relational database schemas with SQL DDL generation

## Architecture

### Layout (Three-Panel + Bottom)
- **Left Sidebar**: Project actions (new, save, load, export, import) and table list
- **Center Canvas**: React Flow interactive ERD canvas
- **Right Sidebar**: Details panel for selected entity (Table | Column | Relationship)
- **Bottom Panel**: SQL preview with CodeMirror editor

### Persistence
- **Multiple projects** stored locally via IndexedDB
- Project list in left sidebar for quick access
- JSON export/import for portability

## UX Decisions

### Relationship Creation
- Drag from relationship handle on table edge → select target from modal/dropdown
- Phase 2 implementation: drag from source table to target table, then pick source/target columns and FK actions in a modal

### Table Nodes
- Show table name + all columns visible on canvas
- Click to select, double-click to edit name inline

### Canvas Interactions
- Click empty space → deselect all
- Double-click empty space → create new table at position
- Relationship lines: solid=one-to-many, dashed=many-to-one, green=one-to-one
- Clicking an edge selects the relationship for editing in the right sidebar
- Undo/redo is snapshot-based across project mutations

### Validation
- Real-time inline for critical errors (duplicates, missing required)
- Warnings in SQL preview panel (reserved keywords, FK compatibility)
- Import: validate all before loading

### Defaults
- New table → auto-add `id` column (INTEGER, PK, auto-increment)
- New relationship → CASCADE for both ON DELETE and ON UPDATE
- Project settings → postgres, snake_case, no quotes, no DROP, comments=true
- Tables can define manual indexes; unique indexes become UNIQUE constraints in SQL

### Auto-save
- Debounced 2-3 seconds after last edit
- Warn on close with unsaved changes
- Phase 3A implementation writes to IndexedDB automatically and keeps manual save/export/load actions
- Keyboard shortcuts: Save = Ctrl/Cmd+S, Undo = Ctrl/Cmd+Z, Redo = Ctrl/Cmd+Shift+Z, Delete removes current selection, Escape clears selection

## Terms

| Term | Definition |
|------|------------|
| Project | Container for tables, relationships, settings |
| Table | Database table with columns, position on canvas |
| Column | Table field with logical type or custom SQL type, plus constraints |
| Relationship | FK link between tables with cardinality |