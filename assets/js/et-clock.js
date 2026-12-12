/* Live Eastern Time (ET) date and clock for the homepage. */
(function (global) {
  "use strict";

  var TZ = "America/New_York";
  var DAY_MS = 24 * 60 * 60 * 1000;

  var displayFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour12: true,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  var numericFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  var abbrFmt = null;
  var offsetFmt = null;

  try {
    abbrFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "short" });
  } catch (err) {
    abbrFmt = null;
  }

  try {
    offsetFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" });
  } catch (err) {
    offsetFmt = null;
  }

  var els = null;

  function pad(value, size) {
    var text = String(value);
    while (text.length < size) text = "0" + text;
    return text;
  }

  function partsMap(formatter, date) {
    var map = {};
    formatter.formatToParts(date).forEach(function (part) {
      if (part.type !== "literal") map[part.type] = part.value;
    });
    return map;
  }

  function dayOfYear(year, month, day) {
    return Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / DAY_MS) + 1;
  }

  function isoWeek(year, month, day) {
    var date = new Date(Date.UTC(year, month - 1, day));
    var weekday = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - weekday);
    var yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    return Math.ceil(((date - yearStart) / DAY_MS + 1) / 7);
  }

  function readOffset(date) {
    if (!offsetFmt) return "";
    try {
      var raw = partsMap(offsetFmt, date).timeZoneName || "";
      if (!raw) return "";
      return raw.replace("GMT", "UTC").replace("-", "\u2212");
    } catch (err) {
      return "";
    }
  }

  function readOffsetIso(date) {
    if (!offsetFmt) return "";
    try {
      var raw = partsMap(offsetFmt, date).timeZoneName || "";
      if (/^GMT$/i.test(raw)) return "+00:00";
      var match = raw.match(/^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/);
      if (!match) return "";
      return match[1] + pad(match[2], 2) + ":" + (match[3] || "00");
    } catch (err) {
      return "";
    }
  }

  function readAbbr(date) {
    if (!abbrFmt) return "ET";
    try {
      var raw = partsMap(abbrFmt, date).timeZoneName || "";
      if (!raw || raw.indexOf("GMT") === 0) return "ET";
      return raw;
    } catch (err) {
      return "ET";
    }
  }

  function cacheElements() {
    els = {
      hms: document.getElementById("et-clock-hms"),
      ampm: document.getElementById("et-clock-ampm"),
      date: document.getElementById("et-clock-date"),
      abbr: document.getElementById("et-clock-abbr"),
      offset: document.getElementById("et-clock-offset"),
      day: document.getElementById("et-clock-day")
    };
    return !!(els && els.hms && els.date);
  }

  function update() {
    if (!els && !cacheElements()) return;

    var now = new Date();
    var parts = partsMap(displayFmt, now);
    var numeric = partsMap(numericFmt, now);

    var hour = Number(parts.hour) || 0;
    var minute = parts.minute || "00";
    var second = parts.second || "00";

    els.hms.textContent = pad(hour, 2) + ":" + minute + ":" + second;
    if (els.ampm) els.ampm.textContent = parts.dayPeriod || "";

    if (els.date) {
      els.date.textContent =
        (parts.weekday || "") +
        ", " +
        (parts.month || "") +
        " " +
        (parts.day || "") +
        ", " +
        (parts.year || "");

      var isoOffset = readOffsetIso(now);
      if (isoOffset && numeric.hour != null) {
        els.date.dateTime =
          numeric.year +
          "-" +
          numeric.month +
          "-" +
          numeric.day +
          "T" +
          numeric.hour +
          ":" +
          numeric.minute +
          ":" +
          numeric.second +
          isoOffset;
      }
    }

    if (els.abbr) els.abbr.textContent = readAbbr(now);
    if (els.offset) els.offset.textContent = readOffset(now) || "Eastern Time";

    if (els.day) {
      var year = Number(numeric.year);
      var month = Number(numeric.month);
      var day = Number(numeric.day);
      if (year && month && day) {
        els.day.textContent = "Day " + dayOfYear(year, month, day) + " of " + year + " \u00B7 Week " + isoWeek(year, month, day);
      }
    }
  }

  function schedule() {
    update();
    var delay = 1000 - (Date.now() % 1000) + 8;
    global.setTimeout(schedule, delay);
  }

  function start() {
    if (!cacheElements()) return;
    schedule();

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) update();
    });

    global.addEventListener("pageshow", update);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})(window);
