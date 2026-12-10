import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCurrency } from "@/lib/currency";

const FEATURED = ["USD", "EUR", "GBP", "INR", "NGN", "CAD", "AUD", "ZAR", "AED", "JPY", "CHF", "CNY", "BRL", "MXN", "GHS", "KES", "BSD"];

export function CurrencyPicker() {
  const { currency, rates, enabled, setCurrency } = useCurrency();
  if (!enabled || !Object.keys(rates).length) return null;
  const all = Object.keys(rates).sort();
  const list = [...FEATURED.filter((c) => rates[c]), ...all.filter((c) => !FEATURED.includes(c))];
  return (
    <Select value={rates[currency] ? currency : "USD"} onValueChange={setCurrency}>
      <SelectTrigger aria-label="Display currency" className="h-9 w-[84px] text-xs"><SelectValue /></SelectTrigger>
      <SelectContent className="max-h-80">
        {list.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
