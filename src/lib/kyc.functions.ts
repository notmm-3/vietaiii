import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: any; userId: string };

async function requireAdmin(context: Ctx) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Admin access required");
}

const documentPath = z.string().min(1).max(500).refine((value) => !value.includes("..") && !value.startsWith("/"), "Invalid document path");

/** Authenticated private upload; validates the actual file before writing to the member's folder. */
export const uploadKycFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    type: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
    size: z.number().int().positive().max(10 * 1024 * 1024),
    content: z.string().min(4).max(14_000_000),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const binary = atob(data.content);
    if (binary.length !== data.size) throw new Error("The uploaded file size does not match");
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const extension = data.type === "application/pdf" ? "pdf" : data.type === "image/png" ? "png" : data.type === "image/webp" ? "webp" : "jpg";
    const path = `${context.userId}/${crypto.randomUUID()}.${extension}`;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.storage.from("kyc-documents").upload(path, bytes, { contentType: data.type, upsert: false });
    if (error) throw new Error(error.message);
    return { path };
  });

export const removeKycFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ paths: z.array(documentPath).max(3) }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.paths.some((path) => !path.startsWith(`${context.userId}/`))) throw new Error("Document ownership check failed");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.storage.from("kyc-documents").remove(data.paths);
    return { ok: true };
  });

const submitSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  middleName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().email().max(255),
  phone: z.string().trim().min(3).max(50),
  address: z.string().trim().min(3).max(500),
  docType: z.string().trim().min(1).max(100),
  idImage: documentPath,
  idBack: documentPath.optional(),
  selfie: documentPath,
});

/** Saves a submission after its private files have been uploaded to the member's own folder. */
export const submitKycVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ownedPaths = [data.idImage, data.idBack, data.selfie].filter((path): path is string => !!path);
    if (ownedPaths.some((path) => !path.startsWith(`${context.userId}/`))) throw new Error("Document ownership check failed");

    const { data: row, error } = await supabaseAdmin.from("kyc_submissions").insert({
      user_id: context.userId,
      first_name: data.firstName,
      middle_name: data.middleName || null,
      last_name: data.lastName,
      email: data.email,
      phone: data.phone,
      address: data.address,
      doc_type: data.docType,
      id_front_url: data.idImage,
      id_back_url: data.idBack || null,
      selfie_url: data.selfie,
      status: "pending",
      review_note: null,
      submitted_at: new Date().toISOString(),
    }).select("id").single();
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("profiles").update({ is_verified: false }).eq("id", context.userId);
    await supabaseAdmin.from("notifications").insert({
      user_id: context.userId,
      title: "Identity verification submitted",
      body: "Your details and documents are ready for review.",
      read: false,
    });
    return { ok: true, id: row.id };
  });

export type AdminKycEntry = {
  id: string;
  userId: string;
  fullName: string;
  accountName: string;
  email: string;
  accountEmail: string;
  phone: string;
  accountPhone: string;
  address: string;
  docType: string;
  status: "none" | "pending" | "verified" | "declined";
  reviewNote: string;
  submittedAt: string;
  idImage: string | null;
  idBack: string | null;
  selfie: string | null;
};

/** Admin-only queue. Document links are short-lived and never make the files public. */
export const adminListKyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: submissions, error }, { data: profiles }] = await Promise.all([
      supabaseAdmin.from("kyc_submissions").select("*").order("submitted_at", { ascending: false }).limit(500),
      supabaseAdmin.from("profiles").select("id, full_name, email, phone"),
    ]);
    if (error) throw new Error(error.message);

    const latest = new Map<string, any>();
    for (const row of submissions ?? []) if (!latest.has(row.user_id)) latest.set(row.user_id, row);
    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

    const entries = await Promise.all(Array.from(latest.values()).map(async (row): Promise<AdminKycEntry> => {
      const profile = profileMap.get(row.user_id);
      const sign = async (path: string | null) => {
        if (!path) return null;
        const { data, error: signError } = await supabaseAdmin.storage.from("kyc-documents").createSignedUrl(path, 600);
        if (signError) return null;
        return data.signedUrl;
      };
      const [idImage, idBack, selfie] = await Promise.all([sign(row.id_front_url), sign(row.id_back_url), sign(row.selfie_url)]);
      return {
        id: row.id,
        userId: row.user_id,
        fullName: [row.first_name, row.middle_name, row.last_name].filter(Boolean).join(" ") || profile?.full_name || "Unnamed member",
        accountName: profile?.full_name || "Unnamed member",
        email: row.email || profile?.email || "",
        accountEmail: profile?.email || row.email || "",
        phone: row.phone || "—",
        accountPhone: profile?.phone || "—",
        address: row.address || "—",
        docType: row.doc_type || "—",
        status: row.status as AdminKycEntry["status"],
        reviewNote: row.review_note || "",
        submittedAt: row.submitted_at || new Date().toISOString(),
        idImage,
        idBack,
        selfie,
      };
    }));
    return { entries };
  });

/** Approves or declines the latest submission and updates the account in the same server action. */
export const adminReviewKyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    userId: z.string().uuid(),
    status: z.enum(["verified", "declined", "pending"]),
    reviewNote: z.string().max(1000).optional(),
    requestId: z.string().uuid(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: latest, error: findError } = await supabaseAdmin.from("kyc_submissions")
      .select("*").eq("user_id", data.userId).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
    if (findError) throw new Error(findError.message);
    if (!latest) throw new Error("No KYC submission found");

    const note = data.reviewNote?.trim() || (data.status === "verified" ? "Approved by an administrator." : data.status === "declined" ? "Declined by an administrator. Please submit clear documents again." : "Returned to review.");
    const { error } = await supabaseAdmin.from("kyc_submissions").update({ status: data.status, review_note: note }).eq("id", latest.id);
    if (error) throw new Error(error.message);
    const { error: profileError } = await supabaseAdmin.from("profiles").update({ is_verified: data.status === "verified" }).eq("id", data.userId);
    if (profileError) throw new Error(profileError.message);
    await supabaseAdmin.from("notifications").insert({
      user_id: data.userId,
      title: data.status === "verified" ? "Identity verified" : data.status === "declined" ? "Identity verification declined" : "Identity review updated",
      body: note,
      read: false,
    });

    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      await sendTemplateEmail("account-notification", latest.email || "", {
        templateData: {
          name: latest.first_name || undefined,
          title: data.status === "verified" ? "Your identity is verified" : "Identity verification update",
          message: note,
          ctaLabel: "Open verification",
          ctaUrl: "https://vietai.dev/kyc",
        },
        idempotencyKey: `kyc-review-${data.requestId}`,
      });
    } catch (emailError) {
      console.error("[kyc] status email failed", emailError);
    }
    return { ok: true, status: data.status };
  });

/** Deletes a submission and its private files after explicit admin confirmation. */
export const adminDeleteKyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: latest } = await supabaseAdmin.from("kyc_submissions").select("*").eq("user_id", data.userId).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
    if (latest) {
      const paths = [latest.id_front_url, latest.id_back_url, latest.selfie_url].filter((path): path is string => !!path);
      if (paths.length) await supabaseAdmin.storage.from("kyc-documents").remove(paths);
      await supabaseAdmin.from("kyc_submissions").delete().eq("id", latest.id);
    }
    await supabaseAdmin.from("profiles").update({ is_verified: false }).eq("id", data.userId);
    return { ok: true };
  });

/** Revokes verification while retaining the submission for the admin audit trail. */
export const adminRevokeKyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: latest } = await supabaseAdmin.from("kyc_submissions").select("id").eq("user_id", data.userId).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
    if (latest) await supabaseAdmin.from("kyc_submissions").update({ status: "none", review_note: "Verification revoked by an administrator." }).eq("id", latest.id);
    await supabaseAdmin.from("profiles").update({ is_verified: false }).eq("id", data.userId);
    return { ok: true };
  });
