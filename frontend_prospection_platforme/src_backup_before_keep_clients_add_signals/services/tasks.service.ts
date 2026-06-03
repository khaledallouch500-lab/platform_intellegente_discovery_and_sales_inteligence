// src/services/tasks.service.ts
// Temporary frontend service using localStorage.
// When a backend Tasks API becomes available, replace the CRUD methods
// with apiClient calls while keeping the same interface.

import type { Task, TaskType, TaskStatus, TaskPriority } from "../types/Task";

const STORAGE_KEY = "confoline_tasks_v1";

function now(): string {
  return new Date().toISOString();
}

function loadAll(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Task[]) : [];
  } catch {
    return [];
  }
}

function persist(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Storage quota exceeded - silently ignore
  }
}

export type CreateTaskPayload = {
  company_id: string;
  company_name: string;
  title: string;
  type: TaskType;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string;
  note?: string;
};

export type UpdateTaskPayload = Partial<Omit<Task, "task_id" | "created_at">>;

export const tasksService = {
  list(): Task[] {
    return loadAll();
  },

  getById(task_id: string): Task | null {
    return loadAll().find(t => t.task_id === task_id) ?? null;
  },

  create(payload: CreateTaskPayload): Task {
    const tasks = loadAll();
    const task: Task = {
      task_id: crypto.randomUUID(),
      company_id: payload.company_id,
      company_name: payload.company_name,
      title: payload.title,
      type: payload.type,
      status: payload.status ?? "todo",
      priority: payload.priority ?? "medium",
      due_date: payload.due_date ?? new Date().toISOString().split("T")[0],
      note: payload.note,
      created_at: now(),
      updated_at: now(),
    };
    tasks.push(task);
    persist(tasks);
    return task;
  },

  update(task_id: string, patch: UpdateTaskPayload): Task | null {
    const tasks = loadAll();
    const idx = tasks.findIndex(t => t.task_id === task_id);
    if (idx === -1) return null;
    tasks[idx] = { ...tasks[idx], ...patch, updated_at: now() };
    persist(tasks);
    return tasks[idx];
  },

  markDone(task_id: string): Task | null {
    return tasksService.update(task_id, { status: "done" });
  },

  delete(task_id: string): boolean {
    const tasks = loadAll();
    const filtered = tasks.filter(t => t.task_id !== task_id);
    if (filtered.length === tasks.length) return false;
    persist(filtered);
    return true;
  },

  clearAll(): void {
    persist([]);
  },
};
