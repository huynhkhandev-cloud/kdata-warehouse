import { z } from 'zod'
import type { TFunction } from 'i18next'

export const COLUMN_TYPES = ['text', 'integer', 'decimal', 'boolean', 'timestamp'] as const

export const datasetSchema = (t: TFunction) =>
  z.object({
    name: z.string().trim().min(1, t('datasets.errName')),
    description: z.string().trim(),
    columns: z
      .array(
        z.object({
          name: z.string().trim().min(1, t('datasets.errColumns')),
          type_name: z.enum(COLUMN_TYPES),
          sensitive: z.boolean(),
        }),
      )
      .min(1, t('datasets.errColumns')),
  })

export type DatasetValues = z.infer<ReturnType<typeof datasetSchema>>
