import { Cat } from "lucide-react";

export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span className={`${className} flex shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground`} aria-hidden="true">
      <Cat className="h-[62%] w-[62%]" strokeWidth={1.8} />
    </span>
  );
}
