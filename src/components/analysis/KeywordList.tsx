import { Badge } from "@/components/ui/badge";

export function KeywordList({
  items,
  variant = "default",
  empty = "Nothing here yet.",
}: {
  items: string[];
  variant?: "default" | "missing";
  empty?: string;
}) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Badge
          key={item}
          variant="outline"
          className={
            variant === "missing"
              ? "rounded-full border-destructive/30 bg-destructive/10 py-1 text-destructive"
              : "rounded-full border-success/30 bg-success/10 py-1 text-success-foreground dark:text-success"
          }
        >
          {item}
        </Badge>
      ))}
    </div>
  );
}
