/* Date, time and match-status helpers. All schedule times are US Eastern (ET). */
(function (global) {
  "use strict";

  var DAY = 24 * 60 * 60 * 1000;
  var TZ = "America/New_York";

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function etParts(ts) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date(ts));

    var result = {};
    parts.forEach(function (part) {
      if (part.type !== "literal") result[part.type] = part.value;
    });
    return result;
  }

  /* YYYY-MM-DD for the Eastern calendar day, used to group matches. */
  function dayKey(ts) {
    var p = etParts(ts);
    return p.year + "-" + p.month + "-" + p.day;
  }

  function time(ts) {
    return new Date(ts).toLocaleTimeString("en-US", {
      timeZone: TZ,
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function timeWithZone(ts) {
    return time(ts) + " ET";
  }

  function dayShort(ts) {
    return new Date(ts).toLocaleDateString("en-US", {
      timeZone: TZ,
      weekday: "short",
      month: "short",
      day: "numeric"
    });
  }

  function dayLong(ts) {
    return new Date(ts).toLocaleDateString("en-US", {
      timeZone: TZ,
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  function dayLabel(ts) {
    var target = dayKey(ts);
    var today = dayKey(Date.now());
    if (target === today) return "Today";
    if (target === dayKey(Date.now() + DAY)) return "Tomorrow";
    if (target === dayKey(Date.now() - DAY)) return "Yesterday";
    return dayShort(ts);
  }

  function status(match, now) {
    now = now || Date.now();
    if (now >= match.endTime) return "finished";
    if (now >= match.startTime) return "live";
    return "upcoming";
  }

  function hasScore(match) {
    return !!(
      match.score &&
      match.score.home !== "" &&
      match.score.away !== "" &&
      match.score.home != null &&
      match.score.away != null
    );
  }

  function scoreLine(match) {
    if (!hasScore(match)) return "";
    return match.score.home + " - " + match.score.away;
  }

  function updatedLabel(savedAt) {
    if (!savedAt) return "";
    return "Updated " + time(savedAt) + " ET";
  }

  global.MSFormat = {
    DAY: DAY,
    TZ: TZ,
    pad: pad,
    dayKey: dayKey,
    time: time,
    timeWithZone: timeWithZone,
    dayShort: dayShort,
    dayLong: dayLong,
    dayLabel: dayLabel,
    status: status,
    hasScore: hasScore,
    scoreLine: scoreLine,
    updatedLabel: updatedLabel
  };
})(window);
