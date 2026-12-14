import { createFileRoute } from "@tanstack/react-router";
import { EditorialDeskPage } from "@/components/editorial-desk-view";

export const Route = createFileRoute("/stock-market")({
  head: () => ({
    meta: [
      { title: "Stock Market & Public Companies — VIET AI Financial Media" },
      {
        name: "description",
        content:
          "US and global equity indices, corporate earnings, IPOs, technology stocks, and institutional market flows.",
      },
    ],
  }),
  component: StockMarketPage,
});

function StockMarketPage() {
  return (
    <EditorialDeskPage
      eyebrow="Equities, Earnings & Public Companies"
      title="Stock Market"
      description="S&P 500, Nasdaq, Dow Jones, corporate announcements, technology leaders, and institutional market positioning."
      deskKey="stocks"
      marketAssetFilter="equities"
    />
  );
}
