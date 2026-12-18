"use strict";

(() => {
  const section = document.querySelector("#off-the-record");
  const spotify = section.querySelector("#spotify-activity");
  const hevy = section.querySelector("#hevy-activity");
  const savedHevy = window.portfolioHevySnapshot;
  const dateLabel = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const shortDayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const compactNumber = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
  const indiaDate = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
  const { year, month, day } = Object.fromEntries(indiaDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  const localToday = `${year}-${month}-${day}`;
  const monthHeading = section.querySelector("#hevy-month");
  const monthControls = section.querySelector("#hevy-month-controls");
  const previousMonth = section.querySelector("#hevy-prev-month");
  const nextMonth = section.querySelector("#hevy-next-month");
  const calendarDays = section.querySelector("#hevy-days");
  const monthStatus = section.querySelector("#hevy-month-status");
  const snapshotDate = section.querySelector("#hevy-snapshot-date");
  const firstDayLabel = section.querySelector("#hevy-first-day");
  const lastDayLabel = section.querySelector("#hevy-last-day");
  const sessionMetric = section.querySelector("#hevy-sessions");
  const streakMetric = section.querySelector("#hevy-streak");
  const volumeMetric = section.querySelector("#hevy-volume");
  const latestWorkout = section.querySelector("#hevy-latest");
  const trackId = spotify.dataset.featuredTrack;
  const featuredTrack = /^[a-zA-Z0-9]{22}$/.test(trackId || "") ? {
    url: "https://open.spotify.com/track/" + trackId,
    embedUrl: "https://open.spotify.com/embed/track/" + trackId,
    title: spotify.dataset.featuredTitle,
    artist: spotify.dataset.featuredArtist
  } : null;
  let spotifySelection;
  let artworkLookup;
  let calendar;
  let activityNotice;
  let monthIndex = 0;

  const vinyl = section.querySelector("#vinyl-stage");
  const vinylTitle = section.querySelector("#vinyl-title");
  const vinylArtist = section.querySelector("#vinyl-artist");
  const recordTitle = section.querySelector("#vinyl-label-title");
  const artwork = section.querySelector("#vinyl-artwork");
  const spotifySource = section.querySelector("#vinyl-source");
  const playButton = section.querySelector("#vinyl-play");
  const playbackStatus = section.querySelector("#vinyl-status");
  let spotifyApi;
  let apiScript;
  let player;
  let playerReady = false;
  let playback = "idle";
  let startupTimer;

  function setPlayback(state, message = "") {
    if (state !== "starting") clearTimeout(startupTimer);
    playback = state;
    vinyl.toggleAttribute("data-playing", state === "playing");
    const action = { idle: "Play featured track", starting: "Cancel playback", playing: "Pause featured track" };
    playButton.setAttribute("aria-label", action[state]);
    playButton.firstElementChild.textContent = { idle: "▶", starting: "…", playing: "Ⅱ" }[state];
    playbackStatus.textContent = message;
  }

  function clearPlayer() {
    player?.destroy();
    player = undefined;
    playerReady = false;
    spotify.replaceChildren();
  }

  function playbackUnavailable() {
    clearPlayer();
    setPlayback("idle", "Playback is unavailable here. Listen on Spotify.");
  }

  function preparePlayer() {
    if (!spotifySelection?.embedUrl || player) return;
    if (!spotifyApi) {
      if (apiScript) return;
      window.onSpotifyIframeApiReady = (api) => {
        spotifyApi = api;
        preparePlayer();
      };
      apiScript = document.createElement("script");
      apiScript.src = "https://open.spotify.com/embed/iframe-api/v1";
      apiScript.async = true;
      apiScript.addEventListener("error", () => {
        apiScript.remove();
        apiScript = undefined;
        if (playback === "starting") playbackUnavailable();
      }, { once: true });
      document.head.append(apiScript);
      return;
    }

    const mount = document.createElement("div");
    spotify.replaceChildren(mount);
    spotifyApi.createController(mount, { url: spotifySelection.url, width: 300, height: 152 }, (controller) => {
      player = controller;
      controller.addListener("ready", () => {
        if (player !== controller) return;
        playerReady = true;
        if (playback === "starting") controller.resume();
      });
      controller.addListener("playback_update", ({ data }) => {
        if (player !== controller || data.isBuffering || playback === "idle") return;
        if (data.isPaused === false && playback === "starting") setPlayback("playing");
        if (data.isPaused && playback === "playing") setPlayback("idle");
      });
    });
  }

  playButton.addEventListener("click", () => {
    if (playback !== "idle") {
      setPlayback("idle");
      if (playerReady) player.pause();
      return;
    }
    setPlayback("starting", "Connecting to Spotify…");
    startupTimer = setTimeout(playbackUnavailable, 8000);
    if (playerReady) player.resume();
    else preparePlayer();
  });

  artwork.addEventListener("error", () => { artwork.hidden = true; });

  function artworkUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && (url.hostname === "i.scdn.co" || url.hostname.endsWith(".spotifycdn.com"))) return url.href;
    } catch {
      // No album artwork for this selection.
    }
    return "";
  }

  function showArtwork(cover) {
    if (artwork.getAttribute("src") === (cover || null)) return;
    artwork.hidden = !cover;
    if (cover) artwork.src = cover;
    else artwork.removeAttribute("src");
  }

  async function loadSpotifyArtwork() {
    const url = spotifySelection?.url;
    if (!url || spotifySelection.artwork || artworkLookup === url) return;
    artworkLookup = url;
    const endpoint = new URL("https://open.spotify.com/oembed");
    endpoint.searchParams.set("url", url);
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(6000) });
      if (!response.ok) return;
      const embed = await response.json();
      if (embed.provider_name !== "Spotify" || spotifySelection?.url !== url || spotifySelection.artwork) return;
      spotifySelection.artwork = artworkUrl(embed.thumbnail_url);
      showArtwork(spotifySelection.artwork);
    } catch {
      // Keep the vinyl sleeve visible if Spotify's artwork request fails.
    }
  }

  function renderSpotify(item) {
    if (!item?.url) return;
    if (playback !== "idle" && spotifySelection?.url !== item.url) return;
    const localMetadata = featuredTrack?.url === item.url ? featuredTrack : null;
    const embedUrl = item.embedUrl || localMetadata?.embedUrl;
    if (spotifySelection?.embedUrl !== embedUrl) {
      clearPlayer();
      setPlayback("idle");
    }
    const currentCover = spotifySelection?.url === item.url ? spotifySelection.artwork : "";
    const cover = artworkUrl(item.artwork) || currentCover;
    spotifySelection = { ...item, embedUrl, artwork: cover, title: item.title || localMetadata?.title, artist: item.artist || localMetadata?.artist };
    const title = spotifySelection.title || "Spotify selection";
    const artist = spotifySelection.artist || "";
    vinylTitle.textContent = title;
    recordTitle.textContent = title;
    vinylArtist.textContent = artist;
    vinylArtist.hidden = !artist;
    vinylTitle.title = title;
    vinylArtist.title = artist;
    playButton.hidden = !embedUrl;
    spotifySource.href = item.url;
    spotifySource.setAttribute("aria-label", `Open ${title}${artist ? ` by ${artist}` : ""} on Spotify`);
    spotifySource.hidden = false;
    showArtwork(cover);
  }

  function renderWorkout(workout) {
    const details = document.createElement("details");
    details.className = "workout-entry";
    const summary = document.createElement("summary");
    const heading = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = workout.title;
    const meta = document.createElement("span");
    meta.className = "workout-meta";
    const date = document.createElement("time");
    date.dateTime = workout.date;
    date.textContent = dateLabel.format(new Date(workout.date + "T00:00:00Z"));
    const count = workout.exercises.length;
    const minutes = workout.minutes ? workout.minutes + " min" : "Under 1 min";
    meta.append(date, ` · ${minutes} · ${count} ${count === 1 ? "exercise" : "exercises"}`);
    heading.append(title, meta);
    summary.append(heading);
    const exercises = document.createElement("ul");
    exercises.className = "workout-exercises";
    for (const exercise of workout.exercises) {
      const line = document.createElement("li");
      line.textContent = `${exercise.title} · ${exercise.sets} ${exercise.sets === 1 ? "set" : "sets"}`;
      exercises.append(line);
    }
    if (!count) {
      const entry = document.createElement("div");
      entry.className = "workout-entry";
      entry.append(heading);
      return entry;
    }
    details.append(summary, exercises);
    return details;
  }

  function workoutCount(count) {
    return `${count} ${count === 1 ? "workout" : "workouts"}`;
  }

  function renderMonth() {
    const today = localToday;
    const key = calendar?.months[monthIndex] ?? today.slice(0, 7);
    const [calendarYear, calendarMonth] = key.split("-").map(Number);
    const first = new Date(Date.UTC(calendarYear, calendarMonth - 1, 1));
    const daysInMonth = new Date(Date.UTC(calendarYear, calendarMonth, 0)).getUTCDate();
    monthHeading.textContent = monthLabel.format(first);
    monthControls.hidden = !calendar || calendar.months.length < 2;
    previousMonth.disabled = monthIndex >= (calendar?.months.length ?? 1) - 1;
    nextMonth.disabled = monthIndex === 0;

    firstDayLabel.dateTime = `${key}-01`;
    firstDayLabel.textContent = shortDayLabel.format(first);
    lastDayLabel.dateTime = `${key}-${daysInMonth}`;
    lastDayLabel.textContent = shortDayLabel.format(new Date(Date.UTC(calendarYear, calendarMonth - 1, daysInMonth)));
    calendarDays.style.setProperty("--hevy-days-in-month", daysInMonth);

    const cells = document.createDocumentFragment();
    let sessions = 0;
    let trainingDays = 0;
    let streak = 0;
    let bestStreak = 0;
    for (let number = 1; number <= daysInMonth; number++) {
      const date = `${key}-${String(number).padStart(2, "0")}`;
      const count = calendar?.days[date] ?? 0;
      const cell = document.createElement(count ? "button" : "span");
      cell.className = "hevy-day";
      cell.textContent = number;
      cell.classList.toggle("is-future", date > today);
      streak = count ? streak + 1 : 0;
      bestStreak = Math.max(streak, bestStreak);
      if (date === today) cell.setAttribute("aria-current", "date");
      if (count) {
        sessions += count;
        trainingDays++;
        const label = `${dateLabel.format(new Date(date + "T00:00:00Z"))} · ${workoutCount(count)}`;
        cell.type = "button";
        cell.classList.add("is-logged");
        cell.toggleAttribute("data-multiple", count > 1);
        cell.setAttribute("aria-label", label);
        cell.setAttribute("aria-pressed", "false");
        cell.addEventListener("click", () => {
          calendarDays.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
          cell.setAttribute("aria-pressed", "true");
          monthStatus.textContent = label;
        });
      }
      cells.append(cell);
    }
    calendarDays.replaceChildren(cells);
    sessionMetric.textContent = calendar ? sessions : "—";
    streakMetric.textContent = calendar ? bestStreak : "—";
    const volume = calendar?.volumeKg?.[key];
    volumeMetric.textContent = typeof volume === "number" ? compactNumber.format(volume) : "—";
    monthStatus.textContent = calendar
      ? `${workoutCount(sessions)} across ${trainingDays} ${trainingDays === 1 ? "day" : "days"}`
      : activityNotice;
  }

  previousMonth.addEventListener("click", () => {
    monthIndex++;
    renderMonth();
    if (previousMonth.disabled) nextMonth.focus();
  });
  nextMonth.addEventListener("click", () => {
    monthIndex--;
    renderMonth();
    if (nextMonth.disabled) previousMonth.focus();
  });

  latestWorkout.addEventListener("click", () => {
    hevy.hidden = !hevy.hidden;
    latestWorkout.setAttribute("aria-expanded", String(!hevy.hidden));
  });

  function renderHevy(activity) {
    const selectedMonth = calendar?.months[monthIndex];
    calendar = activity?.calendar;
    monthIndex = Math.max(0, calendar?.months.indexOf(selectedMonth) ?? 0);
    snapshotDate.hidden = !calendar || activity !== savedHevy;
    if (!snapshotDate.hidden) {
      const date = snapshotDate.querySelector("time");
      date.dateTime = calendar.today;
      date.textContent = dateLabel.format(new Date(calendar.today + "T00:00:00Z"));
    }
    activityNotice = activity ? "Monthly activity is temporarily unavailable." : "Workout dots appear when Hevy is connected.";
    section.querySelector("#hevy-calendar").hidden = false;
    renderMonth();
    const workouts = activity?.workouts;
    latestWorkout.hidden = !workouts?.length;
    hevy.hidden = hevy.hidden || latestWorkout.hidden;
    latestWorkout.setAttribute("aria-expanded", String(!hevy.hidden));
    if (latestWorkout.hidden) return;
    const latest = workouts[0];
    const date = latest.date === localToday ? "today" : shortDayLabel.format(new Date(latest.date + "T00:00:00Z"));
    latestWorkout.querySelector("strong").textContent = `${latest.title}, ${date}`;
    const exercises = latest.exercises.slice(0, 3).map(({ title }) => title).join(", ");
    const time = latest.minutes ? `${latest.minutes} min` : "Under 1 min";
    latestWorkout.querySelector("small").textContent = exercises ? `${exercises} · ${time}` : time;
    const heading = document.createElement("h5");
    heading.className = "hevy-recent";
    heading.textContent = "Recent workouts";
    hevy.replaceChildren(heading, ...workouts.map(renderWorkout));
  }

  async function loadActivity() {
    preparePlayer();
    void loadSpotifyArtwork();
    if (location.protocol === "file:") return;
    let activity;
    try {
      const response = await fetch("/api/off-the-record", { signal: AbortSignal.timeout(10000) });
      if (response.ok) activity = await response.json();
    } catch {
      // The featured track can still load if the portfolio API is unavailable.
    }
    renderSpotify(activity?.spotify);
    void loadSpotifyArtwork();
    preparePlayer();
    if (activity?.hevy?.calendar || (!savedHevy && activity?.hevy)) renderHevy(activity.hevy);
  }

  renderHevy(savedHevy);
  renderSpotify(featuredTrack);
  if (!("IntersectionObserver" in window)) {
    void loadActivity();
    return;
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    void loadActivity();
  }, { rootMargin: "320px" });
  observer.observe(section);
})();
