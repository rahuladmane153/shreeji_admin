'use client';

import { useEffect } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { DayRoute, LocationPoint, Place, fmtDuration, fmtTime, placeTitle } from '@/lib/route';

const ROUTE_COLOR = '#2563eb';
const KIND_COLOR: Record<Place['kind'], string> = {
  start: '#16a34a',
  only: '#16a34a',
  end: '#dc2626',
  stop: '#ea580c',
  pass: ROUTE_COLOR,
};

const placeIcon = (p: Place) =>
  L.divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="width:28px;height:28px;border-radius:9999px;border:2px solid #fff;background:${KIND_COLOR[p.kind]};color:#fff;font:700 12px/24px sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.4)">${p.label}</div>`,
  });

function FitRoute({ points }: { points: LocationPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    map.fitBounds(L.latLngBounds(points.map((p) => [p.latitude, p.longitude])), { padding: [40, 40], maxZoom: 16 });
  }, [map, points]);
  return null;
}

function FocusPlace({ place }: { place: Place | null }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.setView([place.latitude, place.longitude], 17);
  }, [map, place]);
  return null;
}

export default function RouteMap({
  points,
  route,
  focus,
}: {
  points: LocationPoint[];
  route: DayRoute;
  focus: Place | null;
}) {
  return (
    <MapContainer
      center={[points[0].latitude, points[0].longitude]}
      zoom={15}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitRoute points={points} />
      <FocusPlace place={focus} />

      {route.legs.map((leg, i) => (
        <Polyline
          // Leaflet does not clear dashArray on update, so the key includes it
          key={`${leg.from.arrived}-${i}-${leg.hasGap}`}
          positions={[
            [leg.from.latitude, leg.from.longitude],
            [leg.to.latitude, leg.to.longitude],
          ]}
          pathOptions={{
            color: ROUTE_COLOR,
            weight: 4,
            opacity: leg.hasGap ? 0.5 : 0.85,
            dashArray: leg.hasGap ? '6 10' : undefined,
          }}
        />
      ))}

      {points.map((p, i) => (
        <CircleMarker
          key={`${p.recorded_at}-${i}`}
          center={[p.latitude, p.longitude]}
          radius={4}
          pathOptions={{ color: '#fff', weight: 1, fillColor: ROUTE_COLOR, fillOpacity: 0.9 }}
        >
          <Popup>{fmtTime(p.recorded_at)}</Popup>
        </CircleMarker>
      ))}

      {route.places
        .filter((p) => p.kind !== 'pass')
        .map((p) => (
          <Marker key={`${p.kind}-${p.arrived}`} position={[p.latitude, p.longitude]} icon={placeIcon(p)}>
            <Popup>
              <b>{placeTitle(p)}</b>
              <br />
              {fmtTime(p.arrived)} – {fmtTime(p.left)} ({fmtDuration(p.minutes)})
              <br />
              {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}
