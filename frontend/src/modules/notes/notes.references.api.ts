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
                type: filters.equipamentType,
                brand: filters.equipamentBrand,
                model: filters.equipamentModel
            };
            const equipaments = filters.equipamentIdentification
                ? await Promise.all([
                    findEquipaments({ ...sharedFilters, mainIdentification: filters.equipamentIdentification }),
                    findEquipaments({ ...sharedFilters, additionalIdentification: filters.equipamentIdentification })
                ]).then(results => results.flat())
                : await findEquipaments(sharedFilters);
            return uniqueOptions(equipaments.map(equipament => ({
                entityType,
                entityId: equipament.id,
                title: equipamentTitle(equipament.brand, equipament.model) || equipament.type,
                subtitle: [equipament.type, equipament.mainIdentification, equipament.clientId].filter(Boolean).join(" · ")
            })));
        }
        case "service": {
            const result = await findServicesByAdvancedFilters({
                serviceId: filters.serviceId,
                clientName: filters.serviceClientName,
                clientDocument: filters.serviceClientDocument,
                equipamentSearch: filters.serviceEquipament,
                serviceStatus: filters.serviceStatus as never,
                entryDateFrom: filters.serviceEntryDateFrom,
                entryDateTo: filters.serviceEntryDateTo,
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
                budgetId: filters.budgetId,
                clientName: filters.budgetClientName,
                clientDocument: filters.budgetClientDocument,
                equipamentSearch: filters.budgetEquipament,
                status: filters.budgetStatus as never,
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
                title: filters.vehicleTitle,
                plate: filters.vehiclePlate,
                renavam: filters.vehicleRenavam,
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
