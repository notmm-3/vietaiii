import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function resolveAccountNotice(kind: string, fallback: { title: string; message: string }) {
  const { data, error } = await supabaseAdmin.from("account_notice_templates").select("title,message,enabled").eq("kind", kind).maybeSingle();
  if (error) throw new Error("Account message settings could not be loaded");
  return data ? { title: data.title, message: data.message, enabled: data.enabled } : { ...fallback, enabled: true };
}