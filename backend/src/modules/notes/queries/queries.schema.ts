import { z } from 'zod'

const dateSchema = z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
    .refine(value => {
        const year = Number(value.slice(0, 4))
        const month = Number(value.slice(5, 7))
        const day = Number(value.slice(8, 10))
        if (year < 1) return false

        const date = new Date(0)
        date.setUTCFullYear(year, month - 1, day)
        date.setUTCHours(0, 0, 0, 0)

        return date.getUTCFullYear() === year
            && date.getUTCMonth() === month - 1
            && date.getUTCDate() === day
    }, 'Date is invalid')

export const findNotesByDaySchema = z.object({
    date: dateSchema.optional(),
    search: z.string().trim().min(1).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
})

export type FindNotesByDayDTO = z.infer<typeof findNotesByDaySchema>
