import type { ComponentType } from 'react'
import { template as accountNotification } from './account-notification'
import { template as newsletterDispatch } from './newsletter-dispatch'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/** Template registry — maps template names to their React Email components. */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'account-notification': accountNotification,
  'newsletter-dispatch': newsletterDispatch,
}
