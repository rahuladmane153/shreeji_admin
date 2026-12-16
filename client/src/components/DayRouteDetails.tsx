'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, MapPin } from 'lucide-react';
import { api, apiError } from '@/lib/api';
import { Spinner } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LocationPoint, Place, buildDayRoute, fmtDay, fmtDistance, fmtDuration, fmtTime, placeTitle } from '@/lib/route';

const RouteMap = dynamic(() => import('@/components/RouteMap'), { ssr: false, loading: () => <Spinner /> });

const PAGE_SIZE = 1000;

/** Every point recorded on the given day (YYYY-MM-DD, server timezone), oldest first. */
async function fetchDay(deviceId: string, day: string): Promise<LocationPoint[]> {
  const params = { from: `${day}T00:00:00+05:30`, to: `${day}T23:59:59.999+05:30`, limit: PAGE_SIZE };
  const items: LocationPoint[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const res = await api.get(`/tracking/devices/${deviceId}/locations`, { params: { ...params, page } });
    items.push(...res.data.data.items);
    totalPages = res.data.data.meta.total_pages;
    page += 1;
  } while (page <= totalPages);
  return items.reverse();
}

/** One day's route on a map, with the places visited and every recorded point. */
export default function DayRouteDetails({
  deviceId,
  day,
  onBack,
}: {
  deviceId: string;
  day: string;
  onBack: () => void;
}) {
  const [points, setPoints] = useState<LocationPoint[] | null>(null);
  const [error, setError] = useState('');
  const [focus, setFocus] = useState<Place | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setPoints(null);
    setFocus(null);
    setError('');
    fetchDay(deviceId, day)
      .then((items) => !cancelled && setPoints(items))
      .catch((err) => !cancelled && setError(apiError(err)));
    return () => {
      cancelled = true;
    };
  }, [deviceId, day]);

  const route = useMemo(() => buildDayRoute(points ?? []), [points]);
  const visits = route.places.filter((p) => p.kind !== 'pass');
  const stops = visits.filter((p) => p.kind === 'stop').length;

  function showOnMap(place: Place) {
    setFocus({ ...place });
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0">
          <div className="space-y-1.5">
            <CardTitle>{fmtDay(day)}</CardTitle>
            <CardDescription>
              {points?.length
                ? `${fmtTime(points[0].recorded_at)} – ${fmtTime(points[points.length - 1].recorded_at)} · about ${fmtDistance(route.meters)} · ${stops} ${stops === 1 ? 'stop' : 'stops'} · ${points.length} ${points.length === 1 ? 'point' : 'points'}`
                : 'Where this device travelled on the selected day.'}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" /> Back to days
          </Button>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : !points ? (
            <Spinner />
          ) : !points.length ? (
            <p className="text-sm text-muted-foreground">No location points recorded on this day.</p>
          ) : (
            <>
              {/* isolate keeps Leaflet's high z-indexes below the page header and dialogs */}
              <div ref={mapRef} className="isolate h-[60vh] overflow-hidden rounded-lg border">
                <RouteMap points={points} route={route} focus={focus} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                S = start, E = end, numbers = stops of 10 minutes or more. Lines join recorded points directly and do not
                follow roads. Dashed lines mean no location was received for over 30 minutes.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {!error && !!points?.length && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Places Visited</CardTitle>
              <CardDescription>In order, from the first location of the day to the last.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Place</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Coordinates</TableHead>
                    <TableHead>Map</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visits.map((p) => (
                    <TableRow key={`${p.kind}-${p.arrived}`}>
                      <TableCell className="font-medium">{placeTitle(p)}</TableCell>
                      <TableCell>{fmtTime(p.arrived)}</TableCell>
                      <TableCell>{fmtTime(p.left)}</TableCell>
                      <TableCell>{fmtDuration(p.minutes)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => showOnMap(p)}
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" /> Show
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>All Recorded Points</CardTitle>
            </CardHeader>
            <CardContent className="max-h-96 overflow-y-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Latitude</TableHead>
                    <TableHead>Longitude</TableHead>
                    <TableHead>Speed</TableHead>
                    <TableHead>Battery</TableHead>
                    <TableHead>Map</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {points.map((l, i) => (
                    <TableRow key={`${l.recorded_at}-${i}`}>
                      <TableCell className="text-muted-foreground">{fmtTime(l.recorded_at)}</TableCell>
                      <TableCell>{l.latitude.toFixed(5)}</TableCell>
                      <TableCell>{l.longitude.toFixed(5)}</TableCell>
                      <TableCell>{l.speed != null ? `${Number(l.speed).toFixed(1)} m/s` : '—'}</TableCell>
                      <TableCell>{l.battery_level != null ? `${l.battery_level}%` : '—'}</TableCell>
                      <TableCell>
                        <a
                          href={`https://www.google.com/maps?q=${l.latitude},${l.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" /> View
                        </a>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
