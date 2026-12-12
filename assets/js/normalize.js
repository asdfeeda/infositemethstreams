/* Convert the upstream API payload into the internal match model. */
(function (global) {
  "use strict";

  var cfg = global.MS_CONFIG;

  function absoluteUrl(url, origin) {
    if (!url || typeof url !== "string") return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    return (origin || cfg.apiOrigin).replace(/\/$/, "") + (url.charAt(0) === "/" ? url : "/" + url);
  }

  function text(value) {
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  }

  function team(raw, origin) {
    if (!raw || typeof raw !== "object") return null;
    var name = text(raw.name);
    if (!name) return null;
    return { name: name, badge: absoluteUrl(raw.badge, origin) };
  }

  function source(raw, index) {
    if (!raw) return null;
    return {
      id: text(raw.id),
      name: text(raw.name) || "Stream " + (index + 1),
      streamNo: Number(raw.streamNo) || index + 1
    };
  }

  function match(raw, origin) {
    if (!raw || typeof raw !== "object" || !raw.id) return null;

    var start = Number(raw.date);
    if (!isFinite(start) || start <= 0) return null;

    var end = Number(raw.ends_at);
    if (!isFinite(end) || end <= 0) end = start + 150 * 60 * 1000;

    var home = team(raw.teams && raw.teams.home, origin);
    var away = team(raw.teams && raw.teams.away, origin);

    var scores = raw.scores && typeof raw.scores === "object" ? raw.scores : null;

    return {
      id: String(raw.id),
      title: text(raw.title) || "TBD",
      category: text(raw.category) || "other",
      leagueId: text(raw.league_id).toLowerCase() || (raw.league && text(raw.league.id).toLowerCase()) || "",
      leagueName: text(raw.league_name) || text(raw.tag) || (raw.league && text(raw.league.name)) || "",
      leagueLogo: absoluteUrl(raw.league_logo || (raw.league && raw.league.logo), origin),
      startTime: start,
      endTime: end,
      teams: { home: home, away: away },
      score: scores
        ? {
            home: scores.home != null ? String(scores.home) : "",
            away: scores.away != null ? String(scores.away) : "",
            clock: text(scores.clock)
          }
        : null,
      venue: raw.venue ? [text(raw.venue.name), text(raw.venue.city)].filter(Boolean).join(", ") : "",
      poster: absoluteUrl(raw.poster, origin),
      popular: !!raw.popular,
      odds: raw.odds || null,
      sources: Array.isArray(raw.sources) ? raw.sources.map(source).filter(Boolean) : []
    };
  }

  global.MSNormalize = {
    match: match,
    absoluteUrl: absoluteUrl
  };
})(window);
