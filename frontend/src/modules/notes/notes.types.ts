export type NoteReferenceEntityType =
    | "service"
    | "financial_transaction"
    | "budget"
    | "vehicle"
    | "client"
    | "equipament"
    | "user";

export type NoteReferenceSearchEntityType = Exclude<NoteReferenceEntityType, "user">;

export interface NoteReferenceSearchFilters {
    clientId?: string;
    clientName?: string;
    clientDocument?: string;
    clientAddress?: string;
    equipamentId?: string;
    equipamentClientId?: string;
    equipamentMainIdentification?: string;
    equipamentAdditionalIdentification?: string;
    equipamentType?: string;
    equipamentBrand?: string;
    equipamentModel?: string;
    equipamentIdentification?: string;
    equipamentClientName?: string;
    equipamentClientDocument?: string;
    serviceSearch?: string;
    serviceId?: string;
    serviceClientId?: string;
    serviceClientName?: string;
    serviceClientDocument?: string;
    serviceEquipament?: string;
    serviceEquipamentId?: string;
    serviceStatus?: string;
    serviceEntryDateFrom?: string;
    serviceEntryDateTo?: string;
    serviceExitDateFrom?: string;
    serviceExitDateTo?: string;
    serviceExitDateIsNull?: string;
    serviceHoursWorkedMin?: string;
    serviceHoursWorkedMax?: string;
    serviceTitheStatus?: string;
    serviceTitheTransactionId?: string;
    serviceActivityId?: string;
    serviceActivityTitle?: string;
    serviceActivityDescription?: string;
    serviceActivityStatus?: string;
    serviceActivityStartFrom?: string;
    serviceActivityStartTo?: string;
    serviceActivityEndFrom?: string;
    serviceActivityEndTo?: string;
    serviceTransactionType?: string;
    serviceTransactionCategoryId?: string;
    serviceTransactionCategoryName?: string;
    serviceTransactionDescription?: string;
    serviceTransactionValueMin?: string;
    serviceTransactionValueMax?: string;
    serviceTransactionReferenceDateFrom?: string;
    serviceTransactionReferenceDateTo?: string;
    serviceHistoryId?: string;
    serviceHistoryEventType?: string;
    serviceHistoryDescription?: string;
    serviceHistoryDateFrom?: string;
    serviceHistoryDateTo?: string;
    budgetId?: string;
    budgetClientId?: string;
    budgetClientName?: string;
    budgetClientDocument?: string;
    budgetEquipamentId?: string;
    budgetEquipament?: string;
    budgetSearch?: string;
    budgetStatus?: string;
    budgetTotalAmountMin?: string;
    budgetTotalAmountMax?: string;
    budgetFinalAmountMin?: string;
    budgetFinalAmountMax?: string;
    budgetGlobalDiscountMin?: string;
    budgetGlobalDiscountMax?: string;
    budgetPaymentCondition?: string;
    budgetValidity?: string;
    budgetWarranty?: string;
    budgetDeliveryTime?: string;
    budgetObservations?: string;
    budgetCreatedAtFrom?: string;
    budgetCreatedAtTo?: string;
    budgetUpdatedAtFrom?: string;
    budgetUpdatedAtTo?: string;
    budgetItemId?: string;
    budgetItemTitle?: string;
    budgetItemDescription?: string;
    budgetItemCategoryId?: string;
    budgetItemCategoryName?: string;
    budgetItemQuantityMin?: string;
    budgetItemQuantityMax?: string;
    budgetItemUnitValueMin?: string;
    budgetItemUnitValueMax?: string;
    budgetItemTotalAmountMin?: string;
    budgetItemTotalAmountMax?: string;
    budgetItemDiscountMin?: string;
    budgetItemDiscountMax?: string;
    budgetHistoryId?: string;
    budgetHistoryEventType?: string;
    budgetHistoryDescription?: string;
    budgetHistoryCreatedAtFrom?: string;
    budgetHistoryCreatedAtTo?: string;
    vehicleTitle?: string;
    vehiclePlate?: string;
    vehicleSearch?: string;
    vehicleId?: string;
    vehicleCrlv?: string;
    vehicleCrv?: string;
    vehicleObservations?: string;
    vehicleCurrentKilometerMin?: string;
    vehicleCurrentKilometerMax?: string;
    vehicleCreatedAtFrom?: string;
    vehicleCreatedAtTo?: string;
    vehicleUpdatedAtFrom?: string;
    vehicleUpdatedAtTo?: string;
    vehicleHistoryId?: string;
    vehicleHistoryEventType?: string;
    vehicleHistoryDescription?: string;
    vehicleHistoryKilometerMin?: string;
    vehicleHistoryKilometerMax?: string;
    vehicleHistoryDateFrom?: string;
    vehicleHistoryDateTo?: string;
    vehicleRenavam?: string;
    transactionDescription?: string;
    transactionType?: string;
    transactionCategoryId?: string;
    transactionValue?: string;
    transactionDate?: string;
}

export interface NoteReferenceOption {
    entityType: NoteReferenceEntityType;
    entityId: string;
    title: string;
    subtitle: string;
}

export interface NoteReference {
    id: string;
    noteId: string;
    entityType: NoteReferenceEntityType;
    entityId: string;
    createdAt: string;
}

export interface NoteFolder {
    id: string;
    name: string;
    description: string | null;
    createdById: string;
    createdAt: string;
    updatedAt: string;
    _count: {
        notes: number;
    };
}

export interface NoteRecord {
    id: string;
    title: string;
    content: string;
    happenedAt: string;
    folderId: string | null;
    isPinned: boolean;
    isArchived: boolean;
    createdById: string;
    createdAt: string;
    updatedAt: string;
    folder?: Pick<NoteFolder, "id" | "name"> | null;
    references: NoteReference[];
    notification?: NoteNotification | null;
}

export interface NoteNotification {
    id: string;
    noteId: string;
    createdById: string;
    title: string;
    message: string;
    expiresAt: string;
    createdAt: string;
}

export interface CreateNoteRequest {
    title: string;
    content: string;
    happenedAt?: string;
    folderId?: string | null;
    isPinned?: boolean;
    isArchived?: boolean;
    notifyUsers?: boolean;
    references?: Array<Pick<NoteReference, "entityType" | "entityId">>;
}

export type UpdateNoteRequest = Partial<CreateNoteRequest>;

export interface FindNotesFilters {
    page?: number;
    limit?: number;
    search?: string;
    folderId?: string;
    withoutFolder?: boolean;
    isPinned?: boolean;
    isArchived?: boolean;
    happenedFrom?: string;
    happenedTo?: string;
    referenceType?: NoteReferenceEntityType;
    referenceId?: string;
}

export interface PaginatedNotes {
    items: NoteRecord[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface NotesHomeResponse {
    folders: NoteFolder[];
    latestNotes: NoteRecord[];
    notesWithoutFolder: number;
    totalNotes: number;
}

export interface FindNotesByDayFilters {
    date: string;
    search?: string;
    page?: number;
    limit?: number;
}

export interface NotesByDayResponse extends PaginatedNotes {
    date: string;
}

export interface CreateFolderRequest {
    name: string;
    description?: string | null;
}

export type UpdateFolderRequest = Partial<CreateFolderRequest>;

export interface FindNotificationsFilters {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
}

export interface NoteNotificationItem extends NoteNotification {
    isRead: boolean;
    note: {
        id: string;
        title: string;
        folder: Pick<NoteFolder, "id" | "name"> | null;
    };
    createdBy: {
        id: string;
        name: string;
    };
}

export interface NotificationsResponse {
    items: NoteNotificationItem[];
    unreadCount: number;
    pagination: PaginatedNotes["pagination"];
}
