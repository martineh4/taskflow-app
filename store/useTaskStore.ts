import { create } from "zustand";
import type { TaskStatus, TaskPriority } from "@prisma/client";

interface TaskFilters {
  status: TaskStatus | "";
  priority: TaskPriority | "";
  teamId: string;
}

interface TaskStore {
  filters: TaskFilters;
  setFilter: <K extends keyof TaskFilters>(key: K, value: TaskFilters[K]) => void;
  resetFilters: () => void;
}

const defaultFilters: TaskFilters = { status: "", priority: "", teamId: "" };

export const useTaskStore = create<TaskStore>((set) => ({
  filters: defaultFilters,
  setFilter: (key, value) =>
    set((state) => ({ filters: { ...state.filters, [key]: value } })),
  resetFilters: () => set({ filters: defaultFilters })
}));
