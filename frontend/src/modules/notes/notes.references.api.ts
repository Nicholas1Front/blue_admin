import { findClients } from "../clients/clients.api";
import { findEquipaments } from "../equipaments/equipaments.api";
import { findServicesByAdvancedFilters } from "../services/services.api";
import { findBudgetsByAdvancedFilters } from "../budgets/queries/queries.api";
import { findVehiclesByFilters } from "../vehicles/vehicles.api";
import { findTransactionsByFilters } from "../financial/transactions/transactions.api";
import type { NoteReferenceOption, NoteReferenceSearchEntityType, NoteReferenceSearchFilters } from "./notes.types";

const maxResults = 8;

function uniqueOptions(options: NoteReferenceOption[]) {
    const unique = new Map<string, NoteReferenceOption>();
    for (const option of options) {
        unique.set(`${option.entityType}:${option.entityId}`, option);
        if (unique.size >= maxResults) break;
    }
    return Array.from(unique.values());
}

function equipamentTitle(brand: string, model: string | null) {
    return [brand, model].filter(Boolean).join(" ");
}

function hasFilters(filters: NoteReferenceSearchFilters) {
    return Object.values(filters).some(value => value !== undefined && value !== "");
}

export async function searchNoteReferenceOptions(
    entityType: NoteReferenceSearchEntityType,
    filters: NoteReferenceSearchFilters
): Promise<NoteReferenceOption[]> {
    if (!hasFilters(filters)) return [];

    switch (entityType) {
        case "client": {
            const clients = await findClients({
                id: filters.clientId,
                name: filters.clientName,
                document: filters.clientDocument,
                address: filters.clientAddress
            });
            return uniqueOptions(clients.map(client => ({
                entityType,
                entityId: client.id,
                title: client.name,
                subtitle: client.document || client.address || "Cliente"
            })));
        }
        case "equipament": {
            const sharedFilters = {
                id: filters.equipamentId,
                type: filters.equipamentType,
                brand: filters.equipamentBrand,
                model: filters.equipamentModel
            };
            const clientSearchActive = Boolean(filters.equipamentClientName || filters.equipamentClientDocument);
            const clients = clientSearchActive
                ? await findClients({
                    id: filters.equipamentClientId,
                    name: filters.equipamentClientName,
                    document: filters.equipamentClientDocument
                })
                : [];
            const clientIds = clientSearchActive
                ? clients.map(client => client.id)
                : filters.equipamentClientId
                    ? [filters.equipamentClientId]
                    : [undefined];
            const generalIdentification = filters.equipamentIdentification;
            const identificationQueries = generalIdentification
                && !filters.equipamentMainIdentification
                && !filters.equipamentAdditionalIdentification
                ? [
                    { mainIdentification: generalIdentification },
                    { additionalIdentification: generalIdentification }
                ]
                : [{
                    mainIdentification: filters.equipamentMainIdentification,
                    additionalIdentification: filters.equipamentAdditionalIdentification
                }];
            const equipamentSearches = clientIds.flatMap(clientId =>
                identificationQueries.map(identification => findEquipaments({
                    ...sharedFilters,
                    ...(clientId ? { clientId } : {}),
                    ...identification
                }))
            );
            const equipaments = (await Promise.all(equipamentSearches)).flat();
            const clientNames = new Map(clients.map(client => [client.id, client.name]));
            return uniqueOptions(equipaments.map(equipament => ({
                entityType,
                entityId: equipament.id,
                title: equipamentTitle(equipament.brand, equipament.model) || equipament.type,
                subtitle: [equipament.type, equipament.mainIdentification, equipament.additionalIdentification, clientNames.get(equipament.clientId)].filter(Boolean).join(" · ")
            })));
        }
        case "service": {
            const result = await findServicesByAdvancedFilters({
                search: filters.serviceSearch,
                serviceId: filters.serviceId,
                clientId: filters.serviceClientId,
                clientName: filters.serviceClientName,
                clientDocument: filters.serviceClientDocument,
                equipamentId: filters.serviceEquipamentId,
                equipamentSearch: filters.serviceEquipament,
                serviceStatus: filters.serviceStatus as never,
                entryDateFrom: filters.serviceEntryDateFrom,
                entryDateTo: filters.serviceEntryDateTo,
                exitDateFrom: filters.serviceExitDateFrom,
                exitDateTo: filters.serviceExitDateTo,
                exitDateIsNull: filters.serviceExitDateIsNull ? filters.serviceExitDateIsNull === "true" : undefined,
                hoursWorkedMin: filters.serviceHoursWorkedMin ? Number(filters.serviceHoursWorkedMin) : undefined,
                hoursWorkedMax: filters.serviceHoursWorkedMax ? Number(filters.serviceHoursWorkedMax) : undefined,
                titheStatus: filters.serviceTitheStatus as never,
                titheTransactionId: filters.serviceTitheTransactionId,
                activityId: filters.serviceActivityId,
                activityTitle: filters.serviceActivityTitle,
                activityDescription: filters.serviceActivityDescription,
                activityStatus: filters.serviceActivityStatus as never,
                activityStartFrom: filters.serviceActivityStartFrom,
                activityStartTo: filters.serviceActivityStartTo,
                activityEndFrom: filters.serviceActivityEndFrom,
                activityEndTo: filters.serviceActivityEndTo,
                transactionType: filters.serviceTransactionType as never,
                transactionCategoryId: filters.serviceTransactionCategoryId,
                transactionCategoryName: filters.serviceTransactionCategoryName,
                transactionDescription: filters.serviceTransactionDescription,
                transactionValueMin: filters.serviceTransactionValueMin ? Number(filters.serviceTransactionValueMin) : undefined,
                transactionValueMax: filters.serviceTransactionValueMax ? Number(filters.serviceTransactionValueMax) : undefined,
                transactionReferenceDateFrom: filters.serviceTransactionReferenceDateFrom,
                transactionReferenceDateTo: filters.serviceTransactionReferenceDateTo,
                historyId: filters.serviceHistoryId,
                historyEventType: filters.serviceHistoryEventType,
                historyDescription: filters.serviceHistoryDescription,
                historyDateFrom: filters.serviceHistoryDateFrom,
                historyDateTo: filters.serviceHistoryDateTo,
                page: 1,
                limit: maxResults
            });
            return result.services.map(service => ({
                entityType,
                entityId: service.id,
                title: `OS · ${service.id.slice(0, 8)} · ${service.client.name}`,
                subtitle: [equipamentTitle(service.equipament.brand, service.equipament.model), service.status, service.entryDate ? new Date(service.entryDate).toLocaleDateString("pt-BR") : ""].filter(Boolean).join(" · ")
            }));
        }
        case "budget": {
            const result = await findBudgetsByAdvancedFilters({
                search: filters.budgetSearch,
                budgetId: filters.budgetId,
                clientId: filters.budgetClientId,
                clientName: filters.budgetClientName,
                clientDocument: filters.budgetClientDocument,
                equipamentId: filters.budgetEquipamentId,
                equipamentSearch: filters.budgetEquipament,
                status: filters.budgetStatus as never,
                paymentCondition: filters.budgetPaymentCondition,
                validity: filters.budgetValidity,
                warranty: filters.budgetWarranty,
                deliveryTime: filters.budgetDeliveryTime,
                observations: filters.budgetObservations,
                createdAtFrom: filters.budgetCreatedAtFrom,
                createdAtTo: filters.budgetCreatedAtTo,
                updatedAtFrom: filters.budgetUpdatedAtFrom,
                updatedAtTo: filters.budgetUpdatedAtTo,
                totalAmountMin: filters.budgetTotalAmountMin ? Number(filters.budgetTotalAmountMin) : undefined,
                totalAmountMax: filters.budgetTotalAmountMax ? Number(filters.budgetTotalAmountMax) : undefined,
                finalAmountMin: filters.budgetFinalAmountMin ? Number(filters.budgetFinalAmountMin) : undefined,
                finalAmountMax: filters.budgetFinalAmountMax ? Number(filters.budgetFinalAmountMax) : undefined,
                globalDiscountMin: filters.budgetGlobalDiscountMin ? Number(filters.budgetGlobalDiscountMin) : undefined,
                globalDiscountMax: filters.budgetGlobalDiscountMax ? Number(filters.budgetGlobalDiscountMax) : undefined,
                itemId: filters.budgetItemId,
                itemTitle: filters.budgetItemTitle,
                itemDescription: filters.budgetItemDescription,
                itemCategoryId: filters.budgetItemCategoryId,
                itemCategoryName: filters.budgetItemCategoryName,
                itemQuantityMin: filters.budgetItemQuantityMin ? Number(filters.budgetItemQuantityMin) : undefined,
                itemQuantityMax: filters.budgetItemQuantityMax ? Number(filters.budgetItemQuantityMax) : undefined,
                itemUnitValueMin: filters.budgetItemUnitValueMin ? Number(filters.budgetItemUnitValueMin) : undefined,
                itemUnitValueMax: filters.budgetItemUnitValueMax ? Number(filters.budgetItemUnitValueMax) : undefined,
                itemTotalAmountMin: filters.budgetItemTotalAmountMin ? Number(filters.budgetItemTotalAmountMin) : undefined,
                itemTotalAmountMax: filters.budgetItemTotalAmountMax ? Number(filters.budgetItemTotalAmountMax) : undefined,
                itemDiscountMin: filters.budgetItemDiscountMin ? Number(filters.budgetItemDiscountMin) : undefined,
                itemDiscountMax: filters.budgetItemDiscountMax ? Number(filters.budgetItemDiscountMax) : undefined,
                historyId: filters.budgetHistoryId,
                historyEventType: filters.budgetHistoryEventType,
                historyDescription: filters.budgetHistoryDescription,
                historyCreatedAtFrom: filters.budgetHistoryCreatedAtFrom,
                historyCreatedAtTo: filters.budgetHistoryCreatedAtTo,
                page: 1,
                limit: maxResults
            });
            return result.budgets.map(budget => ({
                entityType,
                entityId: budget.id,
                title: `Orçamento · ${budget.id.slice(0, 8)} · ${budget.client.name}`,
                subtitle: [equipamentTitle(budget.equipament.brand, budget.equipament.model), budget.status].filter(Boolean).join(" · ")
            }));
        }
        case "vehicle": {
            const result = await findVehiclesByFilters({
                search: filters.vehicleSearch,
                vehicleId: filters.vehicleId,
                title: filters.vehicleTitle,
                plate: filters.vehiclePlate,
                renavam: filters.vehicleRenavam,
                crlv: filters.vehicleCrlv,
                crv: filters.vehicleCrv,
                observations: filters.vehicleObservations,
                currentKilometerMin: filters.vehicleCurrentKilometerMin ? Number(filters.vehicleCurrentKilometerMin) : undefined,
                currentKilometerMax: filters.vehicleCurrentKilometerMax ? Number(filters.vehicleCurrentKilometerMax) : undefined,
                vehicleCreatedAtFrom: filters.vehicleCreatedAtFrom,
                vehicleCreatedAtTo: filters.vehicleCreatedAtTo,
                vehicleUpdatedAtFrom: filters.vehicleUpdatedAtFrom,
                vehicleUpdatedAtTo: filters.vehicleUpdatedAtTo,
                historyId: filters.vehicleHistoryId,
                historyEventType: filters.vehicleHistoryEventType,
                historyDescription: filters.vehicleHistoryDescription,
                historyKilometerMin: filters.vehicleHistoryKilometerMin ? Number(filters.vehicleHistoryKilometerMin) : undefined,
                historyKilometerMax: filters.vehicleHistoryKilometerMax ? Number(filters.vehicleHistoryKilometerMax) : undefined,
                historyDateFrom: filters.vehicleHistoryDateFrom,
                historyDateTo: filters.vehicleHistoryDateTo,
                page: 1,
                limit: maxResults
            });
            return result.vehicles.map(vehicle => ({
                entityType,
                entityId: vehicle.id,
                title: vehicle.title,
                subtitle: [vehicle.plate, vehicle.renavam].filter(Boolean).join(" · ") || "Veículo"
            }));
        }
        case "financial_transaction": {
            const transactions = await findTransactionsByFilters({
                description: filters.transactionDescription,
                categoryId: filters.transactionCategoryId,
                value: filters.transactionValue ? Number(filters.transactionValue) : undefined,
                type: filters.transactionType as never,
                referenceDate: filters.transactionDate
            });
            return transactions.slice(0, maxResults).map(transaction => ({
                entityType,
                entityId: transaction.id,
                title: transaction.description,
                subtitle: [transaction.categoryName, new Date(transaction.referenceDate).toLocaleDateString("pt-BR"), Number(transaction.value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })].join(" · ")
            }));
        }
    }

    return [];
}
