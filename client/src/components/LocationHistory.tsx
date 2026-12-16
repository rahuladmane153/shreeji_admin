'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Clock, Map as MapIcon, MapPin } from 'lucide-react';
import { api, apiError } from '@/lib/api';
import { EmptyState, Spinner } from '@/components/shared';
import DayRouteDetails from '@/components/DayRouteDetails';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fmtDay, fmtTime } from '@/lib/route';

const PAGE_SIZE = 20;

type Position = { latitude: number; longitude: number };
type DaySummary = {
  day: string;
  points: number;
  first_at: string;
  last_at: string;
  start: Position | null;
  end: Position | null;
};

const fmtPosition = (p: Position | null) => (p ? `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}` : '—');

function DayCard({ summary, onView }: { summary: DaySummary; onView: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold">
          <CalendarDays className="h-4 w-4 text-primary" /> {fmtDay(summary.day)}
        </p>
        <span className="text-xs text-muted-foreground">
          {summary.points} {summary.points === 1 ? 'point' : 'points'}
        </span>
      </div>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4" /> {fmtTime(summary.first_at)} – {fmtTime(summary.last_at)}
      </p>
      <div className="space-y-1 text-sm">
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-green-600" /> <span className="text-muted-foreground">From</span>{' '}
          {fmtPosition(summary.start)}
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-red-600" /> <span className="text-muted-foreground">To</span>{' '}
          {fmtPosition(summary.end)}
        </p>
      </div>
      <Button variant="outline" size="sm" className="mt-auto" onClick={onView}>
        <MapIcon className="h-4 w-4" /> View details
      </Button>
    </div>
  );
}

export default function LocationHistory({ deviceId }: { deviceId: string }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [days, setDays] = useState<DaySummary[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, total_pages: 1 });
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  // Identifies the latest request, so a slow response for old filters is ignored
  const requestRef = useRef(0);

  const invalidRange = !!from && !!to && from > to;

  async function loadPage(page: number) {
    requestRef.current += 1;
    const request = requestRef.current;
    setError('');
    if (page === 1) setDays(null);
    setLoadingMore(page > 1);
    try {
      const res = await api.get(`/tracking/devices/${deviceId}/location-days`, {
        params: { from: from || undefined, to: to || undefined, page, limit: PAGE_SIZE },
      });
      if (request !== requestRef.current) return;
      const items: DaySummary[] = res.data.data.items;
      setDays((current) => {
        if (page === 1 || !current) return items;
        // A new day arriving between loads shifts the pages, so skip repeats
        const seen = new Set(current.map((d) => d.day));
        return [...current, ...items.filter((d) => !seen.has(d.day))];
      });
      setMeta(res.data.data.meta);
    } catch (err) {
      if (request === requestRef.current) setError(apiError(err));
    } finally {
      if (request === requestRef.current) setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!invalidRange) loadPage(1);
    return () => {
      requestRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId, from, to]);

  if (selectedDay) {
    return <DayRouteDetails deviceId={deviceId} day={selectedDay} onBack={() => setSelectedDay('')} />;
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-end justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Location History</CardTitle>
          <CardDescription>
            {days && !invalidRange
              ? `Showing ${days.length} of ${meta.total} ${meta.total === 1 ? 'day' : 'days'}, latest first`
              : 'Grouped by day, latest first'}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="locations-from">From</Label>
            <Input id="locations-from" type="date" className="w-40" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="locations-to">To</Label>
            <Input id="locations-to" type="date" className="w-40" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button
            variant="ghost"
            disabled={!from && !to}
            onClick={() => {
              setFrom('');
              setTo('');
            }}
          >
            Clear
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {invalidRange ? (
          <p className="text-sm text-destructive">The From date must be on or before the To date.</p>
        ) : (
          <>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {!days ? (
              !error && <Spinner />
            ) : !days.length ? (
              <EmptyState
                icon={MapPin}
                message={from || to ? 'No locations recorded in this date range.' : 'No locations recorded from this device yet.'}
              />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {days.map((d) => (
                    <DayCard key={d.day} summary={d} onView={() => setSelectedDay(d.day)} />
                  ))}
                </div>
                {meta.page < meta.total_pages && (
                  <div className="flex justify-center">
                    <Button variant="outline" disabled={loadingMore} onClick={() => loadPage(meta.page + 1)}>
                      {loadingMore ? 'Loading…' : 'Load more'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
