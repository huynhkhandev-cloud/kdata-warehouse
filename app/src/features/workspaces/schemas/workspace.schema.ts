import { z } from 'zod'
import type { TFunction } from 'i18next'

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Suggests a URL slug from a workspace name; the API decides whether it is acceptable. */
export const slugFromName = (name: string): string =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)

export const workspaceSchema = (t: TFunction) =>
  z.object({
    name: z.string().trim().min(1, t('workspaces.errName')),
    slug: z.string().regex(SLUG_PATTERN, t('workspaces.errSlug')),
  })

export type WorkspaceValues = z.infer<ReturnType<typeof workspaceSchema>>
