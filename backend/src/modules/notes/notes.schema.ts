import { z } from 'zod'

const noteReferenceSchema = z.object({
    entityType: z.enum([
        'service',
        'financial_transaction',
        'budget',
        'vehicle',
        'client',
        'equipament',
        'user'
    ]),
    entityId: z.string().trim().min(1)
})

const queryBoolean = z.preprocess(value => {
    if (value === 'true') return true
    if (value === 'false') return false
    return value
}, z.boolean())

const parseDateInput = (value: unknown, endOfDay = false) => {
    if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return value

    const year = Number(value.slice(0, 4))
    const month = Number(value.slice(5, 7))
    const day = Number(value.slice(8, 10))
    const calendarDate = new Date(0)
    calendarDate.setUTCFullYear(year, month - 1, day)
    calendarDate.setUTCHours(0, 0, 0, 0)

    if (year < 1
        || calendarDate.getUTCFullYear() !== year
        || calendarDate.getUTCMonth() !== month - 1
        || calendarDate.getUTCDate() !== day) {
        return new Date(Number.NaN)
    }

    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}-03:00`)
}

const brazilDate = z.preprocess(value => parseDateInput(value), z.coerce.date())
const brazilDateEnd = z.preprocess(value => parseDateInput(value, true), z.coerce.date())

const uniqueReferences = (references: Array<{ entityType: string; entityId: string }>) =>
    new Set(references.map(reference => `${reference.entityType}:${reference.entityId}`)).size === references.length

export const createNoteSchema = z.object({
    title: z.string().trim().min(1).max(150),
    content: z.string().trim().min(1),
    happenedAt: brazilDate.optional(),
    folderId: z.string().min(1).nullable().optional(),
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    notifyUsers: z.boolean().optional(),
    references: z.array(noteReferenceSchema).refine(uniqueReferences, {
        message: 'Note references must be unique'
    }).optional()
})

export const updateNoteSchema = z.object({
    title: z.string().trim().min(1).max(150).optional(),
    content: z.string().trim().min(1).optional(),
    happenedAt: brazilDate.optional(),
    folderId: z.string().min(1).nullable().optional(),
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    notifyUsers: z.boolean().optional(),
    references: z.array(noteReferenceSchema).refine(uniqueReferences, {
        message: 'Note references must be unique'
    }).optional()
}).refine(data => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update note'
})

export const findNotesSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).optional(),
    folderId: z.string().min(1).optional(),
    withoutFolder: queryBoolean.optional(),
    isPinned: queryBoolean.optional(),
    isArchived: queryBoolean.default(false),
    happenedFrom: brazilDate.optional(),
    happenedTo: brazilDateEnd.optional(),
    referenceType: noteReferenceSchema.shape.entityType.optional(),
    referenceId: z.string().min(1).optional()
})

export type CreateNoteDTO = z.infer<typeof createNoteSchema>
export type UpdateNoteDTO = z.infer<typeof updateNoteSchema>
export type FindNotesDTO = z.infer<typeof findNotesSchema>
export type NoteReferenceDTO = z.infer<typeof noteReferenceSchema>
