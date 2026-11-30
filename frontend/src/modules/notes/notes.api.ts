import { api } from "../../api/axios";
import type { ApiResponse } from "../../api/api.types";
import type {
    CreateFolderRequest,
    CreateNoteRequest,
    FindNotesByDayFilters,
    FindNotesFilters,
    FindNotificationsFilters,
    NoteFolder,
    NoteRecord,
    NotesByDayResponse,
    NotesHomeResponse,
    NotificationsResponse,
    PaginatedNotes,
    UpdateFolderRequest,
    UpdateNoteRequest
} from "./notes.types";

export async function getNotesHome(): Promise<NotesHomeResponse> {
    const result = await api.get<ApiResponse<NotesHomeResponse>>("/notes/queries/find-notes-home");
    return result.data.data;
}

export async function findNotesByFilters(filters: FindNotesFilters): Promise<PaginatedNotes> {
    const result = await api.get<ApiResponse<PaginatedNotes>>(
        "/notes/find-notes-by-filters",
        { params: filters }
    );
    return result.data.data;
}

export async function findNoteById(id: string): Promise<NoteRecord> {
    const result = await api.get<ApiResponse<NoteRecord>>(
        `/notes/find-note-by-id/${encodeURIComponent(id)}`
    );
    return result.data.data;
}

export async function findNotesByDay(filters: FindNotesByDayFilters): Promise<NotesByDayResponse> {
    const result = await api.get<ApiResponse<NotesByDayResponse>>(
        "/notes/queries/find-notes-by-day",
        { params: filters }
    );
    return result.data.data;
}

export async function createNote(data: CreateNoteRequest): Promise<NoteRecord> {
    const result = await api.post<ApiResponse<NoteRecord>>("/notes/create-note", data);
    return result.data.data;
}

export async function updateNote(id: string, data: UpdateNoteRequest): Promise<NoteRecord> {
    const result = await api.put<ApiResponse<NoteRecord>>(
        `/notes/update-note/${encodeURIComponent(id)}`,
        data
    );
    return result.data.data;
}

export async function deleteNote(id: string): Promise<void> {
    await api.delete(`/notes/delete-note/${encodeURIComponent(id)}`);
}

export async function findFolders(): Promise<NoteFolder[]> {
    const result = await api.get<ApiResponse<NoteFolder[]>>("/notes/folders/find-folders");
    return result.data.data;
}

export async function findFolderById(id: string): Promise<NoteFolder> {
    const result = await api.get<ApiResponse<NoteFolder>>(
        `/notes/folders/find-folder-by-id/${encodeURIComponent(id)}`
    );
    return result.data.data;
}

export async function createFolder(data: CreateFolderRequest): Promise<NoteFolder> {
    const result = await api.post<ApiResponse<NoteFolder>>("/notes/folders/create-folder", data);
    return result.data.data;
}

export async function updateFolder(id: string, data: UpdateFolderRequest): Promise<NoteFolder> {
    const result = await api.put<ApiResponse<NoteFolder>>(
        `/notes/folders/update-folder/${encodeURIComponent(id)}`,
        data
    );
    return result.data.data;
}

export async function deleteFolder(id: string): Promise<void> {
    await api.delete(`/notes/folders/delete-folder/${encodeURIComponent(id)}`);
}

export async function findNotifications(
    filters: FindNotificationsFilters = {}
): Promise<NotificationsResponse> {
    const result = await api.get<ApiResponse<NotificationsResponse>>(
        "/notifications/find-notifications",
        { params: filters }
    );
    return result.data.data;
}

export async function markNotificationAsRead(id: string): Promise<void> {
    await api.post(`/notifications/mark-notification-as-read/${encodeURIComponent(id)}`);
}

export async function markAllNotificationsAsRead(): Promise<{ count: number }> {
    const result = await api.post<ApiResponse<{ count: number }>>(
        "/notifications/mark-all-notifications-as-read"
    );
    return result.data.data;
}
