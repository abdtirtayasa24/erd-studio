import { describe, it, expect } from 'vitest';
import { validateProject, validateTable } from './validation';
import type { Project, Table, Column, Relationship } from './types';

describe('Validation', () => {
  const createColumn = (overrides: Partial<Column> = {}): Column => ({
    id: 'col-1',
    name: 'name',
    dataType: 'varchar',
    isPrimaryKey: false,
    isForeignKey: false,
    isNullable: true,
    isUnique: false,
    isAutoIncrement: false,
    ...overrides,
  });

  const createTable = (overrides: Partial<Table> = {}): Table => ({
    id: 'table-1',
    name: 'users',
    position: { x: 0, y: 0 },
    columns: [createColumn()],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  });

  const createProject = (overrides: Partial<Project> = {}): Project => ({
    id: 'project-1',
    name: 'Test Project',
    tables: [createTable()],
    relationships: [],
    settings: {
      defaultDialect: 'postgres',
      namingConvention: 'snake_case',
      quoteIdentifiers: false,
      includeDropStatements: false,
      includeComments: true,
      includeIndexes: true,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  });

  describe('validateProject', () => {
    it('returns warnings for duplicate table names', () => {
      const project = createProject({
        tables: [
          createTable({ id: 't1', name: 'users' }),
          createTable({ id: 't2', name: 'users' }),
        ],
      });

      const warnings = validateProject(project);

      const duplicateWarnings = warnings.filter(
        (w) => w.message.includes('Duplicate table name')
      );
      // Each duplicate generates 2 warnings (one for each table referencing the duplicate)
      expect(duplicateWarnings.length).toBeGreaterThanOrEqual(1);
    });

    it('returns warnings for duplicate column names in a table', () => {
      const project = createProject({
        tables: [
          createTable({
            columns: [
              createColumn({ id: 'c1', name: 'email' }),
              createColumn({ id: 'c2', name: 'email' }),
            ],
          }),
        ],
      });

      const warnings = validateProject(project);

      const duplicateWarnings = warnings.filter(
        (w) => w.message.includes('Duplicate column name')
      );
      expect(duplicateWarnings.length).toBeGreaterThanOrEqual(1);
    });

    it('returns warnings for reserved SQL keywords', () => {
      const project = createProject({
        tables: [createTable({ name: 'SELECT' })],
      });

      const warnings = validateProject(project);

      const reservedWarnings = warnings.filter(
        (w) => w.type === 'naming'
      );
      expect(reservedWarnings).toHaveLength(1);
    });

    it('returns warnings for tables without primary keys', () => {
      const project = createProject({
        tables: [
          createTable({
            columns: [createColumn({ isPrimaryKey: false })],
          }),
        ],
      });

      const warnings = validateProject(project);
      const pkWarnings = warnings.filter(
        (w) => w.message.toLowerCase().includes('primary key') || w.message.includes('no primary key')
      );
      expect(pkWarnings.length).toBeGreaterThanOrEqual(1);
    });

    it('returns relationship compatibility warnings', () => {
      const parent = createTable({
        id: 'parent',
        name: 'users',
        columns: [createColumn({ id: 'u1', name: 'id', dataType: 'integer', isPrimaryKey: true, isUnique: true, isNullable: false })],
      });
      const child = createTable({
        id: 'child',
        name: 'posts',
        columns: [createColumn({ id: 'p1', name: 'user_id', dataType: 'varchar', length: 10, isNullable: false })],
      });
      const relationship: Relationship = {
        id: 'rel-1',
        sourceTableId: 'child',
        sourceColumnId: 'p1',
        targetTableId: 'parent',
        targetColumnId: 'u1',
        type: 'many-to-one',
      };

      const warnings = validateProject(createProject({ tables: [parent, child], relationships: [relationship] }));
      expect(warnings.some((warning) => warning.type === 'compatibility')).toBe(true);
    });
  });

  describe('validateTable', () => {
    it('returns warning for empty table name', () => {
      const project = createProject();
      const table = createTable({ name: '' });

      const warnings = validateTable(table, project);

      const emptyNameWarnings = warnings.filter(
        (w) => w.message.includes('required')
      );
      expect(emptyNameWarnings).toHaveLength(1);
    });

    it('returns warning for duplicate column names', () => {
      const project = createProject();
      const table = createTable({
        columns: [
          createColumn({ id: 'c1', name: 'name' }),
          createColumn({ id: 'c2', name: 'name' }),
        ],
      });

      const warnings = validateTable(table, project);

      const duplicateWarnings = warnings.filter(
        (w) => w.message.includes('Duplicate')
      );
      // Each duplicate generates warnings for both columns
      expect(duplicateWarnings.length).toBeGreaterThanOrEqual(1);
    });

    it('returns warning for invalid data type', () => {
      const project = createProject();
      const table = createTable({
        columns: [createColumn({ dataType: 'invalid_type' as any })],
      });

      const warnings = validateTable(table, project);

      const invalidTypeWarnings = warnings.filter(
        (w) => w.message.includes('Invalid data type')
      );
      expect(invalidTypeWarnings).toHaveLength(1);
    });

    it('returns warning for auto-increment on non-integer type', () => {
      const project = createProject();
      const table = createTable({
        columns: [
          createColumn({
            dataType: 'varchar',
            isAutoIncrement: true,
          }),
        ],
      });

      const warnings = validateTable(table, project);

      const aiWarnings = warnings.filter(
        (w) => w.type === 'compatibility'
      );
      expect(aiWarnings).toHaveLength(1);
    });
  });
});