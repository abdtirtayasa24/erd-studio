// SQL Dialect type
export type SQLDialect = "mysql" | "postgres";

// Logical data types supported by the application
export type LogicalDataType =
  | "integer"
  | "bigint"
  | "smallint"
  | "decimal"
  | "float"
  | "double"
  | "boolean"
  | "varchar"
  | "text"
  | "date"
  | "datetime"
  | "timestamp"
  | "time"
  | "uuid"
  | "json"
  | "custom";

// Project settings
export type ProjectSettings = {
  defaultDialect: SQLDialect;
  namingConvention: "snake_case" | "camelCase" | "PascalCase";
  quoteIdentifiers: boolean;
  includeDropStatements: boolean;
  includeComments: boolean;
  includeIndexes: boolean;
};

// Column model
export type Column = {
  id: string;
  name: string;
  dataType: LogicalDataType;
  customDataType?: string;
  length?: number;
  precision?: number;
  scale?: number;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  isNullable: boolean;
  isUnique: boolean;
  isAutoIncrement: boolean;
  defaultValue?: string;
  comment?: string;
};

// Index model
export type Index = {
  id: string;
  name: string;
  columnIds: string[];
  isUnique: boolean;
};

// Table model
export type Table = {
  id: string;
  name: string;
  description?: string;
  position: {
    x: number;
    y: number;
  };
  columns: Column[];
  indexes?: Index[];
  createdAt: string;
  updatedAt: string;
};

// Relationship model
export type Relationship = {
  id: string;
  sourceTableId: string;
  sourceColumnId: string;
  targetTableId: string;
  targetColumnId: string;
  type: "one-to-one" | "one-to-many" | "many-to-one";
  onDelete?: "CASCADE" | "SET NULL" | "RESTRICT" | "NO ACTION";
  onUpdate?: "CASCADE" | "SET NULL" | "RESTRICT" | "NO ACTION";
  name?: string;
};

// Project model
export type Project = {
  id: string;
  name: string;
  description?: string;
  tables: Table[];
  relationships: Relationship[];
  settings: ProjectSettings;
  createdAt: string;
  updatedAt: string;
  version?: string;
};

// SQL generation options
export type SQLGenerationOptions = {
  includeDropStatements?: boolean;
  includeComments?: boolean;
  includeIndexes?: boolean;
  useIfNotExists?: boolean;
  quoteIdentifiers?: boolean;
  postgresIdentityMode?: "serial" | "identity";
};

// SQL generation input
export type GenerateSQLInput = {
  dialect: SQLDialect;
  tables: Table[];
  relationships: Relationship[];
  options?: SQLGenerationOptions;
};

// SQL warning
export type SQLWarning = {
  type: "validation" | "compatibility" | "naming" | "relationship";
  message: string;
  tableId?: string;
  columnId?: string;
  relationshipId?: string;
};

// SQL generation output
export type GenerateSQLOutput = {
  sql: string;
  warnings: SQLWarning[];
};

// Canvas selection state
export type CanvasSelection = {
  type: "table" | "column" | "relationship" | "none";
  tableId?: string;
  columnId?: string;
  relationshipId?: string;
};