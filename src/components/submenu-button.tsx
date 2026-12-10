import { ChevronRight } from "lucide-react";
import { useSubmenu } from "@/lib/submenu";
import { useContext } from "react";
import { SidebarContext } from "@/components/ui/sidebar-context";

/** Arrow that opens this page's second menu (desktop/tablet flyout, or the mobile menu). */
export function SubmenuButton({ url }: { url: string }) {
  const { panel, setPanel } = useSubmenu();
  const sidebar = useContext(SidebarContext);
  const open = panel === url;
  if (!sidebar) return null;
  const { isMobile, setOpenMobile, state, setOpen } = sidebar;
  return (
    <button type="button" aria-label="Open second menu"
      onClick={() => { if (isMobile) { setPanel(url); setOpenMobile(true); return; } if (state === "collapsed") setOpen(true); setPanel(open ? null : url); }}
      className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card hover:bg-accent">
      <ChevronRight className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
}
