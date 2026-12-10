import { Link } from "@tanstack/react-router";
import logoAsset from "@/assets/vietai-logo.png";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" aria-label="VietAi home" className="flex items-center gap-2 transition-opacity hover:opacity-80">
      <img
        src={logoAsset}
        alt="VietAi logo"
        className={compact ? "h-9 w-9 object-contain" : "h-9 w-auto object-contain"}
        width={compact ? 36 : 140}
        height={36}
      />
      {!compact && <span className="sr-only">VietAi — Professional Trading</span>}
    </Link>
  );
}
