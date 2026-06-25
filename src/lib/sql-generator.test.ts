import { describe, it, expect } from 'vitest';
import { generateSQL } from '../lib/sql-generator';
import type { Table, Column, Relationship } from '../lib/types';

describe('SQL Generator', () => {
  const createTable = (name: string, columns: Column[]): Table => ({
    id: `table-${name}`,
    name,
    position: { x: 0, y: 0 },
    columns,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  describe('generateSQL', () => {
    it('generates basic CREATE TABLE for PostgreSQL', () => {
      const table = createTable('users', [
        {
          id: 'col-1',
          name: 'id',
          dataType: 'integer',
          isPrimaryKey: true,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: true,
        },
        {
          id: 'col-2',
          name: 'email',
          dataType: 'varchar',
          length: 255,
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: false,
        },
        {
          id: 'col-3',
          name: 'name',
          dataType: 'varchar',
          length: 100,
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: true,
          isUnique: false,
          isAutoIncrement: false,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
      });

      expect(result.sql).toContain('CREATE TABLE');
      expect(result.sql).toContain('users');
      expect(result.sql).toContain('id');
      expect(result.sql).toContain('INTEGER');
      expect(result.sql).toContain('PRIMARY KEY');
    });

    it('generates MySQL syntax with AUTO_INCREMENT', () => {
      const table = createTable('posts', [
        {
          id: 'col-1',
          name: 'id',
          dataType: 'integer',
          isPrimaryKey: true,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: true,
        },
        {
          id: 'col-2',
          name: 'title',
          dataType: 'varchar',
          length: 200,
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: false,
          isUnique: false,
          isAutoIncrement: false,
        },
      ]);

      const result = generateSQL({
        dialect: 'mysql',
        tables: [table],
        relationships: [],
      });

      expect(result.sql).toContain('AUTO_INCREMENT');
      expect(result.sql).toContain('CREATE TABLE');
    });

    it('generates PostgreSQL identity columns', () => {
      const table = createTable('items', [
        {
          id: 'col-1',
          name: 'id',
          dataType: 'bigint',
          isPrimaryKey: true,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: true,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
        options: {
          postgresIdentityMode: 'identity',
        },
      });

      expect(result.sql).toContain('GENERATED ALWAYS AS IDENTITY');
    });

    it('includes NOT NULL constraint for non-nullable columns', () => {
      const table = createTable('test', [
        {
          id: 'col-1',
          name: 'nullable_col',
          dataType: 'varchar',
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: true,
          isUnique: false,
          isAutoIncrement: false,
        },
        {
          id: 'col-2',
          name: 'required_col',
          dataType: 'varchar',
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: false,
          isUnique: false,
          isAutoIncrement: false,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
      });

      expect(result.sql).toContain('nullable_col');
      expect(result.sql).toContain('required_col');
      expect(result.sql).toContain('NOT NULL');
    });

    it('generates warnings for tables without primary keys', () => {
      const table = createTable('no_pk', [
        {
          id: 'col-1',
          name: 'name',
          dataType: 'varchar',
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: true,
          isUnique: false,
          isAutoIncrement: false,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
      });

      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].type).toBe('validation');
      expect(result.warnings[0].message).toContain('no primary key');
    });

    it('generates warnings for auto-increment on non-integer types', () => {
      const table = createTable('test', [
        {
          id: 'col-1',
          name: 'id',
          dataType: 'varchar',
          isPrimaryKey: true,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: true,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
      });

      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].type).toBe('compatibility');
    });

    it('generates unique constraints', () => {
      const table = createTable('test', [
        {
          id: 'col-1',
          name: 'id',
          dataType: 'integer',
          isPrimaryKey: true,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: true,
        },
        {
          id: 'col-2',
          name: 'email',
          dataType: 'varchar',
          isPrimaryKey: false,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: false,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
      });

      expect(result.sql).toContain('UNIQUE');
    });

    it('supports quoting identifiers', () => {
      const table = createTable('order', [
        {
          id: 'col-1',
          name: 'id',
          dataType: 'integer',
          isPrimaryKey: true,
          isForeignKey: false,
          isNullable: false,
          isUnique: true,
          isAutoIncrement: true,
        },
      ]);

      const result = generateSQL({
        dialect: 'postgres',
        tables: [table],
        relationships: [],
        options: {
          quoteIdentifiers: true,
        },
      });

      // PostgreSQL uses double quotes
      expect(result.sql).toContain('"order"');
      expect(result.sql).toContain('"id"');
    });
  });
});