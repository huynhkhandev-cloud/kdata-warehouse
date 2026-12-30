import { z } from 'zod'
import type { TFunction } from 'i18next'

export const AGGREGATIONS = ['count', 'sum', 'avg', 'min', 'max'] as const

export const metricSchema = (t: TFunction) =>
  z.object({
    name: z.string().trim().min(1, t('metrics.errName')),
    dataset_id: z.string().min(1, t('metrics.errDataset')),
    aggregation: z.enum(AGGREGATIONS),
    column: z.string(),
    filter_column: z.string(),
    filter_value: z.string(),
  })

export type MetricValues = z.infer<ReturnType<typeof metricSchema>>
