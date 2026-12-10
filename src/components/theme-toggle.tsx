import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Moon, Sun } from "lucide-react";

const KEY = "vietai-theme";

export function applyStoredTheme() {
  try {
    const t = localStorage.getItem(KEY);
    document.documentElement.classList.toggle("light", t === "light");
  } catch { /* ignore */ }
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [light, setLight] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let stored: string | null = null;
    try { stored = localStorage.getItem(KEY); } catch { /* ignore */ }
    const isLight = stored === "light";
    setLight(isLight);
    document.documentElement.classList.toggle("light", isLight);
  }, []);

  const toggle = () => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    try { localStorage.setItem(KEY, next ? "light" : "dark"); } catch { /* ignore */ }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-9 w-9 ${className}`}
      aria-label={light ? "Switch to dark mode" : "Switch to light mode"}
      onClick={toggle}
    >
      {mounted && light ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
    </Button>
  );
}
