import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    createFolder,
    createNote,
    deleteFolder,
    deleteNote,
    findFolderById,
    findFolders,
    findNoteById,
    findNotesByDay,
    findNotesByFilters,
    findNotifications,
    getNotesHome,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    updateFolder,
    updateNote
} from "./notes.api";
import { notesQueryKeys } from "./notes.queryKeys";
import { searchNoteReferenceOptions } from "./notes.references.api";
import type {
    CreateFolderRequest,
    CreateNoteRequest,
    FindNotesByDayFilters,
    FindNotesFilters,
    FindNotificationsFilters,
    NoteReferenceSearchEntityType,
    NoteReferenceSearchFilters,
    UpdateFolderRequest,
    UpdateNoteRequest
} from "./notes.types";

export function useNotesHome() {
    return useQuery({
        queryKey: notesQueryKeys.home,
        queryFn: getNotesHome
    });
}

export function useNotesByFilters(filters: FindNotesFilters, enabled = true) {
    return useQuery({
        queryKey: notesQueryKeys.list(filters),
        queryFn: () => findNotesByFilters(filters),
        enabled
    });
}

export function useNoteById(id: string | undefined) {
    return useQuery({
        queryKey: notesQueryKeys.detail(id),
        queryFn: () => findNoteById(id!),
        enabled: Boolean(id)
    });
}

export function useNotesByDay(filters: FindNotesByDayFilters, enabled = true) {
    return useQuery({
        queryKey: notesQueryKeys.day(filters),
        queryFn: () => findNotesByDay(filters),
        enabled: enabled && Boolean(filters.date)
    });
}

export function useFolders() {
    return useQuery({
        queryKey: notesQueryKeys.folders.list,
        queryFn: findFolders
    });
}

export function useFolderById(id: string | undefined) {
    return useQuery({
        queryKey: notesQueryKeys.folders.detail(id),
        queryFn: () => findFolderById(id!),
        enabled: Boolean(id)
    });
}

export function useNotesMutations() {
    const queryClient = useQueryClient();
    const invalidate = () => queryClient.invalidateQueries({ queryKey: notesQueryKeys.all });

    const create = useMutation({
        mutationFn: (data: CreateNoteRequest) => createNote(data),
        onSuccess: invalidate
    });

    const update = useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateNoteRequest }) => updateNote(id, data),
        onSuccess: invalidate
    });

    const remove = useMutation({
        mutationFn: deleteNote,
        onSuccess: invalidate
    });

    return { create, update, remove };
}

export function useFolderMutations() {
    const queryClient = useQueryClient();
    const invalidate = () => queryClient.invalidateQueries({ queryKey: notesQueryKeys.all });

    const create = useMutation({
        mutationFn: (data: CreateFolderRequest) => createFolder(data),
        onSuccess: invalidate
    });

    const update = useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateFolderRequest }) => updateFolder(id, data),
        onSuccess: invalidate
    });

    const remove = useMutation({
        mutationFn: deleteFolder,
        onSuccess: invalidate
    });

    return { create, update, remove };
}

export function useNotifications(filters: FindNotificationsFilters = {}) {
    return useQuery({
        queryKey: notesQueryKeys.notifications.list(filters),
        queryFn: () => findNotifications(filters)
    });
}

export function useNotificationMutations() {
    const queryClient = useQueryClient();
    const invalidate = () => queryClient.invalidateQueries({
        queryKey: notesQueryKeys.notifications.all
    });

    const markRead = useMutation({
        mutationFn: markNotificationAsRead,
        onSuccess: invalidate
    });

    const markAllRead = useMutation({
        mutationFn: markAllNotificationsAsRead,
        onSuccess: invalidate
    });

    return { markRead, markAllRead };
}

export function useNoteReferenceSearch(
    entityType: NoteReferenceSearchEntityType,
    filters: NoteReferenceSearchFilters,
    enabled = true
) {
    const hasFilters = Object.values(filters).some(value => value !== undefined && value !== "");

    return useQuery({
        queryKey: notesQueryKeys.referenceSearch(entityType, filters),
        queryFn: () => searchNoteReferenceOptions(entityType, filters),
        enabled: enabled && hasFilters,
        staleTime: 30_000
    });
}
