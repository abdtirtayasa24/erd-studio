"use client";

import { useCallback, useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import TableNode from "./TableNode";
import { useProjectStore } from "@/lib/store";
import type { Relationship, Table } from "@/lib/types";

const nodeTypes = { table: TableNode };

const edgeStyleFor = (relationship: Relationship) => ({
  stroke: relationship.type === "one-to-many" ? "#3b82f6" : relationship.type === "many-to-one" ? "#f97316" : "#22c55e",
  strokeWidth: 2,
  strokeDasharray: relationship.type === "many-to-one" ? "5,5" : undefined,
});

export default function ERDCanvas() {
  const {
    project,
    clearSelection,
    setSelection,
    addTable,
    moveTable,
    openRelationshipModal,
    setSqlScope,
  } = useProjectStore();

  const initialNodes: Node[] = useMemo(
    () =>
      project.tables.map((table: Table) => ({
        id: table.id,
        type: "table",
        position: table.position,
        data: { table },
      })),
    [project.tables]
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      project.relationships.map((relationship: Relationship) => ({
        id: relationship.id,
        source: relationship.sourceTableId,
        target: relationship.targetTableId,
        type: "smoothstep",
        animated: false,
        style: edgeStyleFor(relationship),
        label: relationship.name || relationship.type,
        labelStyle: { fontSize: 10 },
        labelBgStyle: { fill: "#fff", fillOpacity: 0.9 },
      })),
    [project.relationships]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(
      project.tables.map((table: Table) => ({
        id: table.id,
        type: "table",
        position: table.position,
        data: { table },
      }))
    );
  }, [project.tables, setNodes]);

  useEffect(() => {
    setEdges(
      project.relationships.map((relationship: Relationship) => ({
        id: relationship.id,
        source: relationship.sourceTableId,
        target: relationship.targetTableId,
        type: "smoothstep",
        animated: false,
        style: edgeStyleFor(relationship),
        label: relationship.name || relationship.type,
        labelStyle: { fontSize: 10 },
        labelBgStyle: { fill: "#fff", fillOpacity: 0.9 },
      }))
    );
  }, [project.relationships, setEdges]);

  const onNodeDragStop = useCallback(
    (_event: unknown, node: Node) => {
      moveTable(node.id, node.position);
    },
    [moveTable]
  );

  const onPaneClick = useCallback(() => {
    clearSelection();
    setSqlScope("full");
  }, [clearSelection, setSqlScope]);

  const onNodeClick = useCallback(
    (_event: unknown, node: Node) => {
      setSelection({ type: "table", tableId: node.id });
      setSqlScope("table");
    },
    [setSelection, setSqlScope]
  );

  const onEdgeClick = useCallback(
    (_event: unknown, edge: Edge) => {
      setSelection({ type: "relationship", relationshipId: edge.id });
      setSqlScope("table-relationships");
    },
    [setSelection, setSqlScope]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) return;
      openRelationshipModal(connection.source, connection.target);
    },
    [openRelationshipModal]
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onDoubleClick = useCallback((event: any) => {
    const target = event.target as HTMLElement;
    if (!target.getBoundingClientRect) return;
    const bounds = target.getBoundingClientRect();
    addTable({
      x: (event.clientX || 0) - bounds.left,
      y: (event.clientY || 0) - bounds.top,
    });
  }, [addTable]);

  return (
    <div className="flex-1 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={onNodeDragStop}
        onPaneClick={onPaneClick}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onConnect={onConnect}
        onDoubleClick={onDoubleClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{ type: "smoothstep" }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls />
        <MiniMap
          nodeColor={(node) => (node.data?.table ? "#3b82f6" : "#94a3b8")}
          maskColor="rgba(0, 0, 0, 0.1)"
        />
        {project.tables.length === 0 && (
          <Panel position="top-center" className="mt-4">
            <div className="rounded-lg bg-white px-4 py-2 text-sm text-slate-600 shadow dark:bg-slate-800 dark:text-slate-300">
              Double-click to add a table
            </div>
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}
