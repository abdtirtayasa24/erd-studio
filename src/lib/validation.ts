import type { Project, Table, Column, Relationship, SQLWarning } from "@/lib/types";

// SQL reserved keywords
const SQL_RESERVED_KEYWORDS = [
  "SELECT", "FROM", "WHERE", "INSERT", "UPDATE", "DELETE", "CREATE", "DROP", "ALTER",
  "TABLE", "INDEX", "VIEW", "DATABASE", "SCHEMA", "INTO", "VALUES", "SET", "AND", "OR",
  "NOT", "NULL", "PRIMARY", "FOREIGN", "KEY", "REFERENCES", "CONSTRAINT", "UNIQUE",
  "DEFAULT", "CHECK", "EXISTS", "JOIN", "LEFT", "RIGHT", "INNER", "OUTER", "ON", "AS",
  "ORDER", "BY", "GROUP", "HAVING", "LIMIT", "OFFSET", "UNION", "ALL", "DISTINCT",
  "CASE", "WHEN", "THEN", "ELSE", "END", "IF", "BEGIN", "COMMIT", "ROLLBACK", "TRANSACTION",
  "GRANT", "REVOKE", "TRIGGER", "PROCEDURE", "FUNCTION", "RETURN", "DECLARE", "CURSOR",
  "FETCH", "OPEN", "CLOSE", "DEALLOCATE", "EXEC", "EXECUTE", "CAST", "CONVERT", "COALESCE",
  "NULLIF", "GREATEST", "LEAST", "TRUE", "FALSE", "USER", "CURRENT_TIMESTAMP", "CURRENT_DATE",
  "NOW", "DATE", "TIME", "DATETIME", "TIMESTAMP", "YEAR", "MONTH", "DAY", "HOUR", "MINUTE", "SECOND",
  // MySQL specific
  "AUTO_INCREMENT", "ENGINE", "CHARSET", "COLLATE", "INNODB", "MYISAM", "MEMORY",
  // PostgreSQL specific
  "SERIAL", "IDENTITY", "JSON", "JSONB", "UUID", "MONEY", "INTERVAL", "VARCHAR", "TEXT",
  "INTEGER", "BIGINT", "SMALLINT", "DECIMAL", "NUMERIC", "REAL", "DOUBLE", "PRECISION",
  "BOOLEAN", "CHAR", "BINARY", "VARBINARY", "BLOB", "ENUM", "ARRAY", "XML", "POINT", "LINE",
  "CIRCLE", "BOX", "PATH", "POLYGON", "CIDR", "INET", "MACADDR",
];

function isReservedKeyword(name: string): boolean {
  return SQL_RESERVED_KEYWORDS.includes(name.toUpperCase());
}

function validateColumnName(name: string, table: Table, columnId?: string): SQLWarning[] {
  const warnings: SQLWarning[] = [];
  
  // Check for reserved keywords
  if (isReservedKeyword(name)) {
    warnings.push({
      type: "naming",
      message: `Column name '${name}' is a SQL reserved keyword`,
      tableId: table.id,
      columnId,
    });
  }
  
  // Check for duplicates
  const duplicates = table.columns.filter(
    (c) => c.name === name && c.id !== columnId
  );
  if (duplicates.length > 0) {
    warnings.push({
      type: "validation",
      message: `Duplicate column name '${name}' in table '${table.name}'`,
      tableId: table.id,
      columnId,
    });
  }
  
  return warnings;
}

function validateTableName(name: string, project: Project, tableId?: string): SQLWarning[] {
  const warnings: SQLWarning[] = [];
  
  // Check for reserved keywords
  if (isReservedKeyword(name)) {
    warnings.push({
      type: "naming",
      message: `Table name '${name}' is a SQL reserved keyword`,
      tableId,
    });
  }
  
  // Check for duplicates
  const duplicates = project.tables.filter(
    (t) => t.name === name && t.id !== tableId
  );
  if (duplicates.length > 0) {
    warnings.push({
      type: "validation",
      message: `Duplicate table name '${name}'`,
      tableId,
    });
  }
  
  return warnings;
}

function validateColumn(column: Column, table: Table): SQLWarning[] {
  const warnings: SQLWarning[] = [];
  
  // Check for empty name
  if (!column.name || column.name.trim() === "") {
    warnings.push({
      type: "validation",
      message: "Column name is required",
      tableId: table.id,
      columnId: column.id,
    });
    return warnings;
  }
  
  // Check for valid data type
  const validTypes = [
    "integer", "bigint", "smallint", "decimal", "float", "double",
    "boolean", "varchar", "text", "date", "datetime", "timestamp", "time",
    "uuid", "json", "custom",
  ];
  if (!validTypes.includes(column.dataType)) {
    warnings.push({
      type: "validation",
      message: `Invalid data type '${column.dataType}'`,
      tableId: table.id,
      columnId: column.id,
    });
  }
  
  if (column.dataType === "custom" && (!column.customDataType || column.customDataType.trim() === "")) {
    warnings.push({
      type: "validation",
      message: "Custom data type requires a SQL type name",
      tableId: table.id,
      columnId: column.id,
    });
  }

  // Check auto-increment on non-integer
  if (column.isAutoIncrement && !["integer", "bigint", "smallint"].includes(column.dataType)) {
    warnings.push({
      type: "compatibility",
      message: `Auto-increment on '${column.dataType}' is not supported. Use integer type.`,
      tableId: table.id,
      columnId: column.id,
    });
  }
  
  return warnings;
}

function validateRelationship(
  relationship: Relationship,
  tables: Table[]
): SQLWarning[] {
  const warnings: SQLWarning[] = [];
  
  const sourceTable = tables.find((t) => t.id === relationship.sourceTableId);
  const targetTable = tables.find((t) => t.id === relationship.targetTableId);
  
  if (!sourceTable) {
    warnings.push({
      type: "relationship",
      message: "Source table not found",
      relationshipId: relationship.id,
    });
    return warnings;
  }
  
  if (!targetTable) {
    warnings.push({
      type: "relationship",
      message: "Target table not found",
      relationshipId: relationship.id,
    });
    return warnings;
  }
  
  const sourceColumn = sourceTable.columns.find((c) => c.id === relationship.sourceColumnId);
  const targetColumn = targetTable.columns.find((c) => c.id === relationship.targetColumnId);
  
  if (!sourceColumn) {
    warnings.push({
      type: "relationship",
      message: "Source column not found",
      relationshipId: relationship.id,
    });
    return warnings;
  }
  
  if (!targetColumn) {
    warnings.push({
      type: "relationship",
      message: "Target column not found",
      relationshipId: relationship.id,
    });
    return warnings;
  }
  
  if (sourceColumn.dataType !== targetColumn.dataType) {
    warnings.push({
      type: "compatibility",
      message: `Relationship columns '${sourceTable.name}.${sourceColumn.name}' and '${targetTable.name}.${targetColumn.name}' have incompatible data types`,
      relationshipId: relationship.id,
    });
  }

  if (sourceColumn.dataType === "varchar" && targetColumn.dataType === "varchar" && sourceColumn.length !== targetColumn.length) {
    warnings.push({
      type: "compatibility",
      message: `VARCHAR length mismatch between '${sourceTable.name}.${sourceColumn.name}' and '${targetTable.name}.${targetColumn.name}'`,
      relationshipId: relationship.id,
    });
  }

  // Check if target column is unique or primary
  if (!targetColumn.isPrimaryKey && !targetColumn.isUnique) {
    warnings.push({
      type: "relationship",
      message: `Target column '${targetColumn.name}' in table '${targetTable.name}' should be unique or primary key`,
      relationshipId: relationship.id,
    });
  }

  if (targetColumn.isNullable) {
    warnings.push({
      type: "relationship",
      message: `Target column '${targetColumn.name}' in table '${targetTable.name}' is nullable`,
      relationshipId: relationship.id,
    });
  }
  
  // Check for circular reference
  const hasCircularRef = tables.some((t) => {
    if (t.id === relationship.targetTableId) {
      return tables.some(
        (r) =>
          r.id === relationship.targetTableId &&
          tables.some(
            (s) =>
              s.id === relationship.sourceTableId &&
              s.columns.some((c) => c.id === relationship.targetColumnId)
          )
      );
    }
    return false;
  });
  
  if (hasCircularRef) {
    warnings.push({
      type: "relationship",
      message: "Circular reference detected in relationships",
      relationshipId: relationship.id,
    });
  }
  
  return warnings;
}

export function validateProject(project: Project): SQLWarning[] {
  const warnings: SQLWarning[] = [];
  
  // Validate tables
  project.tables.forEach((table) => {
    // Table name validation
    if (!table.name || table.name.trim() === "") {
      warnings.push({
        type: "validation",
        message: "Table name is required",
        tableId: table.id,
      });
    } else {
      warnings.push(...validateTableName(table.name, project, table.id));
    }
    
    const hasPrimaryKey = table.columns.some((column) => column.isPrimaryKey);
    if (!hasPrimaryKey) {
      warnings.push({
        type: "validation",
        message: `Table '${table.name}' has no primary key`,
        tableId: table.id,
      });
    }

    // Column validation
    table.columns.forEach((column) => {
      warnings.push(...validateColumn(column, table));
      warnings.push(...validateColumnName(column.name, table, column.id));
    });
  });
  
  // Validate relationships
  project.relationships.forEach((relationship) => {
    warnings.push(...validateRelationship(relationship, project.tables));
  });
  
  return warnings;
}

export function validateTable(table: Table, project: Project): SQLWarning[] {
  const warnings: SQLWarning[] = [];
  
  // Table name validation
  if (!table.name || table.name.trim() === "") {
    warnings.push({
      type: "validation",
      message: "Table name is required",
      tableId: table.id,
    });
  } else {
    warnings.push(...validateTableName(table.name, project, table.id));
  }
  
  const hasPrimaryKey = table.columns.some((column) => column.isPrimaryKey);
  if (!hasPrimaryKey) {
    warnings.push({
      type: "validation",
      message: `Table '${table.name}' has no primary key`,
      tableId: table.id,
    });
  }

  // Column validation
  table.columns.forEach((column) => {
    warnings.push(...validateColumn(column, table));
    warnings.push(...validateColumnName(column.name, table, column.id));
  });
  
  return warnings;
}