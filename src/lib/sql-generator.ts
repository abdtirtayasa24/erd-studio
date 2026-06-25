import type {
  Table,
  Relationship,
  SQLDialect,
  SQLGenerationOptions,
  GenerateSQLInput,
  GenerateSQLOutput,
  SQLWarning,
  LogicalDataType,
} from "@/lib/types";

// Default options
const defaultOptions: SQLGenerationOptions = {
  includeDropStatements: false,
  includeComments: true,
  includeIndexes: true,
  useIfNotExists: false,
  quoteIdentifiers: false,
  postgresIdentityMode: "identity",
};

// Data type mapping
const dataTypeMap: Record<SQLDialect, Record<LogicalDataType, string>> = {
  mysql: {
    integer: "INT",
    bigint: "BIGINT",
    smallint: "SMALLINT",
    decimal: "DECIMAL",
    float: "FLOAT",
    double: "DOUBLE",
    boolean: "TINYINT(1)",
    varchar: "VARCHAR",
    text: "TEXT",
    date: "DATE",
    datetime: "DATETIME",
    timestamp: "TIMESTAMP",
    time: "TIME",
    uuid: "CHAR(36)",
    json: "JSON",
    custom: "",
  },
  postgres: {
    integer: "INTEGER",
    bigint: "BIGINT",
    smallint: "SMALLINT",
    decimal: "DECIMAL",
    float: "REAL",
    double: "DOUBLE PRECISION",
    boolean: "BOOLEAN",
    varchar: "VARCHAR",
    text: "TEXT",
    date: "DATE",
    datetime: "TIMESTAMP",
    timestamp: "TIMESTAMP",
    time: "TIME",
    uuid: "UUID",
    json: "JSONB",
    custom: "",
  },
};

// Get SQL type for a column
function getSQLType(column: { dataType: LogicalDataType; customDataType?: string; length?: number; precision?: number; scale?: number }, dialect: SQLDialect): string {
  const baseType = column.dataType === "custom" ? (column.customDataType || "TEXT") : dataTypeMap[dialect][column.dataType];
  
  // Handle varchar with length
  if (column.dataType === "varchar" && column.length) {
    return `${baseType}(${column.length})`;
  }
  
  // Handle decimal/numeric with precision and scale
  if (column.dataType === "decimal" || column.dataType === "float" || column.dataType === "double") {
    if (column.precision !== undefined && column.scale !== undefined) {
      return `${baseType}(${column.precision},${column.scale})`;
    }
    if (column.precision !== undefined) {
      return `${baseType}(${column.precision})`;
    }
  }
  
  return baseType;
}

// Quote identifier if needed
function quoteIdentifier(name: string, options: SQLGenerationOptions, dialect?: SQLDialect): string {
  if (!options.quoteIdentifiers) return name;
  // MySQL uses backticks, PostgreSQL uses double quotes
  const quote = dialect === "postgres" ? '"' : "`";
  return `${quote}${name}${quote}`;
}

// Generate column definition
function generateColumnDefinition(
  column: Table["columns"][0],
  dialect: SQLDialect,
  options: SQLGenerationOptions
): string {
  const parts: string[] = [];
  
  // Column name
  parts.push(quoteIdentifier(column.name, options, dialect));
  
  // Data type
  parts.push(getSQLType(column, dialect));
  
  // Nullable
  if (!column.isNullable) {
    parts.push("NOT NULL");
  }
  
  // Auto-increment / Identity
  if (column.isAutoIncrement) {
    if (dialect === "mysql") {
      parts.push("AUTO_INCREMENT");
    } else if (dialect === "postgres") {
      if (options.postgresIdentityMode === "serial") {
        // SERIAL type handles auto-increment automatically
      } else {
        parts.push("GENERATED ALWAYS AS IDENTITY");
      }
    }
  }
  
  // Default value
  if (column.defaultValue !== undefined && column.defaultValue !== "") {
    parts.push(`DEFAULT ${column.defaultValue}`);
  }
  
  // Unique
  if (column.isUnique && !column.isPrimaryKey) {
    // Unique is handled as constraint
  }
  
  // Comment
  if (options.includeComments && column.comment) {
    if (dialect === "mysql") {
      parts.push(`COMMENT '${column.comment.replace(/'/g, "''")}'`);
    } else {
      parts.push(`COMMENT '${column.comment.replace(/'/g, "''")}'`);
    }
  }
  
  return parts.join(" ");
}

// Generate PRIMARY KEY constraint
function generatePrimaryKey(table: Table, options: SQLGenerationOptions, dialect: SQLDialect): string | null {
  const pkColumns = table.columns.filter((c) => c.isPrimaryKey);
  if (pkColumns.length === 0) return null;
  
  const pkNames = pkColumns.map((c) => quoteIdentifier(c.name, options, dialect)).join(", ");
  return `PRIMARY KEY (${pkNames})`;
}

// Generate UNIQUE constraints
function generateUniqueConstraints(table: Table, options: SQLGenerationOptions, dialect: SQLDialect): string[] {
  const constraints: string[] = [];
  
  table.columns.forEach((column) => {
    if (column.isUnique && !column.isPrimaryKey) {
      constraints.push(`UNIQUE (${quoteIdentifier(column.name, options, dialect)})`);
    }
  });

  (table.indexes ?? []).forEach((index) => {
    if (!index.isUnique || index.columnIds.length === 0) return;
    const columnNames = index.columnIds
      .map((columnId) => table.columns.find((column) => column.id === columnId))
      .filter(Boolean)
      .map((column) => quoteIdentifier(column!.name, options, dialect))
      .join(", ");
    if (columnNames) {
      constraints.push(`CONSTRAINT ${quoteIdentifier(index.name, options, dialect)} UNIQUE (${columnNames})`);
    }
  });
  
  return constraints;
}

// Generate FOREIGN KEY constraints
function generateForeignKeyConstraints(
  table: Table,
  relationships: Relationship[],
  tables: Table[],
  options: SQLGenerationOptions,
  dialect: SQLDialect
): string[] {
  const constraints: string[] = [];
  
  // Find relationships where this table is the source
  const tableRelationships = relationships.filter((r) => r.sourceTableId === table.id);
  
  tableRelationships.forEach((rel) => {
    const sourceColumn = table.columns.find((c) => c.id === rel.sourceColumnId);
    const targetTable = tables.find((t) => t.id === rel.targetTableId);
    const targetColumn = targetTable?.columns.find((c) => c.id === rel.targetColumnId);
    
    if (sourceColumn && targetTable && targetColumn) {
      const constraintName = rel.name || `fk_${table.name}_${targetTable.name}`;
      const constraintParts = [
        "CONSTRAINT",
        quoteIdentifier(constraintName, options, dialect),
        "FOREIGN KEY",
        `(${quoteIdentifier(sourceColumn.name, options, dialect)})`,
        "REFERENCES",
        quoteIdentifier(targetTable.name, options, dialect),
        `(${quoteIdentifier(targetColumn.name, options, dialect)})`,
      ];
      
      if (rel.onDelete) {
        constraintParts.push(`ON DELETE ${rel.onDelete}`);
      }
      if (rel.onUpdate) {
        constraintParts.push(`ON UPDATE ${rel.onUpdate}`);
      }
      
      constraints.push(constraintParts.join(" "));
    }
  });
  
  return constraints;
}

function generateIndexes(table: Table, options: SQLGenerationOptions, dialect: SQLDialect): string[] {
  return (table.indexes ?? [])
    .filter((index) => !index.isUnique && index.columnIds.length > 0)
    .map((index) => {
      const columnNames = index.columnIds
        .map((columnId) => table.columns.find((column) => column.id === columnId))
        .filter(Boolean)
        .map((column) => quoteIdentifier(column!.name, options, dialect))
        .join(", ");
      return columnNames
        ? `CREATE INDEX ${quoteIdentifier(index.name, options, dialect)} ON ${quoteIdentifier(table.name, options, dialect)} (${columnNames});`
        : "";
    })
    .filter(Boolean);
}

// Generate CREATE TABLE statement
function generateCreateTable(
  table: Table,
  relationships: Relationship[],
  tables: Table[],
  dialect: SQLDialect,
  options: SQLGenerationOptions
): string {
  const parts: string[] = [];
  
  // DROP TABLE statement
  if (options.includeDropStatements) {
    parts.push(`DROP TABLE IF EXISTS ${quoteIdentifier(table.name, options, dialect)};`);
  }
  
  // CREATE TABLE statement
  const ifNotExists = options.useIfNotExists ? "IF NOT EXISTS " : "";
  parts.push(`CREATE TABLE ${ifNotExists}${quoteIdentifier(table.name, options, dialect)} (`);
  
  const columnDefs = table.columns.map((c) => generateColumnDefinition(c, dialect, options));
  const pkConstraint = generatePrimaryKey(table, options, dialect);
  const uniqueConstraints = options.includeIndexes ? generateUniqueConstraints(table, options, dialect) : [];
  const fkConstraints = generateForeignKeyConstraints(table, relationships, tables, options, dialect);
  
  const allDefs = [
    ...columnDefs,
    ...(pkConstraint ? [pkConstraint] : []),
    ...uniqueConstraints,
    ...fkConstraints,
  ];
  
  parts.push(allDefs.map((def) => `  ${def}`).join(",\n"));
  parts.push(")");
  
  // Table comment
  if (options.includeComments && table.description) {
    if (dialect === "mysql") {
      parts.push(`COMMENT='${table.description.replace(/'/g, "''")}'`);
    } else {
      parts.push(`COMMENT ON TABLE ${quoteIdentifier(table.name, options, dialect)} IS '${table.description.replace(/'/g, "''")}'`);
    }
  }
  
  parts.push(";");

  if (options.includeIndexes) {
    const indexStatements = generateIndexes(table, options, dialect);
    if (indexStatements.length > 0) {
      parts.push(...indexStatements);
    }
  }
  
  return parts.join("\n");
}

// Main SQL generation function
export function generateSQL(
  input: GenerateSQLInput,
  tableId?: string,
  includeRelatedTables = false
): GenerateSQLOutput {
  const { dialect, tables, relationships, options: userOptions } = input;
  const options = { ...defaultOptions, ...userOptions };
  const warnings: SQLWarning[] = [];
  
  // Filter tables if specific table requested
  let tablesToGenerate = tables;
  let relationshipsToGenerate = relationships;
  
  if (tableId) {
    relationshipsToGenerate = relationships.filter(
      (relationship) => relationship.sourceTableId === tableId || relationship.targetTableId === tableId
    );

    if (includeRelatedTables) {
      const relatedTableIds = new Set<string>([tableId]);
      relationshipsToGenerate.forEach((relationship) => {
        relatedTableIds.add(relationship.sourceTableId);
        relatedTableIds.add(relationship.targetTableId);
      });
      tablesToGenerate = tables.filter((table) => relatedTableIds.has(table.id));
    } else {
      tablesToGenerate = tables.filter((table) => table.id === tableId);
    }
  }
  
  // Sort tables by dependencies (tables without FK references first)
  const sortedTables = [...tablesToGenerate].sort((a, b) => {
    const aHasFkTo = relationshipsToGenerate.some(
      (r) => r.sourceTableId === a.id && tablesToGenerate.some((t) => t.id === r.targetTableId)
    );
    const bHasFkTo = relationshipsToGenerate.some(
      (r) => r.sourceTableId === b.id && tablesToGenerate.some((t) => t.id === r.targetTableId)
    );
    return aHasFkTo === bHasFkTo ? 0 : aHasFkTo ? 1 : -1;
  });
  
  // Generate SQL for each table
  const sqlStatements = sortedTables.map((table) =>
    generateCreateTable(table, relationshipsToGenerate, tables, dialect, options)
  );
  
  // Check for warnings
  tables.forEach((table) => {
    // Check for tables without primary key
    const hasPk = table.columns.some((c) => c.isPrimaryKey);
    if (!hasPk) {
      warnings.push({
        type: "validation",
        message: `Table '${table.name}' has no primary key`,
        tableId: table.id,
      });
    }
    
    // Check for auto-increment on non-integer types
    table.columns.forEach((column) => {
      if (column.isAutoIncrement && !["integer", "bigint", "smallint"].includes(column.dataType)) {
        warnings.push({
          type: "compatibility",
          message: `Column '${column.name}' in table '${table.name}' has auto-increment on non-integer type`,
          tableId: table.id,
          columnId: column.id,
        });
      }
    });
  });
  
  return {
    sql: sqlStatements.join("\n\n"),
    warnings,
  };
}