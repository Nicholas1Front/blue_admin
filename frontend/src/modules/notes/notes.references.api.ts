import { findClients } from "../clients/clients.api";
import { findEquipaments } from "../equipaments/equipaments.api";
import { findServicesByAdvancedFilters } from "../services/services.api";
import { findBudgetsByAdvancedFilters } from "../budgets/queries/queries.api";
import { findVehiclesByFilters } from "../vehicles/vehicles.api";
import { findTransactionsByFilters } from "../financial/transactions/transactions.api";
import type { NoteReferenceOption, NoteReferenceSearchEntityType } from "./notes.types";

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

export async function searchNoteReferenceOptions(
    entityType: NoteReferenceSearchEntityType,
    search: string
): Promise<NoteReferenceOption[]> {
    const term = search.trim();
    if (term.length < 2) return [];

    switch (entityType) {
        case "client": {
            const [byName, byDocument] = await Promise.all([
                findClients({ name: term }),
                findClients({ document: term })
            ]);
            return uniqueOptions([...byName, ...byDocument].map(client => ({
                entityType,
                entityId: client.id,
                title: client.name,
                subtitle: client.document || "Cliente"
            })));
        }
        case "equipament": {
            const [byType, byBrand, byModel, byIdentification] = await Promise.all([
                findEquipaments({ type: term }),
                findEquipaments({ brand: term }),
                findEquipaments({ model: term }),
                findEquipaments({ mainIdentification: term })
            ]);
            return uniqueOptions([...byType, ...byBrand, ...byModel, ...byIdentification].map(equipament => ({
                entityType,
                entityId: equipament.id,
                title: equipamentTitle(equipament.brand, equipament.model) || equipament.type,
                subtitle: [equipament.type, equipament.mainIdentification].filter(Boolean).join(" · ")
            })));
        }
        case "service": {
            const result = await findServicesByAdvancedFilters({ search: term, page: 1, limit: maxResults });
            return result.services.map(service => ({
                entityType,
                entityId: service.id,
                title: `Ordem de serviço · ${service.id.slice(0, 8)}`,
                subtitle: [service.client.name, equipamentTitle(service.equipament.brand, service.equipament.model), service.status].filter(Boolean).join(" · ")
            }));
        }
        case "budget": {
            const result = await findBudgetsByAdvancedFilters({ search: term, page: 1, limit: maxResults });
            return result.budgets.map(budget => ({
                entityType,
                entityId: budget.id,
                title: `Orçamento · ${budget.id.slice(0, 8)}`,
                subtitle: [budget.client.name, equipamentTitle(budget.equipament.brand, budget.equipament.model), budget.status].filter(Boolean).join(" · ")
            }));
        }
        case "vehicle": {
            const result = await findVehiclesByFilters({ search: term, page: 1, limit: maxResults });
            return result.vehicles.map(vehicle => ({
                entityType,
                entityId: vehicle.id,
                title: vehicle.title,
                subtitle: vehicle.plate || vehicle.renavam || "Veículo"
            }));
        }
        case "financial_transaction": {
            const result = await findTransactionsByFilters({ description: term });
            return result.slice(0, maxResults).map(transaction => ({
                entityType,
                entityId: transaction.id,
                title: transaction.description,
                subtitle: [transaction.categoryName, new Date(transaction.referenceDate).toLocaleDateString("pt-BR"), Number(transaction.value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })].join(" · ")
            }));
        }
    }

    return [];
}
