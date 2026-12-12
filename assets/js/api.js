/* Fetch, normalize and cache the schedule feed. */
(function (global) {
  "use strict";

  var cfg = global.MS_CONFIG;
  var inflight = null;

  function readCache(ignoreTtl) {
    try {
      var raw = global.sessionStorage.getItem(cfg.cacheKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.matches) || !parsed.matches.length) return null;
      if (!ignoreTtl && Date.now() - Number(parsed.savedAt || 0) > cfg.cacheTtl) return null;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function writeCache(matches) {
    try {
      global.sessionStorage.setItem(
        cfg.cacheKey,
        JSON.stringify({ savedAt: Date.now(), matches: matches })
      );
    } catch (err) {
      /* storage disabled or full — ignore */
    }
  }

  function request(url, origin) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller
      ? global.setTimeout(function () {
          controller.abort();
        }, cfg.requestTimeout || 8000)
      : null;

    return global
      .fetch(url, {
        method: "GET",
        mode: "cors",
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined
      })
      .then(function (res) {
        if (!res.ok) throw new Error("Schedule feed returned HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error("Schedule feed returned an unexpected payload");
        var matches = dedupe(
          data.map(function (raw) {
            return global.MSNormalize.match(raw, origin);
          }).filter(Boolean)
        );
        if (!matches.length) throw new Error("Schedule feed is empty or invalid");
        return matches;
      })
      .finally(function () {
        if (timer) global.clearTimeout(timer);
      });
  }

  function dedupe(matches) {
    var seen = Object.create(null);
    return matches.filter(function (m) {
      if (!m || !m.id || seen[m.id]) return false;
      seen[m.id] = true;
      return true;
    });
  }

  function requestWithFallback() {
    return request(cfg.apiUrl, cfg.apiOrigin).catch(function (primaryError) {
      if (!cfg.apiFallbackUrl || cfg.apiFallbackUrl === cfg.apiUrl) throw primaryError;

      return request(cfg.apiFallbackUrl, cfg.apiFallbackOrigin || cfg.apiOrigin).catch(function (fallbackError) {
        var error = new Error(
          "Primary and fallback schedule feeds failed. Primary: " +
            (primaryError.message || primaryError) +
            "; fallback: " +
            (fallbackError.message || fallbackError)
        );
        error.primaryError = primaryError;
        error.fallbackError = fallbackError;
        throw error;
      });
    });
  }

  global.MSApi = {
    getMatches: function (options) {
      var force = !!(options && options.force);
      var cached = readCache(false);

      if (!force && cached) {
        return Promise.resolve({
          matches: cached.matches,
          savedAt: cached.savedAt,
          fromCache: true,
          stale: false
        });
      }

      if (inflight) return inflight;

      inflight = requestWithFallback()
        .then(function (matches) {
          writeCache(matches);
          return {
            matches: matches,
            savedAt: Date.now(),
            fromCache: false,
            stale: false
          };
        })
        .catch(function (err) {
          var fallback = readCache(true);
          if (fallback) {
            return {
              matches: fallback.matches,
              savedAt: fallback.savedAt,
              fromCache: true,
              stale: true,
              error: err
            };
          }
          throw err;
        })
        .finally(function () {
          inflight = null;
        });

      return inflight;
    }
  };
})(window);
