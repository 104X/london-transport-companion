import { StopsPageClient } from "@/components/stops-page-client";

export default async function StopsPage({
  searchParams,
}: {
  searchParams: Promise<{ stopId?: string; name?: string }>;
}) {
  const params = await searchParams;
  const initialStop =
    params.stopId && params.name
      ? {
          id: params.stopId,
          name: params.name,
        }
      : undefined;

  return <StopsPageClient initialStop={initialStop} />;
}
