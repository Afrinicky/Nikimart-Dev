import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export function SearchBar({ className }: { className?: string }) {
  return (
    <form
      action="/products"
      method="GET"
      className={cn(
        "flex w-full items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-sm ring-1 ring-niki-edge focus-within:ring-2 focus-within:ring-niki-orange",
        className,
      )}
    >
      <Search className="h-4 w-4 shrink-0 text-niki-ink/40" />
      <input
        type="text"
        name="q"
        placeholder="Search products, shops, services..."
        // The input fills the bar's height rather than sitting in a 20px band
        // through the middle of it, so a tap anywhere on the pill lands on the
        // field. `-my-2.5` cancels the padding it borrows back.
        className="-my-2.5 w-full self-stretch bg-transparent py-2.5 text-sm text-niki-ink outline-none placeholder:text-niki-ink/40"
      />
      <button
        type="submit"
        className="niki-press shrink-0 rounded-full bg-niki-orange px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-niki-orange-light"
      >
        Search
      </button>
    </form>
  );
}
