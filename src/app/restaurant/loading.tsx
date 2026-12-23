import { ListSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return <ListSkeleton label="Loading your dashboard" rows={4} />;
}
