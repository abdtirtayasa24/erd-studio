import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Project } from "@/lib/types";
import { validateProject } from "@/lib/validation";

interface ERDStudioDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { "by-updated": string };
  };
}

const DB_NAME = "erd-studio-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ERDStudioDB>> | null = null;

function getDB(): Promise<IDBPDatabase<ERDStudioDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ERDStudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const projectStore = db.createObjectStore("projects", { keyPath: "id" });
        projectStore.createIndex("by-updated", "updatedAt");
      },
    });
  }
  return dbPromise;
}

export async function saveProject(project: Project): Promise<void> {
  const db = await getDB();
  await db.put("projects", project);
}

export async function getAllProjects(): Promise<Project[]> {
  const db = await getDB();
  const projects = await db.getAllFromIndex("projects", "by-updated");
  return projects.reverse();
}

export async function getProject(id: string): Promise<Project | undefined> {
  const db = await getDB();
  return db.get("projects", id);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("projects", id);
}

export function exportProjectToJSON(project: Project): string {
  return JSON.stringify(project, null, 2);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function importProjectFromJSON(json: string): Project {
  const parsed = JSON.parse(json) as Partial<Project>;

  assert(parsed && typeof parsed === "object", "Invalid project JSON");
  assert(typeof parsed.id === "string" && parsed.id.length > 0, "Invalid project JSON: missing project id");
  assert(typeof parsed.name === "string" && parsed.name.trim().length > 0, "Invalid project JSON: missing project name");
  assert(Array.isArray(parsed.tables), "Invalid project JSON: tables must be an array");
  assert(Array.isArray(parsed.relationships), "Invalid project JSON: relationships must be an array");
  assert(parsed.settings && typeof parsed.settings === "object", "Invalid project JSON: missing settings");
  assert(typeof parsed.createdAt === "string" && typeof parsed.updatedAt === "string", "Invalid project JSON: missing timestamps");

  const project: Project = {
    ...(parsed as Project),
    version: parsed.version || "1.0.0",
    tables: parsed.tables.map((table) => ({
      ...table,
      indexes: table.indexes ?? [],
      columns: table.columns.map((column) => ({
        ...column,
        customDataType: column.customDataType || undefined,
      })),
    })),
  };

  const warnings = validateProject(project).filter((warning) => warning.type === "validation" || warning.type === "relationship");
  if (warnings.length > 0) {
    throw new Error(`Invalid project JSON: ${warnings[0].message}`);
  }

  return project;
}
