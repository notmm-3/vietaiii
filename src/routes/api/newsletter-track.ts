import { createFileRoute } from "@tanstack/react-router";

// 1x1 transparent GIF bytes
const PIXEL_GIF = Uint8Array.from([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00,
  0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00,
  0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02,
  0x44, 0x01, 0x00, 0x3b,
]);

function isSafeRedirectUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "/newsletter";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return "/newsletter";
}

export const Route = createFileRoute("/api/newsletter-track")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const type = url.searchParams.get("type") === "click" ? "click" : "open";
        const nid = (url.searchParams.get("nid") || "").trim().slice(0, 80);
        const sid = (url.searchParams.get("sid") || "").trim().slice(0, 80);
        const target = isSafeRedirectUrl(url.searchParams.get("url") || "/newsletter");

        if (nid) {
          try {
            const { recordNewsletterTracking } = await import("@/lib/newsletter.functions");
            await recordNewsletterTracking(type, nid, sid);
          } catch (err) {
            console.warn("[newsletter-track] failed to log event:", err);
          }
        }

        if (type === "click") {
          return new Response(null, {
            status: 302,
            headers: {
              Location: target,
              "Cache-Control": "no-store, max-age=0",
            },
          });
        }

        return new Response(PIXEL_GIF, {
          status: 200,
          headers: {
            "Content-Type": "image/gif",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          },
        });
      },
    },
  },
});
