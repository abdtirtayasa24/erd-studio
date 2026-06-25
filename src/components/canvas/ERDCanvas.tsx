"use client";

import { useCallback, useMemo, useEffect } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  BackgroundVariant,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import TableNode from "./TableNode";
import { useProjectStore } from "@/lib/store";
import type { Table, Relationship } from "@/lib/types";

const nodeTypes = {
  table: TableNode,
};

export default function ERDCanvas() {
  const {
    project,
    selectedItem,
    setSelection,
    clearSelection,
    addTable,
    moveTable,
    setSqlScope,
  } = useProjectStore();

  // Convert tables to nodes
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

  // Convert relationships to edges
  const initialEdges: Edge[] = useMemo(
    () =>
      project.relationships.map((rel: Relationship) => ({
        id: rel.id,
        source: rel.sourceTableId,
        target: rel.targetTableId,
        type: "smoothstep",
        animated: false,
        style: {
          stroke: rel.type === "one-to-many" ? "#3b82f6" : rel.type === "many-to-one" ? "#f97316" : "#22c55e",
          strokeWidth: 2,
          strokeDasharray: rel.type === "many-to-one" ? "5,5" : undefined,
        },
        label: rel.name || rel.type,
        labelStyle: { fontSize: 10 },
        labelBgStyle: { fill: "#fff", fillOpacity: 0.9 },
      })),
    [project.relationships]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Sync nodes when project changes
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

  // Sync edges when relationships change
  useEffect(() => {
    setEdges(
      project.relationships.map((rel: Relationship) => ({
        id: rel.id,
        source: rel.sourceTableId,
        target: rel.targetTableId,
        type: "smoothstep",
        animated: false,
        style: {
          stroke: rel.type === "one-to-many" ? "#3b82f6" : rel.type === "many-to-one" ? "#f97316" : "#22c55e",
          strokeWidth: 2,
          strokeDasharray: rel.type === "many-to-one" ? "5,5" : undefined,
        },
        label: rel.name || rel.type,
        labelStyle: { fontSize: 10 },
        labelBgStyle: { fill: "#fff", fillOpacity: 0.9 },
      }))
    );
  }, [project.relationships, setEdges]);

  // Handle node drag
  const onNodeDragStop = useCallback(
    (_event: unknown, node: Node) => {
      moveTable(node.id, node.position);
    },
    [moveTable]
  );

  // Handle canvas click
  const onPaneClick = useCallback(() => {
    clearSelection();
    setSqlScope("full");
  }, [clearSelection, setSqlScope]);

  // Handle table selection
  const onNodeClick = useCallback(
    (_event: unknown, node: Node) => {
      setSelection({ type: "table", tableId: node.id });
      setSqlScope("table");
    },
    [setSelection, setSqlScope]
  );

  // Handle double-click to create new table
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onDoubleClick = useCallback(
    (event: any) => {
      const target = event.target as HTMLElement;
      if (!target.getBoundingClientRect) return;
      const bounds = target.getBoundingClientRect();
      const clientX = event.clientX || 0;
      const clientY = event.clientY || 0;
      const position = {
        x: clientX - bounds.left,
        y: clientY - bounds.top,
      };
      addTable(position);
    },
    [addTable]
  );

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
        onDoubleClick={onDoubleClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: "smoothstep",
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            if (node.data?.table) {
              return "#3b82f6";
            }
            return "#94a3b8";
          }}
          maskColor="rgba(0, 0, 0, 0.1)"
        />
        {project.tables.length === 0 && (
          <Panel position="top-center" className="mt-4">
            <div className="bg-white dark:bg-slate-800 px-4 py-2 rounded-lg shadow text-slate-600 dark:text-slate-300 text-sm">
              Double-click to add a table
            </div>
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}