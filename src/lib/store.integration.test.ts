import { beforeEach, describe, expect, it } from "vitest";
import { useProjectStore } from "./store";

describe("project store integration", () => {
  beforeEach(() => {
    useProjectStore.getState().setProject({
      id: "project-1",
      name: "Test Project",
      tables: [],
      relationships: [],
      settings: {
        defaultDialect: "postgres",
        namingConvention: "snake_case",
        quoteIdentifiers: false,
        includeDropStatements: false,
        includeComments: true,
        includeIndexes: true,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: "1.0.0",
    });
  });

  it("supports table-column-relationship flow and undo/redo", () => {
    const store = useProjectStore.getState();

    store.addTable({ x: 10, y: 20 });
    store.addTable({ x: 200, y: 20 });

    let state = useProjectStore.getState();
    expect(state.project.tables).toHaveLength(2);

    const [users, posts] = state.project.tables;
    store.updateTable(users.id, { name: "users" });
    store.updateTable(posts.id, { name: "posts" });
    store.addColumn(posts.id);

    state = useProjectStore.getState();
    const postUserColumn = state.project.tables
      .find((table) => table.id === posts.id)!
      .columns.find((column) => column.name === "new_column")!;

    store.updateColumn(posts.id, postUserColumn.id, { name: "user_id", dataType: "integer", isNullable: false });

    state = useProjectStore.getState();
    const usersPk = state.project.tables.find((table) => table.id === users.id)!.columns[0];

    store.addRelationship({
      sourceTableId: posts.id,
      sourceColumnId: postUserColumn.id,
      targetTableId: users.id,
      targetColumnId: usersPk.id,
      type: "many-to-one",
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    });

    state = useProjectStore.getState();
    expect(state.project.relationships).toHaveLength(1);
    expect(state.project.tables.find((table) => table.id === posts.id)!.columns.find((column) => column.id === postUserColumn.id)!.isForeignKey).toBe(true);

    store.undo();
    state = useProjectStore.getState();
    expect(state.project.relationships).toHaveLength(0);

    store.redo();
    state = useProjectStore.getState();
    expect(state.project.relationships).toHaveLength(1);

    store.deleteColumn(posts.id, postUserColumn.id);
    state = useProjectStore.getState();
    expect(state.project.relationships).toHaveLength(0);
  });
});
