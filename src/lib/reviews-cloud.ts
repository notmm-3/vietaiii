/** Syncs reviews with Lovable Cloud so every visitor sees the same published reviews. */
import { supabase } from "@/integrations/supabase/client";
import { cloudMirror, isCloudId } from "@/lib/cloud-bridge";
import { useStore, type Review } from "@/lib/store";

const SEP = "\n\n";

function toRow(r: Review, userId: string | null) {
  return {
    id: r.id,
    user_id: userId,
    user_name: r.name,
    rating: r.rating,
    comment: r.title ? `${r.title}${SEP}${r.body}` : r.body,
    generated: r.generated,
    published: r.published,
    created_at: r.createdAt,
  };
}

cloudMirror.saveReviews = async (reviews) => {
  const { data } = await supabase.auth.getUser();
  const uid = data.user?.id ?? null;
  const rows = reviews.filter((r) => isCloudId(r.id)).map((r) => toRow(r, r.generated ? null : uid));
  if (!rows.length) return;
  const { error } = await supabase.from("reviews").upsert(rows);
  if (error) console.warn("review sync failed", error.message);
};
cloudMirror.deleteReview = (id) => { if (isCloudId(id)) void supabase.from("reviews").delete().eq("id", id); };
cloudMirror.deleteAllReviews = () => { void supabase.from("reviews").delete().not("id", "is", null); };
cloudMirror.setReviewPublished = (id, published) => {
  if (isCloudId(id)) void supabase.from("reviews").update({ published }).eq("id", id);
};

/** Pull reviews from the cloud and merge them into the local store. */
export async function loadCloudReviews() {
  const { data, error } = await supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(500);
  if (error || !data) return;
  const cloud: Review[] = data.map((row) => {
    const i = row.comment.indexOf(SEP);
    const title = i > 0 && i < 90 ? row.comment.slice(0, i) : "";
    const body = title ? row.comment.slice(i + SEP.length) : row.comment;
    return {
      id: row.id, userId: row.user_id, name: row.user_name, rating: row.rating, title, body,
      sentiment: row.rating >= 3 ? "positive" : "negative",
      generated: !!row.generated, published: row.published !== false,
      createdAt: row.created_at ?? new Date().toISOString(),
    };
  });
  const ids = new Set(cloud.map((r) => r.id));
  const local = useStore.getState().reviews.filter((r) => !ids.has(r.id));
  useStore.setState({ reviews: [...cloud, ...local] });
}
