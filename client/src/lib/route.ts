export type LocationPoint = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  battery_level: number | null;
  recorded_at: string;
};

/** Consecutive points recorded at roughly the same place. */
export type Place = {
  latitude: number;
  longitude: number;
  arrived: string;
  left: string;
  minutes: number;
  points: number;
  kind: 'start' | 'stop' | 'end' | 'only' | 'pass';
  /** Short marker text: S, E, or the stop number. Empty for places only passed through. */
  label: string;
};

export type Leg = { from: Place; to: Place; meters: number; hasGap: boolean };

export type DayRoute = { places: Place[]; legs: Leg[]; meters: number };

// Larger than typical GPS error, so a stationary phone is not shown as moving
const SAME_PLACE_METERS = 100;
const MIN_STOP_MINUTES = 10;
// Devices normally report every 10 minutes or less
const GAP_MINUTES = 30;

const minutesBetween = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 60000;

export function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Turns a day's points (oldest first) into places visited and the legs between them. */
export function buildDayRoute(points: LocationPoint[]): DayRoute {
  const places: Place[] = [];
  for (const p of points) {
    const last = places[places.length - 1];
    if (last && distanceMeters(last, p) <= SAME_PLACE_METERS) {
      last.latitude = (last.latitude * last.points + p.latitude) / (last.points + 1);
      last.longitude = (last.longitude * last.points + p.longitude) / (last.points + 1);
      last.points += 1;
      last.left = p.recorded_at;
      last.minutes = minutesBetween(last.arrived, last.left);
    } else {
      places.push({
        latitude: p.latitude,
        longitude: p.longitude,
        arrived: p.recorded_at,
        left: p.recorded_at,
        minutes: 0,
        points: 1,
        kind: 'pass',
        label: '',
      });
    }
  }

  let stop = 0;
  places.forEach((place, i) => {
    if (places.length === 1) Object.assign(place, { kind: 'only', label: 'S' });
    else if (i === 0) Object.assign(place, { kind: 'start', label: 'S' });
    else if (i === places.length - 1) Object.assign(place, { kind: 'end', label: 'E' });
    else if (place.minutes >= MIN_STOP_MINUTES) {
      stop += 1;
      Object.assign(place, { kind: 'stop', label: String(stop) });
    }
  });

  const legs = places.slice(1).map((to, i) => ({
    from: places[i],
    to,
    meters: distanceMeters(places[i], to),
    hasGap: minutesBetween(places[i].left, to.arrived) > GAP_MINUTES,
  }));

  return { places, legs, meters: legs.reduce((sum, l) => sum + l.meters, 0) };
}

export const placeTitle = (p: Place) =>
  ({ start: 'Start', end: 'End', only: 'Only location', stop: `Stop ${p.label}`, pass: 'Passed through' })[p.kind];

export const fmtDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

export function fmtDuration(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 1) return 'under 1 min';
  if (total < 60) return `${total} min`;
  return `${Math.floor(total / 60)}h ${total % 60}m`;
}

export const fmtTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** Formats a YYYY-MM-DD calendar day. */
export const fmtDay = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
