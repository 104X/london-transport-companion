import dynamic from "next/dynamic";

export const TransitMap = dynamic(() => import("@/components/maps/transit-map-inner"), {
  ssr: false,
  loading: () => <div className="h-[300px] rounded-[28px] border border-border/60 bg-accent-soft/25" aria-hidden="true" />,
});
