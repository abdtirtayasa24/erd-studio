import { openDB, DBSchema, IDBPDatabase } from "idb";
import type { Project } from "@/lib/types";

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
        const projectStore = db.createObjectStore("projects", {
          keyPath: "id",
        });
        projectStore.createIndex("by-updated", "updatedAt");
      },
    });
  }
  return dbPromise;
}

// Save a project
export async function saveProject(project: Project): Promise<void> {
  const db = await getDB();
  await db.put("projects", project);
}

// Get all projects
export async function getAllProjects(): Promise<Project[]> {
  const db = await getDB();
  const projects = await db.getAllFromIndex("projects", "by-updated");
  return projects.reverse(); // Most recent first
}

// Get a project by ID
export async function getProject(id: string): Promise<Project | undefined> {
  const db = await getDB();
  return db.get("projects", id);
}

// Delete a project
export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("projects", id);
}

// Export project to JSON
export function exportProjectToJSON(project: Project): string {
  return JSON.stringify(project, null, 2);
}

// Import project from JSON
export function importProjectFromJSON(json: string): Project {
  const parsed = JSON.parse(json);
  
  // Validate required fields
  if (!parsed.id || !parsed.name || !Array.isArray(parsed.tables)) {
    throw new Error("Invalid project JSON: missing required fields");
  }
  
  // Add version if not present
  if (!parsed.version) {
    parsed.version = "1.0.0";
  }
  
  return parsed as Project;
}