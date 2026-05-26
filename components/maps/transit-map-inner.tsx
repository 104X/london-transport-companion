"use client";

import { Fragment, useEffect } from "react";
import { divIcon } from "leaflet";
import { MapContainer, Marker, Popup, Polyline, TileLayer } from "react-leaflet";
import { useMap } from "react-leaflet";
import { useTheme } from "next-themes";

import type { MapLegendItem } from "@/components/map-legend";
import { MapLegend } from "@/components/map-legend";
import { findSpecificLine, getLineStyle, getMarkerStyle } from "@/lib/tfl/colors";
import type { Coordinates } from "@/types/app";

interface MarkerItem {
  id: string;
  label: string;
  position: Coordinates;
  mode?: string;
  lineName?: string;
  lineNames?: string[];
  selected?: boolean;
  onClick?: () => void;
}

interface PolylineItem {
  id: string;
  points: Coordinates[];
  mode?: string;
  lineName?: string;
}

function MapViewportSync({ markers, polylines }: { markers: MarkerItem[]; polylines: PolylineItem[] }) {
  const map = useMap();

  useEffect(() => {
    const points = [
      ...markers.map((marker) => marker.position),
      ...polylines.flatMap((line) => line.points),
    ].filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lon));

    if (points.length === 0) {
      return;
    }

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lon], 13, { animate: false });
      return;
    }

    map.fitBounds(
      points.map((point) => [point.lat, point.lon] as [number, number]),
      {
        padding: [28, 28],
      },
    );
  }, [map, markers, polylines]);

  return null;
}

export default function TransitMapInner({
  markers,
  polylines = [],
  legendItems = [],
  height = 300,
}: {
  markers: MarkerItem[];
  polylines?: PolylineItem[];
  legendItems?: MapLegendItem[];
  height?: number;
}) {
  const { resolvedTheme } = useTheme();
  const center = markers[0]?.position ?? { lat: 51.5074, lon: -0.1278 };
  const tileUrl =
    resolvedTheme === "dark"
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-border/60 shadow-shell" style={{ height }}>
      <MapContainer center={[center.lat, center.lon]} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
          url={tileUrl}
        />
        <MapViewportSync markers={markers} polylines={polylines} />

        {polylines.map((line) => {
          const style = getLineStyle(line.mode, line.lineName);
          const positions = line.points.map((point) => [point.lat, point.lon] as [number, number]);

          return (
            <Fragment key={line.id}>
              <Polyline
                pathOptions={{
                  color: style.casingColor,
                  weight: style.casingWeight,
                  opacity: 0.55,
                  dashArray: style.dashArray,
                }}
                positions={positions}
              />
              <Polyline
                pathOptions={{
                  color: style.color,
                  weight: style.weight,
                  opacity: style.opacity,
                  dashArray: style.dashArray,
                }}
                positions={positions}
              />
            </Fragment>
          );
        })}

        {markers.map((marker) => {
          const primaryLine = marker.lineName ?? findSpecificLine(marker.lineNames) ?? marker.lineNames?.[0];
          const style = getMarkerStyle(marker.mode, primaryLine, {
            selected: marker.selected,
            lineNames: marker.lineNames,
          });
          const markerIcon = divIcon({
            className: "transport-marker-icon",
            iconSize: [style.size + 10, style.size + 10],
            iconAnchor: [(style.size + 10) / 2, (style.size + 10) / 2],
            popupAnchor: [0, -Math.max(14, style.size / 2)],
            html: `
              <div style="position:relative;width:${style.size + 10}px;height:${style.size + 10}px;display:flex;align-items:center;justify-content:center;">
                <span style="position:absolute;width:${style.size + 10}px;height:${style.size + 10}px;border-radius:999px;background:${style.outlineColor};"></span>
                <span style="position:relative;width:${style.size}px;height:${style.size}px;border-radius:999px;background:${style.fillColor};border:${style.borderWidth}px solid ${style.borderColor};box-shadow:0 6px 18px rgba(15,23,42,0.18);"></span>
                ${
                  style.badgeLabel
                    ? `<span style="position:absolute;right:-1px;bottom:-1px;display:flex;min-width:15px;height:15px;padding:0 4px;align-items:center;justify-content:center;border-radius:999px;background:${style.badgeColor};color:${style.badgeTextColor};font-size:9px;font-weight:700;border:1px solid rgba(255,255,255,0.85);">${style.badgeLabel}</span>`
                    : ""
                }
              </div>
            `,
          });

          return (
            <Marker
              key={marker.id}
              position={[marker.position.lat, marker.position.lon]}
              icon={markerIcon}
              eventHandlers={marker.onClick ? { click: marker.onClick } : undefined}
            >
              <Popup>{marker.label}</Popup>
            </Marker>
          );
        })}
      </MapContainer>
      <MapLegend items={legendItems} className="absolute bottom-3 left-3 z-[500]" />
    </div>
  );
}
