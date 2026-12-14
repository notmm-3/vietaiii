import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  NewsletterDispatchEmail,
  template as newsletterTemplate,
} from "./email-templates/newsletter-dispatch";
import { buildNewsletterEmailProps, type NewsletterItem } from "./newsletter-assets";

/**
 * Renders the exact HTML email body using the shared React Email template
 * (`newsletter-dispatch.tsx`) so Admin sees the exact same email subscribers receive in their inbox.
 */
export function renderNewsletterInboxEmail(
  item: NewsletterItem,
  options?: { approvalMode?: boolean; baseUrl?: string },
): { subject: string; html: string } {
  const approvalMode = options?.approvalMode ?? false;
  const baseUrl =
    options?.baseUrl ??
    (typeof window !== "undefined" ? window.location.origin : "https://vietai.dev");
  const props = buildNewsletterEmailProps(item, {
    approvalMode,
    baseUrl,
  });

  const subject = newsletterTemplate.subject(props);
  let markup = "";
  try {
    markup = renderToStaticMarkup(
      React.createElement(NewsletterDispatchEmail, props),
    );
  } catch {
    markup = `<div style="font-family:Arial,sans-serif;padding:24px;color:#0f172a"><h1>${props.headline}</h1><p>${props.summary}</p></div>`;
  }

  const html = markup.startsWith("<html")
    ? `<!DOCTYPE html>${markup}`
    : `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body style="margin:0;padding:0;background:#f4f4f1;">${markup}</body></html>`;

  return { subject, html };
}
