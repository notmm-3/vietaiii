import { createFileRoute } from "@tanstack/react-router";
import { EditorialDeskPage } from "@/components/editorial-desk-view";

export const Route = createFileRoute("/crypto-news")({
  head: () => ({
    meta: [
      { title: "Crypto News — VIET AI Financial Media" },
      {
        name: "description",
        content:
          "Live Bitcoin, Ethereum, institutional spot ETF inflows, digital asset regulation, and blockchain coverage.",
      },
    ],
  }),
  component: CryptoNewsPage,
});

function CryptoNewsPage() {
  return (
    <EditorialDeskPage
      eyebrow="Digital Assets & Blockchain Desk"
      title="Crypto News"
      description="Real-time Bitcoin, Ethereum, institutional spot flows, regulatory milestones, and on-chain infrastructure coverage."
      deskKey="crypto"
      marketAssetFilter="crypto"
    />
  );
}
