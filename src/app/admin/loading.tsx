import { ListSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return <ListSkeleton label="Loading operations" rows={5} />;
}
