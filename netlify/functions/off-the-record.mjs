const spotifyOrigin = "https://open.spotify.com";
const hevyWorkouts = "https://api.hevyapp.com/v1/workouts";
const pageSize = 10;
const workoutDay = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
});

function spotifyShareUrl(value) {
  let url;
  try {
    url = new URL(value?.trim());
  } catch {
    return null;
  }
  if (url.origin !== spotifyOrigin || url.username || url.password) return null;
  const path = url.pathname.replace(/^\/intl-[a-z-]+(?=\/)/i, "");
  return /^\/(album|playlist|track)\/[a-zA-Z0-9]{22}$/.test(path) ? new URL(path, spotifyOrigin) : null;
}

async function loadSpotify() {
  const share = spotifyShareUrl(process.env.SPOTIFY_FEATURED_URL);
  if (!share) return null;
  const endpoint = new URL("/oembed", spotifyOrigin);
  endpoint.searchParams.set("url", share.href);
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(5500) });
  if (!response.ok) return { url: share.href };
  const embed = await response.json();
  if (embed.provider_name !== "Spotify" || embed.type !== "rich") return { url: share.href };
  return {
    url: share.href,
    embedUrl: spotifyOrigin + "/embed" + share.pathname,
    title: typeof embed.title === "string" ? embed.title : undefined,
    artwork: typeof embed.thumbnail_url === "string" ? embed.thumbnail_url : undefined
  };
}

function duration(workout) {
  if (typeof workout.start_time !== "string" || typeof workout.end_time !== "string") return null;
  const start = Date.parse(workout.start_time);
  const end = Date.parse(workout.end_time);
  return Number.isFinite(start) && Number.isFinite(end) && end >= start ? { start, end } : null;
}

function dateKey(date) {
  const { year, month, day } = Object.fromEntries(workoutDay.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}`;
}

function summarizeWorkout({ workout, timing, date }) {
  const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
  return {
    title: typeof workout.title === "string" && workout.title.trim() ? workout.title.trim().slice(0, 100) : "Workout",
    date,
    minutes: Math.round((timing.end - timing.start) / 60000),
    exercises: exercises.filter((exercise) => typeof exercise?.title === "string" && exercise.title.trim()).map((exercise) => ({
      title: exercise.title.trim().slice(0, 100),
      sets: Array.isArray(exercise.sets) ? exercise.sets.length : 0
    }))
  };
}

function loggedVolume(workout) {
  let total = 0;
  for (const exercise of Array.isArray(workout.exercises) ? workout.exercises : []) {
    for (const set of Array.isArray(exercise?.sets) ? exercise.sets : []) {
      if (set && set.type !== "warmup" && Number.isFinite(set.weight_kg) && set.weight_kg > 0 &&
        Number.isFinite(set.reps) && set.reps > 0) total += set.weight_kg * set.reps;
    }
  }
  return total;
}

async function loadHevy() {
  const key = process.env.HEVY_API_KEY?.trim();
  if (!key) return null;
  const today = dateKey(new Date());
  const currentMonth = today.slice(0, 7);
  const [year, month] = currentMonth.split("-").map(Number);
  const previousMonth = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
  const options = { headers: { "api-key": key }, redirect: "error", signal: AbortSignal.timeout(7250) };
  const activity = new Map();
  const volumeKg = { [currentMonth]: 0, [previousMonth]: 0 };
  const seen = new Set();
  let recent = [];
  let calendarAvailable = true;

  for (let page = 1; ; page++) {
    let data;
    try {
      const response = await fetch(`${hevyWorkouts}?page=${page}&pageSize=${pageSize}`, options);
      if (!response.ok) throw new Error("Hevy feed unavailable");
      data = await response.json();
      if (!Array.isArray(data.workouts)) throw new Error("Invalid Hevy response");
    } catch (error) {
      if (page === 1) throw error;
      calendarAvailable = false;
      break;
    }

    const { workouts, page_count: pageCount } = data;
    let reachedOlderMonth = false;
    for (const workout of workouts.filter(Boolean)) {
      const timing = duration(workout);
      if (!timing) continue;
      const date = dateKey(timing.start);
      if (workout.id && seen.has(workout.id)) continue;
      if (workout.id) seen.add(workout.id);
      if (date < previousMonth) reachedOlderMonth = true;
      if (date > today) continue;
      if (date >= previousMonth) {
        activity.set(date, (activity.get(date) || 0) + 1);
        volumeKg[date.slice(0, 7)] += loggedVolume(workout);
      }
      recent.push({ workout, timing, date });
    }
    recent = recent.sort((a, b) => b.timing.start - a.timing.start).slice(0, 3);

    // The workout listing is newest first. Older pages won't contribute calendar dates.
    if (!workouts.length || page >= pageCount || (!Number.isInteger(pageCount) && workouts.length < pageSize) ||
      (reachedOlderMonth && recent.length === 3)) break;
  }

  return {
    workouts: recent.map(summarizeWorkout),
    calendar: calendarAvailable ? { today, months: [currentMonth, previousMonth], days: Object.fromEntries(activity), volumeKg } : null
  };
}

export const config = {
  path: "/api/off-the-record",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip"] }
};

export default async function handler(request) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const [spotify, hevy] = await Promise.allSettled([loadSpotify(), loadHevy()]);
  return Response.json({
    spotify: spotify.status === "fulfilled" ? spotify.value : { unavailable: true },
    hevy: hevy.status === "fulfilled" ? hevy.value : { unavailable: true }
  }, { headers: { "Cache-Control": "max-age=60, s-maxage=180" } });
}
