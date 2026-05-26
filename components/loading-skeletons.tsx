import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function JourneySkeleton() {
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Skeleton className="h-4 w-44" />
      <Skeleton className="h-20 w-full" />
    </Card>
  );
}

export function BoardSkeleton() {
  return (
    <Card className="space-y-3">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </Card>
  );
}
