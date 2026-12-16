import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/another-market")({
  beforeLoad: () => {
    throw redirect({ to: "/mirror-market", replace: true });
  },
  component: () => null,
});
