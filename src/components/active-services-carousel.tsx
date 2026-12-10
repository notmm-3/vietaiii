import { useRef, useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fmtUsd } from "@/lib/prices";
import { AlertTriangle, ChevronLeft, ChevronRight, Lock, Power, Unlock } from "lucide-react";

export type CarouselServiceItem = {
  id: string;
  title: string;
  subtitle: string;
  invested: number;
  profitLabel: string;
  profit: number;
  secondaryLabel?: string;
  secondaryValue?: number;
  paused?: boolean;
  progressPct?: number;
  progressCaption?: string;
  lockStatus: {
    minDays: number;
    elapsedDays: number;
    remainingDays: number;
    locked: boolean;
  };
  stopLabel?: string;
};

export function ActiveServicesCarousel({
  heading,
  subheading,
  items,
  onStop,
}: {
  heading: string;
  subheading?: string;
  items: CarouselServiceItem[];
  onStop: (id: string) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [confirmItem, setConfirmItem] = useState<CarouselServiceItem | null>(null);

  useEffect(() => {
    if (activeIndex >= items.length && items.length > 0) {
      setActiveIndex(items.length - 1);
    }
  }, [items.length, activeIndex]);

  if (items.length === 0) return null;

  const slideTo = (index: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
      setActiveIndex(clamped);
    }
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement;
      const dist = Math.abs(child.offsetLeft - el.scrollLeft);
      if (dist < bestDist) {
        bestDist = dist;
        closest = i;
      }
    }
    setActiveIndex(closest);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const el = scrollerRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    const walk = x - dragState.current.startX;
    if (Math.abs(walk) > 4) dragState.current.moved = true;
    if (dragState.current.moved) {
      e.preventDefault();
      el.scrollLeft = dragState.current.scrollLeft - walk;
    }
  };

  const stopDrag = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setIsDragging(false);
  };

  const requestStop = (item: CarouselServiceItem) => {
    if (item.lockStatus.locked && item.lockStatus.minDays > 0) {
      setConfirmItem(item);
      return;
    }
    onStop(item.id);
  };

  return (
    <section className="space-y-3" aria-label={heading}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-[Space_Grotesk] text-base font-semibold tracking-tight md:text-lg">
              {heading}
            </h2>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {items.length} active · Swipe to review
            </span>
          </div>
          {subheading && (
            <p className="text-xs text-muted-foreground">{subheading}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium tabular-nums text-muted-foreground">
            {Math.min(activeIndex + 1, items.length)} / {items.length}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-border/70"
            disabled={activeIndex === 0}
            onClick={() => slideTo(activeIndex - 1)}
            aria-label="Previous active system"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-border/70"
            disabled={activeIndex >= items.length - 1}
            onClick={() => slideTo(activeIndex + 1)}
            aria-label="Next active system"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        className={`flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
          isDragging
            ? "cursor-grabbing select-none"
            : "cursor-grab snap-x snap-mandatory scroll-smooth"
        }`}
      >
        {items.map((item) => {
          const { locked, minDays, elapsedDays, remainingDays } = item.lockStatus;
          const profitPositive = item.profit >= 0;
          return (
            <Card
              key={item.id}
              className="flex w-[88%] shrink-0 snap-start flex-col justify-between border border-border/70 bg-card/90 p-5 sm:w-[370px] lg:w-[390px]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-[Space_Grotesk] text-base font-semibold tracking-tight">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-muted-foreground">
                      {item.subtitle}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-medium ${
                      item.paused ? "text-warning" : "text-success"
                    }`}
                  >
                    {item.paused ? "Paused" : "Active"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-b border-border/50 py-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Invested
                    </div>
                    <div className="mt-0.5 font-[Space_Grotesk] text-base font-semibold tabular-nums">
                      {fmtUsd(item.invested)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {item.profitLabel}
                    </div>
                    <div
                      className={`mt-0.5 font-[Space_Grotesk] text-base font-semibold tabular-nums ${
                        profitPositive ? "text-success" : "text-destructive"
                      }`}
                    >
                      {profitPositive ? "+" : ""}
                      {fmtUsd(item.profit)}
                    </div>
                  </div>
                </div>

                {item.secondaryLabel && item.secondaryValue !== undefined && (
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{item.secondaryLabel}</span>
                    <span className="font-medium tabular-nums">
                      {fmtUsd(item.secondaryValue)}
                    </span>
                  </div>
                )}

                {item.progressPct !== undefined && (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{item.progressCaption ?? "Cycle progress"}</span>
                      <span className="tabular-nums font-medium text-foreground">
                        {Math.round(item.progressPct)}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.max(4, Math.min(100, item.progressPct))}%` }}
                      />
                    </div>
                  </div>
                )}

                {minDays > 0 && (
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      {locked ? (
                        <Lock className="h-3.5 w-3.5 text-warning" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5 text-success" />
                      )}
                      {locked
                        ? `Profit lock · ${remainingDays}d left (${Math.floor(elapsedDays)}/${minDays}d)`
                        : `Lock fulfilled · ${minDays}d completed`}
                    </span>
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4 w-full border-border/70 hover:border-destructive/50 hover:text-destructive"
                onClick={() => requestStop(item)}
              >
                <Power className="mr-1.5 h-3.5 w-3.5" />
                {item.stopLabel ?? "Stop System"}
              </Button>
            </Card>
          );
        })}
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => slideTo(idx)}
              aria-label={`View slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIndex
                  ? "w-6 bg-primary"
                  : "w-1.5 bg-border hover:bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(confirmItem)}
        onOpenChange={(open) => {
          if (!open) setConfirmItem(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-[Space_Grotesk]">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Early Withdrawal Forfeits Profit
            </DialogTitle>
            <DialogDescription>
              {confirmItem?.title} requires at least{" "}
              <span className="font-semibold text-foreground">
                {confirmItem?.lockStatus.minDays} active day(s)
              </span>{" "}
              before accumulated profit can be withdrawn. Currently{" "}
              <span className="font-semibold text-foreground">
                {confirmItem?.lockStatus.remainingDays} day(s)
              </span>{" "}
              remain.
            </DialogDescription>
          </DialogHeader>

          {confirmItem && (
            <div className="space-y-2 rounded-lg border border-warning/40 bg-warning/5 p-3.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Principal returned</span>
                <span className="font-semibold tabular-nums">
                  {fmtUsd(
                    confirmItem.profit < 0
                      ? Math.max(0, confirmItem.invested + confirmItem.profit)
                      : confirmItem.invested,
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Profit forfeited</span>
                <span className="font-semibold tabular-nums text-destructive">
                  -{fmtUsd(Math.max(0, confirmItem.profit))}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmItem(null)}
            >
              Keep Active
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (!confirmItem) return;
                const id = confirmItem.id;
                setConfirmItem(null);
                onStop(id);
              }}
            >
              Confirm Stop &amp; Forfeit Profit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
