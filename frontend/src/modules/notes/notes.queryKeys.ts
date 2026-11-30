import type {
    FindNotesByDayFilters,
    FindNotesFilters,
    FindNotificationsFilters,
    NoteReferenceSearchFilters
} from "./notes.types";

export const notesQueryKeys = {
    all: ["notes"] as const,
    home: ["notes", "home"] as const,
    folders: {
        all: ["notes", "folders"] as const,
        list: ["notes", "folders", "list"] as const,
        detail: (id: string | undefined) => ["notes", "folders", "detail", id ?? null] as const
    },
    list: (filters: FindNotesFilters) => ["notes", "list", filters] as const,
    detail: (id: string | undefined) => ["notes", "detail", id ?? null] as const,
    day: (filters: FindNotesByDayFilters) => ["notes", "day", filters] as const,
    referenceSearch: (entityType: string, filters: NoteReferenceSearchFilters) => ["notes", "reference-search", entityType, filters] as const,
    notifications: {
        all: ["notes", "notifications"] as const,
        list: (filters: FindNotificationsFilters) => ["notes", "notifications", "list", filters] as const
    }
} as const;
