import { createFileRoute } from "@tanstack/react-router";
import { EditorialDeskPage } from "@/components/editorial-desk-view";

export const Route = createFileRoute("/business-economy")({
  head: () => ({
    meta: [
      { title: "Business & Economy — VIET AI Financial Media" },
      {
        name: "description",
        content:
          "Federal Reserve interest rate decisions, inflation trends, global trade, and macroeconomic policy coverage.",
      },
    ],
  }),
  component: BusinessEconomyPage,
});

function BusinessEconomyPage() {
  return (
    <EditorialDeskPage
      eyebrow="Central Banks, Policy & Global Macro"
      title="Business & Economy"
      description="Interest rates, inflation prints, central-bank policy decisions, fiscal developments, and global macroeconomic trends."
      deskKey="economy"
      marketAssetFilter="all"
    />
  );
}
