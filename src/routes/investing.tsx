import { createFileRoute } from "@tanstack/react-router";
import { EditorialDeskPage } from "@/components/editorial-desk-view";

export const Route = createFileRoute("/investing")({
  head: () => ({
    meta: [
      { title: "Investing & Market Insights — VIET AI Financial Media" },
      {
        name: "description",
        content:
          "Long-term investment themes, emerging sectors, balanced bullish and bearish perspectives, and market risk analysis.",
      },
    ],
  }),
  component: InvestingPage,
});

function InvestingPage() {
  return (
    <EditorialDeskPage
      eyebrow="Portfolio Themes, Opportunities & Risk Watch"
      title="Investing & Market Insights"
      description="Objective examination of capital allocation themes, emerging sectors, bullish theses, and key risks investors watch."
      deskKey="investing"
      showInvestingPerspectives
      marketAssetFilter="all"
    />
  );
}
