import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStore } from "@/lib/store";
import { FundingRequestTable } from "@/components/funding-request-table";

/** The signed-in member's own requests, with declined submissions retained and reviewable. */
export function MyFundingRequests({ type }: { type: "deposit" | "withdrawal" }) {
  const user = useStore((s) => s.currentUser());
  const txs = useStore((s) => s.transactions);
  const [status, setStatus] = useState("all");
  const list = txs.filter((t) => t.userId === user?.id && t.type === type);
  const filtered = status === "all" ? list : list.filter((t) => t.status === status);
  const count = (value: string) => value === "all" ? list.length : list.filter((t) => t.status === value).length;
  const noun = type === "deposit" ? "deposits" : "withdrawals";

  return (
    <Card className="glass-card overflow-hidden p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-[Space_Grotesk] text-lg font-semibold">My {noun}</h2><p className="mt-1 text-xs text-muted-foreground">Open any request to review all submitted information.</p></div>
        <span className="text-xs text-muted-foreground">{list.length} request{list.length === 1 ? "" : "s"}</span>
      </div>
      <Tabs value={status} onValueChange={setStatus} className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
          <TabsTrigger value="all" className="gap-2 py-2">All <span className="text-[10px] opacity-70">{count("all")}</span></TabsTrigger>
          <TabsTrigger value="pending" className="gap-2 py-2">Pending <span className="text-[10px] opacity-70">{count("pending")}</span></TabsTrigger>
          <TabsTrigger value="approved" className="gap-2 py-2">Approved <span className="text-[10px] opacity-70">{count("approved")}</span></TabsTrigger>
          <TabsTrigger value="rejected" className="gap-2 py-2">Declined <span className="text-[10px] opacity-70">{count("rejected")}</span></TabsTrigger>
        </TabsList>
        <TabsContent value={status} className="mt-0">
          <FundingRequestTable requests={filtered} emptyMessage={`No ${status === "rejected" ? "declined " : status === "all" ? "" : `${status} `}${noun} in this view.`} />
        </TabsContent>
      </Tabs>
    </Card>
  );
}
