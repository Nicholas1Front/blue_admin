import { useMemo, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faFolder,
    faFolderOpen,
    faPen,
    faCalendarDays,
    faNoteSticky,
    faPlus,
    faSearch,
    faThumbtack,
    faTrashCan,
    faLink,
    faMagnifyingGlass,
    faXmark,
    faBell
} from "@fortawesome/free-solid-svg-icons";

import { useNavigate, useSearchParams } from "react-router-dom";

import { AppHeader } from "../../components/AppHeader/AppHeader";
import { BackLink } from "../../components/BackLink/BackLink";
import { useCategories } from "../../modules/financial";
import { Modal } from "../../components/Modal/Modal";
import {
    useNotesHome,
    useNotesByFilters,
    useNotesByDay,
    useNoteById,
    useNoteReferenceSearch,
    useNotesMutations,
    useFolderMutations
} from "../../modules/notes/notes.hooks";
import type { NoteFolder, NoteRecord, NoteReferenceEntityType, NoteReferenceOption, NoteReferenceSearchEntityType, NoteReferenceSearchFilters } from "../../modules/notes/notes.types";
import "./Notes.css";

type NotesView = "all" | "agenda" | "pinned" | "unfiled" | "folder";

type ReferenceSearchField = { key: keyof NoteReferenceSearchFilters; label: string; placeholder?: string; type?: "text" | "date" | "number" | "select"; options?: Array<{ value: string; label: string }>; };
function getReferenceSearchFields(entityType: NoteReferenceSearchEntityType): ReferenceSearchField[] {
 switch(entityType) {
 case "client": return [{key:"clientId",label:"ID do cliente",placeholder:"ID do cliente"},{key:"clientName",label:"Nome",placeholder:"Nome do cliente"},{key:"clientDocument",label:"CPF/CNPJ",placeholder:"Documento"},{key:"clientAddress",label:"Endereço",placeholder:"Endereço"}];
 case "equipament": return [{key:"equipamentId",label:"ID do equipamento",placeholder:"ID do equipamento"},{key:"equipamentClientId",label:"ID do cliente",placeholder:"ID do cliente"},{key:"equipamentClientName",label:"Cliente",placeholder:"Nome do cliente"},{key:"equipamentClientDocument",label:"Documento do cliente",placeholder:"CPF/CNPJ"},{key:"equipamentType",label:"Tipo",placeholder:"Tipo de equipamento"},{key:"equipamentBrand",label:"Marca",placeholder:"Marca"},{key:"equipamentModel",label:"Modelo",placeholder:"Modelo"},{key:"equipamentMainIdentification",label:"Identificação principal",placeholder:"Identificação principal"},{key:"equipamentAdditionalIdentification",label:"Identificação adicional",placeholder:"Identificação adicional"}];
 case "service": return [{key:"serviceSearch",label:"Busca geral",placeholder:"Cliente, equipamento, atividade ou código"},{key:"serviceId",label:"ID do serviço",placeholder:"ID completo"},{key:"serviceClientName",label:"Nome do cliente",placeholder:"Cliente"},{key:"serviceClientDocument",label:"Documento do cliente",placeholder:"CPF/CNPJ"},{key:"serviceClientId",label:"ID do cliente",placeholder:"ID do cliente"},{key:"serviceEquipamentId",label:"ID do equipamento",placeholder:"ID do equipamento"},{key:"serviceEquipament",label:"Equipamento",placeholder:"Tipo, marca, modelo ou identificação"},{key:"serviceStatus",label:"Status do serviço",type:"select",options:[{value:"",label:"Todos os status"},{value:"pendente",label:"Pendente"},{value:"aguardando_resposta_cliente",label:"Aguardando cliente"},{value:"cancelado",label:"Cancelado"},{value:"aguardando_peças",label:"Aguardando peças"},{value:"em_execução",label:"Em execução"},{value:"finalizado",label:"Finalizado"},{value:"equipamento_saiu",label:"Equipamento saiu"},{value:"aguardando_pagamento",label:"Aguardando pagamento"},{value:"pagamento_atrasado",label:"Pagamento atrasado"},{value:"pagamento_recebido",label:"Pagamento recebido"}]},{key:"serviceEntryDateFrom",label:"Entrada a partir de",type:"date"},{key:"serviceEntryDateTo",label:"Entrada até",type:"date"},{key:"serviceExitDateFrom",label:"Saída a partir de",type:"date"},{key:"serviceExitDateTo",label:"Saída até",type:"date"},{key:"serviceExitDateIsNull",label:"Situação da saída",type:"select",options:[{value:"",label:"Todas"},{value:"true",label:"Sem saída"},{value:"false",label:"Já saiu"}]},{key:"serviceHoursWorkedMin",label:"Horas mínimas",type:"number"},{key:"serviceHoursWorkedMax",label:"Horas máximas",type:"number"},{key:"serviceTitheStatus",label:"Status do dízimo",type:"select",options:[{value:"",label:"Todos"},{value:"aguardando",label:"Aguardando"},{value:"não concluído",label:"Não concluído"},{value:"concluído",label:"Concluído"}]},{key:"serviceTitheTransactionId",label:"ID da transação do dízimo",placeholder:"ID da transação"},{key:"serviceActivityId",label:"ID da atividade",placeholder:"ID da atividade"},{key:"serviceActivityTitle",label:"Título da atividade",placeholder:"Título"},{key:"serviceActivityDescription",label:"Descrição da atividade",placeholder:"Descrição"},{key:"serviceActivityStatus",label:"Status da atividade",type:"select",options:[{value:"",label:"Todos"},{value:"pendente",label:"Pendente"},{value:"em_execução",label:"Em execução"},{value:"concluida",label:"Concluída"},{value:"cancelada",label:"Cancelada"}]},{key:"serviceActivityStartFrom",label:"Atividade iniciada a partir de",type:"date"},{key:"serviceActivityStartTo",label:"Atividade iniciada até",type:"date"},{key:"serviceActivityEndFrom",label:"Atividade encerrada a partir de",type:"date"},{key:"serviceActivityEndTo",label:"Atividade encerrada até",type:"date"},{key:"serviceTransactionType",label:"Tipo de lançamento",type:"select",options:[{value:"",label:"Todos"},{value:"income",label:"Entrada"},{value:"expense",label:"Saída"}]},{key:"serviceTransactionCategoryId",label:"ID da categoria financeira",placeholder:"ID da categoria"},{key:"serviceTransactionCategoryName",label:"Nome da categoria financeira",placeholder:"Categoria"},{key:"serviceTransactionDescription",label:"Descrição do lançamento",placeholder:"Descrição"},{key:"serviceTransactionValueMin",label:"Valor mínimo do lançamento",type:"number"},{key:"serviceTransactionValueMax",label:"Valor máximo do lançamento",type:"number"},{key:"serviceTransactionReferenceDateFrom",label:"Lançamento a partir de",type:"date"},{key:"serviceTransactionReferenceDateTo",label:"Lançamento até",type:"date"},{key:"serviceHistoryId",label:"ID do evento do histórico",placeholder:"ID do evento"},{key:"serviceHistoryEventType",label:"Tipo do evento",placeholder:"Tipo do evento"},{key:"serviceHistoryDescription",label:"Descrição do evento",placeholder:"Descrição"},{key:"serviceHistoryDateFrom",label:"Histórico a partir de",type:"date"},{key:"serviceHistoryDateTo",label:"Histórico até",type:"date"}];
 case "budget": return [{key:"budgetSearch",label:"Busca geral",placeholder:"Cliente, equipamento, item ou observação"},{key:"budgetId",label:"ID do orçamento",placeholder:"ID completo do orçamento"},{key:"budgetClientId",label:"ID do cliente",placeholder:"ID do cliente"},{key:"budgetClientName",label:"Cliente",placeholder:"Nome do cliente"},{key:"budgetClientDocument",label:"Documento do cliente",placeholder:"CPF/CNPJ"},{key:"budgetEquipamentId",label:"ID do equipamento",placeholder:"ID do equipamento"},{key:"budgetEquipament",label:"Equipamento",placeholder:"Marca, modelo ou identificação"},{key:"budgetStatus",label:"Status",type:"select",options:[{value:"",label:"Todos os status"},{value:"rascunho",label:"Rascunho"},{value:"enviado",label:"Enviado"},{value:"aprovado",label:"Aprovado"},{value:"rejeitado",label:"Rejeitado"},{value:"expirado",label:"Expirado"},{value:"cancelado",label:"Cancelado"}]},{key:"budgetPaymentCondition",label:"Condição de pagamento",placeholder:"Ex.: à vista"},{key:"budgetValidity",label:"Validade",placeholder:"Validade do orçamento"},{key:"budgetWarranty",label:"Garantia",placeholder:"Garantia"},{key:"budgetDeliveryTime",label:"Prazo de entrega",placeholder:"Prazo de entrega"},{key:"budgetObservations",label:"Observações",placeholder:"Observações"},{key:"budgetCreatedAtFrom",label:"Criado a partir de",type:"date"},{key:"budgetCreatedAtTo",label:"Criado até",type:"date"},{key:"budgetUpdatedAtFrom",label:"Atualizado a partir de",type:"date"},{key:"budgetUpdatedAtTo",label:"Atualizado até",type:"date"},{key:"budgetTotalAmountMin",label:"Valor total mínimo",type:"number"},{key:"budgetTotalAmountMax",label:"Valor total máximo",type:"number"},{key:"budgetFinalAmountMin",label:"Valor final mínimo",type:"number"},{key:"budgetFinalAmountMax",label:"Valor final máximo",type:"number"},{key:"budgetGlobalDiscountMin",label:"Desconto global mínimo (%)",type:"number"},{key:"budgetGlobalDiscountMax",label:"Desconto global máximo (%)",type:"number"},{key:"budgetItemId",label:"ID do item",placeholder:"ID do item"},{key:"budgetItemTitle",label:"Item",placeholder:"Nome do item"},{key:"budgetItemDescription",label:"Descrição do item",placeholder:"Descrição"},{key:"budgetItemCategoryId",label:"ID da categoria do item",placeholder:"ID da categoria"},{key:"budgetItemCategoryName",label:"Categoria do item",placeholder:"Nome da categoria"},{key:"budgetItemQuantityMin",label:"Quantidade mínima do item",type:"number"},{key:"budgetItemQuantityMax",label:"Quantidade máxima do item",type:"number"},{key:"budgetItemUnitValueMin",label:"Valor unitário mínimo",type:"number"},{key:"budgetItemUnitValueMax",label:"Valor unitário máximo",type:"number"},{key:"budgetItemTotalAmountMin",label:"Valor do item mínimo",type:"number"},{key:"budgetItemTotalAmountMax",label:"Valor do item máximo",type:"number"},{key:"budgetItemDiscountMin",label:"Desconto do item mínimo (%)",type:"number"},{key:"budgetItemDiscountMax",label:"Desconto do item máximo (%)",type:"number"},{key:"budgetHistoryId",label:"ID do evento do histórico",placeholder:"ID do evento"},{key:"budgetHistoryEventType",label:"Tipo do evento",placeholder:"Tipo do evento"},{key:"budgetHistoryDescription",label:"Descrição do evento",placeholder:"Descrição"},{key:"budgetHistoryCreatedAtFrom",label:"Histórico a partir de",type:"date"},{key:"budgetHistoryCreatedAtTo",label:"Histórico até",type:"date"}];
 case "vehicle": return [{key:"vehicleSearch",label:"Busca geral",placeholder:"Nome, placa, RENAVAM ou histórico"},{key:"vehicleId",label:"ID do veículo",placeholder:"ID do veículo"},{key:"vehicleTitle",label:"Nome / identificação",placeholder:"Título do veículo"},{key:"vehiclePlate",label:"Placa",placeholder:"Placa"},{key:"vehicleRenavam",label:"RENAVAM",placeholder:"RENAVAM"},{key:"vehicleCrlv",label:"CRLV",placeholder:"CRLV"},{key:"vehicleCrv",label:"CRV",placeholder:"CRV"},{key:"vehicleObservations",label:"Observações",placeholder:"Observações"},{key:"vehicleCurrentKilometerMin",label:"Quilometragem atual mínima",type:"number"},{key:"vehicleCurrentKilometerMax",label:"Quilometragem atual máxima",type:"number"},{key:"vehicleCreatedAtFrom",label:"Cadastro a partir de",type:"date"},{key:"vehicleCreatedAtTo",label:"Cadastro até",type:"date"},{key:"vehicleUpdatedAtFrom",label:"Atualização a partir de",type:"date"},{key:"vehicleUpdatedAtTo",label:"Atualização até",type:"date"},{key:"vehicleHistoryId",label:"ID do evento",placeholder:"ID do evento"},{key:"vehicleHistoryEventType",label:"Tipo do evento",type:"select",options:[{value:"",label:"Todos"},{value:"maintenance",label:"Manutenção"},{value:"issue",label:"Problema identificado"},{value:"observation",label:"Observação"},{value:"problem_solved",label:"Problema resolvido"},{value:"odometer_reset",label:"Reinicialização do hodômetro"}]},{key:"vehicleHistoryDescription",label:"Descrição do evento",placeholder:"Descrição"},{key:"vehicleHistoryKilometerMin",label:"Quilometragem mínima do evento",type:"number"},{key:"vehicleHistoryKilometerMax",label:"Quilometragem máxima do evento",type:"number"},{key:"vehicleHistoryDateFrom",label:"Evento a partir de",type:"date"},{key:"vehicleHistoryDateTo",label:"Evento até",type:"date"}];
 case "financial_transaction": return [{key:"transactionDescription",label:"Descrição",placeholder:"Descrição do lançamento"},{key:"transactionType",label:"Tipo",type:"select",options:[{value:"",label:"Todos os tipos"},{value:"income",label:"Receita"},{value:"expense",label:"Despesa"}]},{key:"transactionCategoryId",label:"Categoria",type:"select",options:[{value:"",label:"Todas as categorias"}]},{key:"transactionValue",label:"Valor exato",type:"number"},{key:"transactionDate",label:"Data de referência",type:"date"}];
 }
}


function getLocalDateInputValue() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function shiftDate(value: string, days: number) {
    const date = new Date(`${value}T12:00:00`);
    date.setDate(date.getDate() + days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatAgendaDate(value: string) {
    return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
}

function getPreview(content: string) {
    return content.replace(/\s+/g, " ").trim();
}

function isNotificationActive(note: NoteRecord | null | undefined) {
    return Boolean(note?.notification && new Date(note.notification.expiresAt).getTime() > Date.now());
}

function getReferenceTypeLabel(entityType: NoteReferenceEntityType) {
    const labels: Record<NoteReferenceEntityType, string> = {
        service: "Ordem de serviço",
        financial_transaction: "Lançamento financeiro",
        budget: "Orçamento",
        vehicle: "Veículo",
        client: "Cliente",
        equipament: "Equipamento",
        user: "Usuário"
    };
    return labels[entityType];
}

function getReferenceDetailPath(reference: NoteReferenceOption): string | null {
    switch (reference.entityType) {
        case "service":
            return `/services/${encodeURIComponent(reference.entityId)}`;
        case "budget":
            return `/budgets/${encodeURIComponent(reference.entityId)}`;
        case "vehicle":
            return `/vehicles/${encodeURIComponent(reference.entityId)}`;
        default:
            return null;
    }
}

function getExistingReferenceOption(reference: NoteRecord["references"][number]): NoteReferenceOption {
    const entityType = reference.entityType;
    return {
        entityType,
        entityId: reference.entityId,
        title: `${getReferenceTypeLabel(entityType)} · ${reference.entityId.slice(0, 8)}`,
        subtitle: "Referência vinculada"
    };
}

export function Notes() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const linkedNoteId = searchParams.get("noteId") ?? undefined;
    const linkedNoteQuery = useNoteById(linkedNoteId);
    const homeQuery = useNotesHome();
    const { create: createNote, update: updateNote, remove: removeNote } = useNotesMutations();
    const { create: createFolder, update: updateFolder, remove: removeFolder } = useFolderMutations();

    const [view, setView] = useState<NotesView>("all");
    const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
    const [selectedNotesPage, setSelectedNotesPage] = useState(1);
    const [search, setSearch] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [happenedFrom, setHappenedFrom] = useState("");
    const [happenedTo, setHappenedTo] = useState("");
    const [referenceTypeFilter, setReferenceTypeFilter] = useState<NoteReferenceEntityType | "">("");
    const [referenceIdFilter, setReferenceIdFilter] = useState("");
    const [expandedNoteIds, setExpandedNoteIds] = useState<Set<string>>(new Set());
    const [selectedDate, setSelectedDate] = useState(getLocalDateInputValue());
    const [selectedDatePage, setSelectedDatePage] = useState(1);
    const [newNoteDate, setNewNoteDate] = useState(getLocalDateInputValue());
    const [newNoteFolderId, setNewNoteFolderId] = useState<string | null>(null);
    const [selectedReferences, setSelectedReferences] = useState<NoteReferenceOption[]>([]);
    const [linkedReferenceOverride, setLinkedReferenceOverride] = useState<{ noteId: string; references: NoteReferenceOption[] } | null>(null);
    const [referencePickerStage, setReferencePickerStage] = useState<"closed" | "types" | "search">("closed");
    const [referenceType, setReferenceType] = useState<NoteReferenceSearchEntityType>("service");
    const [referenceFilters, setReferenceFilters] = useState<NoteReferenceSearchFilters>({});
    const [submittedReferenceFilters, setSubmittedReferenceFilters] = useState<NoteReferenceSearchFilters>({});
    const [editorNote, setEditorNote] = useState<NoteRecord | null>(null);
    const [editorOpen, setEditorOpen] = useState(false);
    const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
    const [cardDeleteTarget, setCardDeleteTarget] = useState<NoteRecord | null>(null);
    const [cardActionError, setCardActionError] = useState<string | null>(null);
    const [notificationPendingNoteId, setNotificationPendingNoteId] = useState<string | null>(null);
    const [folderFormOpen, setFolderFormOpen] = useState(false);
    const [folderName, setFolderName] = useState("");
    const [folderSearch, setFolderSearch] = useState("");
    const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
    const [editingFolderName, setEditingFolderName] = useState("");
    const [deleteFolderTarget, setDeleteFolderTarget] = useState<NoteFolder | null>(null);
    const [folderError, setFolderError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [referenceNavigationMessage, setReferenceNavigationMessage] = useState<string | null>(null);

    const referenceSearchQuery = useNoteReferenceSearch(referenceType, submittedReferenceFilters, referencePickerStage === "search");
    const transactionCategoriesQuery = useCategories();
    const referenceSearchFields = getReferenceSearchFields(referenceType).map(field =>
        field.key === "transactionCategoryId"
            ? {
                ...field,
                options: [
                    { value: "", label: "Todas as categorias" },
                    ...(transactionCategoriesQuery.data ?? []).map(category => ({
                        value: category.id,
                        label: category.name
                    }))
                ]
            }
            : field
    );
    const hasSubmittedReferenceFilters = Object.values(submittedReferenceFilters).some(value => value !== undefined && value !== "");

    const filters = useMemo(() => ({
        page: selectedNotesPage,
        limit: 50,
        search: search.trim() || undefined,
        isPinned: view === "pinned" ? true : undefined,
        withoutFolder: view === "unfiled" ? true : undefined,
        folderId: view === "folder" ? selectedFolderId ?? undefined : undefined,
        isArchived: false,
        happenedFrom: happenedFrom || undefined,
        happenedTo: happenedTo || undefined,
        referenceType: referenceTypeFilter || undefined,
        referenceId: referenceIdFilter.trim() || undefined
    }), [search, view, selectedFolderId, selectedNotesPage, happenedFrom, happenedTo, referenceTypeFilter, referenceIdFilter]);

    const filtersValid = !happenedFrom || !happenedTo || happenedFrom <= happenedTo;
    const hasNoteSearchCriteria = Boolean(search.trim() || happenedFrom || happenedTo || referenceTypeFilter || referenceIdFilter.trim() || (view !== "all" && view !== "agenda"));

    const notesQuery = useNotesByFilters(filters, view !== "agenda" && filtersValid);
    const dayQuery = useNotesByDay({
        date: selectedDate,
        search: search.trim() || undefined,
        page: selectedDatePage,
        limit: 50
    }, view === "agenda");
    const activeQuery = view === "agenda" ? dayQuery : notesQuery;
    const sourceNotes = view === "agenda" ? dayQuery.data?.items ?? [] : filtersValid ? notesQuery.data?.items ?? [] : [];
    const notes = sourceNotes;
    const folders = homeQuery.data?.folders ?? [];
    const visibleFolders = folders.filter(folder => folder.name.toLocaleLowerCase("pt-BR").includes(folderSearch.trim().toLocaleLowerCase("pt-BR")));
    const activeEditorNote = linkedNoteId ? linkedNoteQuery.data ?? null : editorNote;
    const linkedReferences = linkedNoteId && linkedNoteQuery.data
        ? linkedNoteQuery.data.references.map(getExistingReferenceOption)
        : null;
    const activeNoteReferences = linkedReferences
        ? linkedReferenceOverride && linkedReferenceOverride.noteId === linkedNoteId
            ? linkedReferenceOverride.references
            : linkedReferences
        : selectedReferences;
    const editorIsOpen = editorOpen || Boolean(activeEditorNote);

    function toggleNoteExpanded(noteId: string) {
        setExpandedNoteIds(current => {
            const next = new Set(current);
            if (next.has(noteId)) next.delete(noteId);
            else next.add(noteId);
            return next;
        });
    }

    function clearNoteFilters() {
        setHappenedFrom("");
        setHappenedTo("");
        setReferenceTypeFilter("");
        setReferenceIdFilter("");
        setSelectedNotesPage(1);
    }

    function clearLinkedNoteId() {
        if (!linkedNoteId) return;
        setSearchParams(current => {
            const next = new URLSearchParams(current);
            next.delete("noteId");
            return next;
        }, { replace: true });
    }

    function closeEditor() {
        setEditorOpen(false);
        setEditorNote(null);
        setSelectedReferences([]);
        setDeleteConfirmationOpen(false);
        setLinkedReferenceOverride(null);
        setReferenceNavigationMessage(null);
        setReferencePickerStage("closed");
        setReferenceFilters({});
        setSubmittedReferenceFilters({});
        clearLinkedNoteId();
    }

    function updateActiveReferences(references: NoteReferenceOption[]) {
        if (linkedNoteId && linkedNoteQuery.data) {
            setLinkedReferenceOverride({ noteId: linkedNoteId, references });
        } else {
            setSelectedReferences(references);
        }
    }

    function openNewNote() {
        clearLinkedNoteId();
        setEditorNote(null);
        setNewNoteDate(view === "agenda" ? selectedDate : getLocalDateInputValue());
        setNewNoteFolderId(view === "folder" ? selectedFolderId : null);
        setSelectedReferences([]);
        setReferenceNavigationMessage(null);
        setReferencePickerStage("closed");
        setReferenceFilters({});
        setSubmittedReferenceFilters({});
        setFormError(null);
        setEditorOpen(true);
    }

    function openNote(note: NoteRecord) {
        clearLinkedNoteId();
        setEditorNote(note);
        setSelectedReferences(note.references.map(getExistingReferenceOption));
        setReferenceNavigationMessage(null);
        setReferencePickerStage("closed");
        setReferenceFilters({});
        setSubmittedReferenceFilters({});
        setFormError(null);
        setEditorOpen(true);
    }

    function handleOpenReference(reference: NoteReferenceOption) {
        const detailPath = getReferenceDetailPath(reference);
        if (!detailPath) {
            setReferenceNavigationMessage(
                "Este registro ainda não possui uma página de detalhes navegável. A anotação continua aberta."
            );
            return;
        }

        setReferenceNavigationMessage(null);
        navigate(detailPath);
    }

    async function handleSaveNote(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (referencePickerStage !== "closed") return;
        const form = new FormData(event.currentTarget);
        const title = String(form.get("title") ?? "").trim();
        const content = String(form.get("content") ?? "").trim();
        const happenedAt = String(form.get("happenedAt") ?? "");
        const folderId = String(form.get("folderId") ?? "") || null;
        const isPinned = form.get("isPinned") === "on";
        const notifyUsers = form.get("notifyUsers") === "on";

        if (!title || !content) {
            setFormError("Informe o título e o conteúdo da anotação.");
            return;
        }

        const data = {
            title,
            content,
            happenedAt: happenedAt || undefined,
            folderId,
            isPinned,
            notifyUsers,
            references: activeNoteReferences.map(({ entityType, entityId }) => ({ entityType, entityId }))
        };
        try {
            if (activeEditorNote) {
                await updateNote.mutateAsync({ id: activeEditorNote.id, data });
                setSelectedNotesPage(1);
                setSelectedDatePage(1);
            } else {
                await createNote.mutateAsync(data);
                setSelectedNotesPage(1);
                setSelectedDatePage(1);
            }
            closeEditor();
        } catch {
            setFormError("Não foi possível salvar. Confira os dados e tente novamente.");
        }
    }

    async function handleCreateFolder(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = folderName.trim();
        if (!name) return;
        try {
            await createFolder.mutateAsync({ name });
            setFolderName("");
            setFolderError(null);
            setFolderFormOpen(false);
        } catch {
            setFolderError("Não foi possível criar a pasta. Verifique se o nome já existe.");
        }
    }

    function startFolderEdit(folder: NoteFolder) {
        setEditingFolderId(folder.id);
        setEditingFolderName(folder.name);
        setFolderError(null);
    }

    async function handleUpdateFolder(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editingFolderId) return;
        const name = editingFolderName.trim();
        if (!name) { setFolderError("Informe o nome da pasta."); return; }
        try {
            await updateFolder.mutateAsync({ id: editingFolderId, data: { name } });
            setEditingFolderId(null);
            setEditingFolderName("");
            setFolderError(null);
        } catch {
            setFolderError("Não foi possível renomear a pasta. Verifique se o nome já existe.");
        }
    }

    async function handleDeleteFolder() {
        if (!deleteFolderTarget) return;
        try {
            await removeFolder.mutateAsync(deleteFolderTarget.id);
            if (selectedFolderId === deleteFolderTarget.id) {
                setView("all"); setSelectedFolderId(null); setSelectedNotesPage(1);
            }
            setFolderError(null);
            setDeleteFolderTarget(null);
        } catch {
            setFolderError("Não foi possível excluir a pasta. Tente novamente.");
        }
    }

    async function handleDeleteCardNote() {
        if (!cardDeleteTarget) return;

        const shouldMoveAgendaPageBack = view === "agenda"
            && selectedDatePage > 1
            && (dayQuery.data?.items.length ?? 0) === 1;
        const shouldMoveNotesPageBack = view !== "agenda"
            && selectedNotesPage > 1
            && (notesQuery.data?.items.length ?? 0) === 1;

        try {
            await removeNote.mutateAsync(cardDeleteTarget.id);
            if (shouldMoveAgendaPageBack) setSelectedDatePage(page => page - 1);
            else if (shouldMoveNotesPageBack) setSelectedNotesPage(page => page - 1);
            setCardDeleteTarget(null);
            setCardActionError(null);
        } catch {
            setCardActionError("Não foi possível excluir a anotação. Tente novamente.");
        }
    }

    async function handleToggleNoteNotification(note: NoteRecord) {
        setNotificationPendingNoteId(note.id);
        setCardActionError(null);
        try {
            await updateNote.mutateAsync({
                id: note.id,
                data: { notifyUsers: !isNotificationActive(note) }
            });
        } catch {
            setCardActionError("Não foi possível atualizar a notificação da anotação.");
        } finally {
            setNotificationPendingNoteId(null);
        }
    }

    function handleOpenNoteReferences(note: NoteRecord) {
        openNote(note);
        setReferencePickerStage("types");
    }

    async function handleDeleteNote() {
        if (!activeEditorNote) return;

        const shouldMoveAgendaPageBack = view === "agenda"
            && selectedDatePage > 1
            && (dayQuery.data?.items.length ?? 0) === 1;
        const shouldMoveNotesPageBack = view !== "agenda"
            && selectedNotesPage > 1
            && (notesQuery.data?.items.length ?? 0) === 1;

        try {
            await removeNote.mutateAsync(activeEditorNote.id);
            if (shouldMoveAgendaPageBack) setSelectedDatePage(page => page - 1);
            else if (shouldMoveNotesPageBack) setSelectedNotesPage(page => page - 1);
            closeEditor();
        } catch {
            setFormError("Não foi possível excluir a anotação.");
            setDeleteConfirmationOpen(true);
        }
    }

    return (
        <main className="notes-page">
            <title>Anotações | Blue Admin</title>
            <AppHeader />

            <nav className="page-back-row" aria-label="Navegação da página">
                <BackLink to="/dashboard" label="Voltar ao painel principal" />
            </nav>

            <div className="notes-content">
                {linkedNoteId && linkedNoteQuery.isPending && <p className="notes-linked-note-state">Abrindo anotação…</p>}
                {linkedNoteId && linkedNoteQuery.isError && (
                    <p className="notes-linked-note-state notes-linked-note-state--error" role="alert">
                        Não foi possível abrir esta anotação. Ela pode ter sido excluída.
                        <button type="button" onClick={clearLinkedNoteId}>Voltar às anotações</button>
                    </p>
                )}
                <header className="notes-heading">
                    <div>
                        <span className="notes-eyebrow">Organização pessoal</span>
                        <h1>Anotações</h1>
                        <p>Guarde informações importantes da oficina em um só lugar.</p>
                    </div>
                    <button className="notes-primary-button" type="button" onClick={openNewNote}>
                        <FontAwesomeIcon icon={faPlus} /> Nova anotação
                    </button>
                </header>

                <div className="notes-workspace">
                    <aside className="notes-sidebar" aria-label="Organizar anotações">
                        <div className="notes-sidebar__section-heading notes-sidebar__navigation-heading"><span>Navegação</span></div>
                        {homeQuery.isError && <p className="notes-home-error" role="alert">Não foi possível carregar pastas e contadores. <button type="button" onClick={() => void homeQuery.refetch()}>Tentar novamente</button></p>}
                        <section className="notes-quick-nav" aria-label="Atalhos de anotações">
                            <button className={view === "all" ? "notes-nav-item is-active" : "notes-nav-item"} type="button" aria-pressed={view === "all"} onClick={() => { setView("all"); setSelectedFolderId(null); setSelectedNotesPage(1); }}>
                                <FontAwesomeIcon icon={faNoteSticky} /> <span className="notes-nav-item__label">Todas as anotações</span>
                                <span>{homeQuery.data?.totalNotes ?? "—"}</span>
                            </button>
                            <button className={view === "agenda" ? "notes-nav-item is-active" : "notes-nav-item"} type="button" aria-pressed={view === "agenda"} onClick={() => { setView("agenda"); setSelectedFolderId(null); setSelectedNotesPage(1); }}>
                                <FontAwesomeIcon icon={faCalendarDays} /> <span className="notes-nav-item__label">Agenda</span>
                            </button>
                            <button className={view === "pinned" ? "notes-nav-item is-active" : "notes-nav-item"} type="button" aria-pressed={view === "pinned"} onClick={() => { setView("pinned"); setSelectedFolderId(null); setSelectedNotesPage(1); }}>
                                <FontAwesomeIcon icon={faThumbtack} /> <span className="notes-nav-item__label">Fixadas</span>
                            </button>
                            <button className={view === "unfiled" ? "notes-nav-item is-active" : "notes-nav-item"} type="button" aria-pressed={view === "unfiled"} onClick={() => { setView("unfiled"); setSelectedFolderId(null); setSelectedNotesPage(1); }}>
                                <FontAwesomeIcon icon={faFolderOpen} /> <span className="notes-nav-item__label">Sem pasta</span>
                                <span>{homeQuery.data?.notesWithoutFolder ?? "—"}</span>
                            </button>
                        </section>

                        <div className="notes-sidebar__section">
                            <div className="notes-sidebar__section-heading">
                                <span>Pastas</span>
                                <button type="button" aria-label="Criar pasta" title="Criar pasta" onClick={() => { setFolderFormOpen(value => !value); setFolderError(null); }}>
                                    <FontAwesomeIcon icon={faPlus} />
                                </button>
                            </div>
                            <label className="notes-folder-search"><FontAwesomeIcon icon={faSearch} aria-hidden="true" /><input value={folderSearch} onChange={event => setFolderSearch(event.target.value)} placeholder="Pesquisar pastas" aria-label="Pesquisar pastas" /></label>
                            {folderFormOpen && (
                                <form className="notes-folder-form" onSubmit={handleCreateFolder}>
                                    <input aria-label="Nome da nova pasta" placeholder="Nome da pasta" value={folderName} onChange={event => setFolderName(event.target.value)} maxLength={100} autoFocus />
                                    <button type="submit" disabled={createFolder.isPending || !folderName.trim()}>{createFolder.isPending ? "Criando…" : "Criar"}</button>
                                </form>
                            )}
                            {folderError && <p className="notes-folder-error" role="alert">{folderError}</p>}
                            <div className="notes-folder-grid">
                                {visibleFolders.map(folder => (
                                    <div className="notes-folder-row" key={folder.id}>
                                    {editingFolderId === folder.id ? (
                                        <form className="notes-folder-form notes-folder-form--edit" onSubmit={handleUpdateFolder}>
                                            <input aria-label="Novo nome da pasta" value={editingFolderName} onChange={event => setEditingFolderName(event.target.value)} maxLength={100} autoFocus />
                                            <button type="submit" disabled={updateFolder.isPending || !editingFolderName.trim()}>{updateFolder.isPending ? "Salvando…" : "Salvar"}</button>
                                            <button type="button" onClick={() => setEditingFolderId(null)} disabled={updateFolder.isPending}>Cancelar</button>
                                        </form>
                                    ) : (
                                        <>
                                            <button className={view === "folder" && selectedFolderId === folder.id ? "notes-nav-item is-active" : "notes-nav-item"} type="button" aria-pressed={view === "folder" && selectedFolderId === folder.id} onClick={() => { setView("folder"); setSelectedFolderId(folder.id); setSelectedNotesPage(1); }}>
                                                <FontAwesomeIcon icon={faFolder} /> <span className="notes-nav-item__name">{folder.name}</span><span>{folder._count.notes}</span>
                                            </button>
                                            <div className="notes-folder-actions">
                                                <button type="button" aria-label={`Renomear pasta ${folder.name}`} title="Renomear pasta" onClick={() => startFolderEdit(folder)}><FontAwesomeIcon icon={faPen} /></button>
                                                <button type="button" aria-label={`Excluir pasta ${folder.name}`} title="Excluir pasta" onClick={() => { setDeleteFolderTarget(folder); setFolderError(null); }}><FontAwesomeIcon icon={faTrashCan} /></button>
                                            </div>
                                        </>
                                    )}
                                    </div>
                                ))}
                            </div>
                            {folders.length === 0 && !homeQuery.isPending && <p className="notes-sidebar__empty">Crie pastas para organizar suas anotações.</p>}
                            {folders.length > 0 && visibleFolders.length === 0 && <p className="notes-sidebar__empty">Nenhuma pasta corresponde à pesquisa.</p>}
                        </div>
                    </aside>

                    <section className="notes-list-panel" aria-label="Lista de anotações">
                        <div className="notes-list-toolbar">
                            <div>
                                <h2>{view === "agenda" ? "Agenda do dia" : view === "pinned" ? "Anotações fixadas" : view === "unfiled" ? "Sem pasta" : view === "folder" ? folders.find(folder => folder.id === selectedFolderId)?.name ?? "Pasta" : "Todas as anotações"}</h2>
                                <span>{view === "agenda" ? dayQuery.data?.pagination.total ?? 0 : notesQuery.data?.pagination.total ?? 0} {(view === "agenda" ? dayQuery.data?.pagination.total : notesQuery.data?.pagination.total) === 1 ? "anotação" : "anotações"}</span>
                            </div>
                            <div className="notes-toolbar-actions">
                                <label className="notes-search">
                                    <FontAwesomeIcon icon={faSearch} aria-hidden="true" />
                                    <input value={search} onChange={event => { setSearch(event.target.value); setSelectedDatePage(1); setSelectedNotesPage(1); }} placeholder="Buscar anotações" aria-label="Buscar anotações" />
                                </label>
                                {view !== "agenda" && <button className="notes-filter-toggle" type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(value => !value)}>{filtersOpen ? "Ocultar filtros" : "Filtros"}{[happenedFrom, happenedTo, referenceTypeFilter, referenceIdFilter.trim()].filter(Boolean).length > 0 && <span>{[happenedFrom, happenedTo, referenceTypeFilter, referenceIdFilter.trim()].filter(Boolean).length}</span>}</button>}
                            </div>
                        </div>

                        {filtersOpen && view !== "agenda" && (
                            <div className="notes-filter-panel">
                                <label><span>Data da anotação a partir de</span><input type="date" value={happenedFrom} onChange={event => { setHappenedFrom(event.target.value); setSelectedNotesPage(1); }} /></label>
                                <label><span>Data da anotação até</span><input type="date" value={happenedTo} onChange={event => { setHappenedTo(event.target.value); setSelectedNotesPage(1); }} /></label>
                                <label><span>Tipo de referência</span><select value={referenceTypeFilter} onChange={event => { setReferenceTypeFilter(event.target.value as NoteReferenceEntityType | ""); setSelectedNotesPage(1); }}><option value="">Todos os tipos</option><option value="service">Ordem de serviço</option><option value="financial_transaction">Lançamento financeiro</option><option value="budget">Orçamento</option><option value="vehicle">Veículo</option><option value="client">Cliente</option><option value="equipament">Equipamento</option><option value="user">Usuário</option></select></label>
                                <label><span>ID da referência</span><input value={referenceIdFilter} onChange={event => { setReferenceIdFilter(event.target.value); setSelectedNotesPage(1); }} placeholder="ID exato do registro" /></label>
                                <button className="notes-secondary-button" type="button" onClick={clearNoteFilters}>Limpar filtros</button>
                            </div>
                        )}
                        {!filtersValid && view !== "agenda" && <p className="notes-filter-error" role="alert">A data inicial não pode ser posterior à data final.</p>}
                        {view === "agenda" && (
                            <div className="notes-agenda-controls">
                                <button type="button" aria-label="Dia anterior" onClick={() => { setSelectedDate(value => shiftDate(value, -1)); setSelectedDatePage(1); }}>‹</button>
                                <div>
                                    <strong>{formatAgendaDate(selectedDate)}</strong>
                                    <button type="button" onClick={() => { setSelectedDate(getLocalDateInputValue()); setSelectedDatePage(1); }}>Hoje</button>
                                </div>
                                <input type="date" aria-label="Selecionar dia da agenda" value={selectedDate} onChange={event => { if (event.target.value) { setSelectedDate(event.target.value); setSelectedDatePage(1); } }} />
                                <button type="button" aria-label="Próximo dia" onClick={() => { setSelectedDate(value => shiftDate(value, 1)); setSelectedDatePage(1); }}>›</button>
                            </div>
                        )}
                        {filtersValid && activeQuery.isPending && <div className="notes-state">Carregando anotações…</div>}
                        {filtersValid && activeQuery.isError && (
                            <div className="notes-state notes-state--error" role="alert">
                                Não foi possível carregar as anotações.
                                <button type="button" onClick={() => activeQuery.refetch()}>Tentar novamente</button>
                            </div>
                        )}
                        {filtersValid && !activeQuery.isPending && !activeQuery.isError && notes.length === 0 && (
                            <div className="notes-empty">
                                <span className="notes-empty__icon"><FontAwesomeIcon icon={faNoteSticky} /></span>
                                <h3>{hasNoteSearchCriteria ? "Nenhuma anotação encontrada" : view === "agenda" ? "Nenhuma anotação para este dia" : "Seu espaço está pronto"}</h3>
                                <p>{hasNoteSearchCriteria ? "Tente alterar a busca ou os filtros." : view === "agenda" ? "Adicione uma anotação para esta data." : "Crie sua primeira anotação para guardar uma informação importante."}</p>
                                {!hasNoteSearchCriteria && <button className="notes-primary-button" type="button" onClick={openNewNote}><FontAwesomeIcon icon={faPlus} /> Criar anotação</button>}
                            </div>
                        )}
                        {cardActionError && !cardDeleteTarget && <p className="notes-card-action-error" role="alert">{cardActionError}</p>}
                        <div className={view === "agenda" ? "notes-list notes-list--agenda" : "notes-list"}>
                            {notes.map(note => {
                                const isExpanded = expandedNoteIds.has(note.id);
                                return (
                                    <article key={note.id} className={isExpanded ? "notes-card is-expanded" : "notes-card"}>
                                        <button className="notes-card__open" type="button" onClick={() => openNote(note)} aria-label={`Editar anotação ${note.title}`}>
                                            <span className="notes-card__top"><strong>{note.title}</strong>{note.isPinned && <FontAwesomeIcon className="notes-card__pin" icon={faThumbtack} title="Anotação fixada" />}</span>
                                            <span className={isExpanded ? "notes-card__content is-expanded" : "notes-card__content"}>{isExpanded ? note.content : getPreview(note.content) || "Sem conteúdo"}</span>
                                            <span className="notes-card__meta"><span>{formatDate(note.happenedAt)}</span>{note.folder && <span><FontAwesomeIcon icon={faFolder} /> {note.folder.name}</span>}{note.references.length > 0 && <span title={`${note.references.length} registro(s) relacionado(s)`}><FontAwesomeIcon icon={faLink} /> {note.references.length} vínculo(s)</span>}{isNotificationActive(note) && <span className="notes-card__notification"><FontAwesomeIcon icon={faBell} /> Notificação ativa</span>}</span>
                                        </button>
                                        <button className="notes-card__expand" type="button" aria-expanded={isExpanded} onClick={() => toggleNoteExpanded(note.id)}>{isExpanded ? "Recolher nota" : "Mostrar nota completa"}</button>
                                        <div className="notes-card__actions" role="group" aria-label={`Ações da anotação ${note.title}`}>
                                            <button className="notes-card__action notes-card__action--reference" type="button" onClick={() => handleOpenNoteReferences(note)}><FontAwesomeIcon icon={faLink} /> Referenciar</button>
                                            <button className={isNotificationActive(note) ? "notes-card__action notes-card__action--notification is-active" : "notes-card__action notes-card__action--notification"} type="button" onClick={() => void handleToggleNoteNotification(note)} disabled={notificationPendingNoteId === note.id || updateNote.isPending} aria-pressed={isNotificationActive(note)} aria-busy={notificationPendingNoteId === note.id}>{notificationPendingNoteId === note.id ? "Atualizando…" : <><FontAwesomeIcon icon={faBell} /> {isNotificationActive(note) ? "Desativar notificação" : "Notificar"}</>}</button>
                                            <button className="notes-card__action notes-card__action--delete" type="button" onClick={() => { setCardDeleteTarget(note); setCardActionError(null); }}><FontAwesomeIcon icon={faTrashCan} /> Excluir</button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                        {view !== "agenda" && (notesQuery.data?.pagination.totalPages ?? 0) > 1 && (
                            <nav className="notes-pagination" aria-label="Paginação das anotações">
                                <button type="button" disabled={selectedNotesPage <= 1} onClick={() => setSelectedNotesPage(page => page - 1)}>Anterior</button>
                                <span>Página {selectedNotesPage} de {notesQuery.data?.pagination.totalPages}</span>
                                <button type="button" disabled={selectedNotesPage >= (notesQuery.data?.pagination.totalPages ?? 1)} onClick={() => setSelectedNotesPage(page => page + 1)}>Próxima</button>
                            </nav>
                        )}
                        {view === "agenda" && (dayQuery.data?.pagination.totalPages ?? 0) > 1 && (
                            <nav className="notes-pagination" aria-label="Paginação da agenda">
                                <button type="button" disabled={selectedDatePage <= 1} onClick={() => setSelectedDatePage(page => page - 1)}>Anterior</button>
                                <span>Página {selectedDatePage} de {dayQuery.data?.pagination.totalPages}</span>
                                <button type="button" disabled={selectedDatePage >= (dayQuery.data?.pagination.totalPages ?? 1)} onClick={() => setSelectedDatePage(page => page + 1)}>Próxima</button>
                            </nav>
                        )}
                    </section>
                </div>
            </div>

            {cardDeleteTarget && (
                <Modal isOpen={Boolean(cardDeleteTarget)} title="Excluir anotação" onClose={() => { if (!removeNote.isPending) { setCardDeleteTarget(null); setCardActionError(null); } }} size="default">
                    <div className="notes-delete-confirmation">
                        <div className="notes-delete-confirmation__warning"><FontAwesomeIcon icon={faTrashCan} /><div><strong>Excluir esta anotação?</strong><p>“{cardDeleteTarget.title}” será excluída permanentemente. Esta ação não pode ser desfeita.</p></div></div>
                        {cardActionError && <p className="notes-form-error" role="alert">{cardActionError}</p>}
                        <div className="notes-delete-confirmation__actions">
                            <button className="notes-secondary-button" type="button" onClick={() => { setCardDeleteTarget(null); setCardActionError(null); }} disabled={removeNote.isPending}>Cancelar</button>
                            <button className="notes-danger-button" type="button" onClick={() => void handleDeleteCardNote()} disabled={removeNote.isPending}><FontAwesomeIcon icon={faTrashCan} /> {removeNote.isPending ? "Excluindo…" : "Excluir anotação"}</button>
                        </div>
                    </div>
                </Modal>
            )}

            {deleteFolderTarget && (
                <Modal isOpen={Boolean(deleteFolderTarget)} title="Excluir pasta" onClose={() => setDeleteFolderTarget(null)} size="default">
                    <div className="notes-delete-confirmation">
                        <div className="notes-delete-confirmation__warning"><FontAwesomeIcon icon={faTrashCan} /><div><strong>Excluir a pasta “{deleteFolderTarget.name}”?</strong><p>As anotações desta pasta serão mantidas e ficarão em “Sem pasta”.</p></div></div>
                        {folderError && <p className="notes-form-error" role="alert">{folderError}</p>}
                        <div className="notes-delete-confirmation__actions">
                            <button className="notes-secondary-button" type="button" onClick={() => setDeleteFolderTarget(null)} disabled={removeFolder.isPending}>Cancelar</button>
                            <button className="notes-danger-button" type="button" onClick={() => void handleDeleteFolder()} disabled={removeFolder.isPending}><FontAwesomeIcon icon={faTrashCan} /> {removeFolder.isPending ? "Excluindo…" : "Excluir pasta"}</button>
                        </div>
                    </div>
                </Modal>
            )}

            {editorIsOpen && (
                <Modal isOpen={editorIsOpen} title={deleteConfirmationOpen ? "Excluir anotação" : referencePickerStage === "types" ? "Referenciar registro" : referencePickerStage === "search" ? getReferenceTypeLabel(referenceType) : activeEditorNote ? "Editar anotação" : "Nova anotação"} onClose={() => deleteConfirmationOpen ? setDeleteConfirmationOpen(false) : closeEditor()} size="wide" mobileFullScreen>
                    {deleteConfirmationOpen ? (
            <div className="notes-delete-confirmation">
                <div className="notes-delete-confirmation__warning">
                    <FontAwesomeIcon icon={faTrashCan} />
                    <div>
                        <strong>Tem certeza que deseja excluir esta anotação?</strong>
                        <p>“{activeEditorNote?.title}” será excluída permanentemente. Esta ação não pode ser desfeita.</p>
                    </div>
                </div>
                {formError && <p className="notes-form-error" role="alert">{formError}</p>}
                <div className="notes-delete-confirmation__actions">
                    <button className="notes-secondary-button" type="button" onClick={() => setDeleteConfirmationOpen(false)} disabled={removeNote.isPending}>Cancelar</button>
                    <button className="notes-danger-button" type="button" onClick={() => void handleDeleteNote()} disabled={removeNote.isPending}>
                        <FontAwesomeIcon icon={faTrashCan} /> {removeNote.isPending ? "Excluindo…" : "Excluir anotação"}
                    </button>
                </div>
            </div>
                    ) : (
                    <form className="notes-editor" onSubmit={handleSaveNote}>
                            <div hidden={referencePickerStage !== "closed"}>
                            <label className="notes-field">
                                <span>Título</span>
                                <input name="title" defaultValue={activeEditorNote?.title ?? ""} placeholder="Ex.: Peças para solicitar" maxLength={150} required autoFocus />
                            </label>
                            <label className="notes-field">
                                <span>Anotação</span>
                                <textarea name="content" defaultValue={activeEditorNote?.content ?? ""} placeholder="Escreva aqui os detalhes…" rows={9} required />
                            </label>
                            <div className="notes-editor__fields">
                                <label className="notes-field">
                                    <span>Data do registro</span>
                                    <input name="happenedAt" type="date" defaultValue={activeEditorNote?.happenedAt.slice(0, 10) ?? newNoteDate} />
                                </label>
                                <label className="notes-field">
                                    <span>Pasta</span>
                                    <select name="folderId" defaultValue={activeEditorNote?.folderId ?? newNoteFolderId ?? ""}>
                                        <option value="">Sem pasta</option>
                                        {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                                    </select>
                                </label>
                            </div>
                            <label className="notes-checkbox">
                                <input type="checkbox" name="isPinned" defaultChecked={activeEditorNote?.isPinned ?? false} />
                                <span><FontAwesomeIcon icon={faThumbtack} /> Fixar esta anotação</span>
                            </label>

                            </div>

                            <section className="notes-reference-section" aria-labelledby="notes-reference-title">
                                {referencePickerStage === "closed" ? (
                                    <>
                                        <div className="notes-reference-heading">
                                            <div><h3 id="notes-reference-title"><FontAwesomeIcon icon={faLink} /> Relacionar com</h3><p>Vincule esta anotação a registros do sistema.</p></div>
                                            <button className="notes-secondary-button" type="button" onClick={() => setReferencePickerStage("types")}><FontAwesomeIcon icon={faLink} /> Referenciar</button>
                                        </div>
                                        {activeNoteReferences.length ? (
                                            <div className="notes-reference-selected">
                                                {activeNoteReferences.map(reference => <span className="notes-reference-chip" key={`${reference.entityType}:${reference.entityId}`}>
                                                    <span><strong>{reference.title}</strong><small>{getReferenceTypeLabel(reference.entityType)}</small></span>
                                                    <button className="notes-reference-chip__open" type="button" onClick={() => handleOpenReference(reference)} aria-label={`Abrir ${reference.title}`}>Abrir</button>
                                                    <button type="button" aria-label={`Remover vínculo ${reference.title}`} onClick={() => updateActiveReferences(activeNoteReferences.filter(item => item.entityType !== reference.entityType || item.entityId !== reference.entityId))}><FontAwesomeIcon icon={faXmark} /></button>
                                                </span>)}
                                            </div>
                                        ) : <p className="notes-reference-empty">Nenhum registro relacionado.</p>}
                                        {referenceNavigationMessage && <p className="notes-reference-navigation-message" role="status" aria-live="polite">{referenceNavigationMessage}</p>}
                                    </>
                                ) : (
                                    <div className="notes-reference-picker">
                                        <div className="notes-reference-picker__top">
                                            <button className="notes-secondary-button" type="button" onClick={() => setReferencePickerStage(referencePickerStage === "search" ? "types" : "closed")}>← {referencePickerStage === "search" ? "Tipos de registro" : "Voltar ao editor"}</button>
                                            <strong>{referencePickerStage === "types" ? "Escolha o tipo de registro" : getReferenceTypeLabel(referenceType)}</strong>
                                        </div>
                                        {referencePickerStage === "types" ? (
                                            <div className="notes-reference-type-grid">
                                                {([
                                                    ["service","Ordens de serviço","Busca geral, cliente/equipamento, atividades, lançamentos e histórico"],
                                                    ["budget","Orçamentos","Busca geral, valores, itens, datas, descontos e histórico"],
                                                    ["client","Clientes","Pesquisar por nome, documento ou endereço"],
                                                    ["equipament","Equipamentos","Pesquisar por cliente, tipo, marca, modelo e identificações"],
                                                    ["vehicle","Veículos","Busca geral, documentos, hodômetro, datas e histórico"],
                                                    ["financial_transaction","Lançamentos financeiros","Descrição, tipo, categoria, valor e data"]
                                                ] as Array<[NoteReferenceSearchEntityType,string,string]>).map(([type,label,description]) => <button className="notes-reference-type" type="button" key={type} onClick={() => { setReferenceType(type); setReferenceFilters({}); setSubmittedReferenceFilters({}); setReferencePickerStage("search"); }}>
                                                    <strong>{label}</strong><small>{description}</small>
                                                </button>)}
                                            </div>
                                        ) : (
                                            <>
                                                <div className="notes-reference-filters">
                                                    {referenceSearchFields.map(field => <label className="notes-reference-filter" key={field.key}>
                                                        <span>{field.label}</span>
                                                        {field.type === "select" ? <select value={referenceFilters[field.key] ?? ""} onChange={event => setReferenceFilters(current => ({...current,[field.key]:event.target.value || undefined}))}>
                                                            {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                                                        </select> : <input type={field.type ?? "text"} min={field.type === "number" ? (field.key === "transactionValue" || field.key.includes("Quantity") ? "1" : "0") : undefined} step={field.type === "number" ? "any" : undefined} value={referenceFilters[field.key] ?? ""} placeholder={field.placeholder} onChange={event => setReferenceFilters(current => ({...current,[field.key]:event.target.value || undefined}))} onKeyDown={event => { if(event.key==="Enter"){event.preventDefault();setSubmittedReferenceFilters({...referenceFilters});} }} />}
                                                    </label>)}
                                                </div>
                                                <div className="notes-reference-search-actions">
                                                    <button className="notes-secondary-button" type="button" onClick={() => {setReferenceFilters({});setSubmittedReferenceFilters({});}}>Limpar filtros</button>
                                                    <button className="notes-primary-button" type="button" disabled={!Object.values(referenceFilters).some(value=>value!==undefined&&value!=="")} onClick={() => setSubmittedReferenceFilters({...referenceFilters})}><FontAwesomeIcon icon={faMagnifyingGlass}/> Pesquisar registros</button>
                                                </div>
                                                {hasSubmittedReferenceFilters && referenceSearchQuery.isPending && <p className="notes-reference-state">Pesquisando registros…</p>}
                                                {hasSubmittedReferenceFilters && referenceSearchQuery.isError && <p className="notes-reference-state notes-reference-state--error" role="alert">Não foi possível pesquisar. Tente novamente. <button type="button" onClick={() => void referenceSearchQuery.refetch()}>Tentar novamente</button></p>}
                                                {hasSubmittedReferenceFilters && !referenceSearchQuery.isPending && !referenceSearchQuery.isError && (referenceSearchQuery.data?.length ?? 0)===0 && <p className="notes-reference-state">Nenhum registro encontrado com esses filtros.</p>}
                                                {hasSubmittedReferenceFilters && (referenceSearchQuery.data?.length ?? 0)>0 && <div className="notes-reference-results">
                                                    {referenceSearchQuery.data?.map(option => {const isSelected=activeNoteReferences.some(reference=>reference.entityType===option.entityType&&reference.entityId===option.entityId);return <button key={`${option.entityType}:${option.entityId}`} type="button" className="notes-reference-result" disabled={isSelected} onClick={() => {if(!isSelected)updateActiveReferences([...activeNoteReferences,option]);}}>
                                                        <span><strong>{option.title}</strong><small>{option.subtitle}</small></span><span>{isSelected?"Vinculado":"Adicionar"}</span>
                                                    </button>;})}
                                                </div>}
                                            </>
                                        )}
                                    </div>
                                )}
                            </section>

                            <div hidden={referencePickerStage !== "closed"}>
                            <label className="notes-checkbox notes-notification-checkbox">
                                <input type="checkbox" name="notifyUsers" defaultChecked={isNotificationActive(activeEditorNote)} />
                                <span>
                                    <strong>Notificar a equipe sobre esta anotação</strong>
                                    <small>A notificação fica disponível no sino por 7 dias. Não é um lembrete agendado.</small>
                                </span>
                            </label>

                            {formError && <p className="notes-form-error" role="alert">{formError}</p>}
                            <footer className="notes-editor__footer">
                                {activeEditorNote && <button className="notes-danger-button" type="button" onClick={() => setDeleteConfirmationOpen(true)} disabled={removeNote.isPending}><FontAwesomeIcon icon={faTrashCan} /> Excluir</button>}
                                <span />
                                <button className="notes-secondary-button" type="button" onClick={closeEditor}>Cancelar</button>
                                <button className="notes-primary-button" type="submit" disabled={createNote.isPending || updateNote.isPending}>{createNote.isPending || updateNote.isPending ? "Salvando…" : "Salvar anotação"}</button>
                            </footer>
                            </div>
                        </form>
                    )}
                </Modal>
            )}



        </main>
    );
}
