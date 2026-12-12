/* Renders the full schedule or a single-league schedule from the query string. */
(function (global) {
  "use strict";

  var cfg = global.MS_CONFIG;
  var fmt = global.MSFormat;
  var ui = global.MSUI;

  var body = document.body;
  var root = body.getAttribute("data-root") || "";
  var leagueKey = body.getAttribute("data-league") || "";
  var league = leagueKey ? cfg.leagues[leagueKey] : null;

  var content = document.getElementById("schedule-content");
  var search = document.getElementById("schedule-search");
  var updatedEl = document.getElementById("updated-at");
  var refreshBtn = document.getElementById("refresh-btn");
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var countEls = {};

  Array.prototype.slice.call(document.querySelectorAll("[data-count]")).forEach(function (node) {
    countEls[node.getAttribute("data-count")] = node;
  });

  var state = {
    matches: [],
    filter: "all",
    query: "",
    loaded: false,
    busy: false,
    savedAt: 0
  };

  function readUrlState() {
    var params = new URLSearchParams(global.location.search);
    var status = params.get("status");
    if (["all", "live", "upcoming", "finished"].indexOf(status) !== -1) {
      state.filter = status;
    }
    var query = params.get("q");
    if (query) {
      state.query = query;
      if (search) search.value = query;
    }
  }

  function writeUrlState() {
    try {
      var url = new URL(global.location.href);
      if (state.filter === "all") url.searchParams.delete("status");
      else url.searchParams.set("status", state.filter);

      if (state.query) url.searchParams.set("q", state.query);
      else url.searchParams.delete("q");

      global.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (err) {
      /* History API unavailable — filters still work in-page */
    }
  }

  function baseList(now) {
    now = now || Date.now();
    return state.matches.filter(function (match) {
      if (league && !league.filter(match)) return false;
      return now - match.endTime <= cfg.finishedGraceMs;
    });
  }

  function counts(base) {
    var now = Date.now();
    var result = { all: base.length, live: 0, upcoming: 0, finished: 0 };
    base.forEach(function (match) {
      result[fmt.status(match, now)] += 1;
    });
    return result;
  }

  function searchText(match) {
    return (
      match.title +
      " " +
      match.leagueName +
      " " +
      match.leagueId +
      " " +
      (match.teams.home ? match.teams.home.name : "") +
      " " +
      (match.teams.away ? match.teams.away.name : "")
    ).toLowerCase();
  }

  function visibleList() {
    var now = Date.now();
    var query = state.query.toLowerCase();
    var rows = baseList(now).filter(function (match) {
      var current = fmt.status(match, now);
      if (state.filter !== "all" && current !== state.filter) return false;
      if (query && searchText(match).indexOf(query) === -1) return false;
      return true;
    });

    rows.sort(function (a, b) {
      return a.startTime - b.startTime;
    });

    return rows;
  }

  function syncControls() {
    filterBtns.forEach(function (button) {
      var active = button.getAttribute("data-filter") === state.filter;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function render() {
    var all = counts(baseList());
    Object.keys(all).forEach(function (key) {
      if (countEls[key]) countEls[key].textContent = all[key];
    });

    syncControls();

    var rows = visibleList();

    if (!rows.length) {
      var scope = league ? league.label + " " : "";
      if (state.query) {
        ui.empty(content, "No matches found", "Nothing matches \u201C" + state.query + "\u201D. Try a different team or league.");
      } else if (state.filter === "live") {
        ui.empty(content, "Nothing live right now", "No " + scope + "events are live at the moment. Check the Upcoming tab.");
      } else if (state.filter === "finished") {
        ui.empty(content, "No recent finals", "Finished events from the last three hours appear here.");
      } else if (league) {
        ui.empty(
          content,
          "No " + league.label + " events right now",
          "There are no " + league.label + " events in the next few hours. Check back closer to game time."
        );
      } else {
        ui.empty(content, "No matches right now", "There are no live or upcoming events in this window. Check back later.");
      }
      return;
    }

    ui.renderCards(content, rows, { league: league, root: root });
  }

  function load(force) {
    if (state.busy) return;
    state.busy = true;

    if (!state.loaded) {
      ui.skeleton(content);
    }

    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.classList.add("is-busy");
    }

    global.MSApi.getMatches({ force: !!force })
      .then(function (result) {
        state.matches = result.matches;
        state.savedAt = result.savedAt;
        state.loaded = true;
        state.busy = false;

        if (refreshBtn) {
          refreshBtn.disabled = false;
          refreshBtn.classList.remove("is-busy");
        }

        if (updatedEl) {
          updatedEl.textContent = fmt.updatedLabel(result.savedAt) + (result.stale ? " \u00B7 offline copy" : "");
        }

        render();
      })
      .catch(function (error) {
        state.busy = false;

        if (refreshBtn) {
          refreshBtn.disabled = false;
          refreshBtn.classList.remove("is-busy");
        }

        if (updatedEl) updatedEl.textContent = "";

        var message =
          error && error.name === "AbortError"
            ? "The schedule feed took too long to respond. Check your connection and try again."
            : "The schedule feed could not be reached. Check your connection and try again.";

        ui.error(content, message, function () {
          load(true);
        });
      });
  }

  function setFilter(filter) {
    if (state.filter === filter) return;
    state.filter = filter;
    writeUrlState();
    render();
  }

  filterBtns.forEach(function (button) {
    button.addEventListener("click", function () {
      setFilter(button.getAttribute("data-filter"));
    });
  });

  if (search) {
    var timer = null;
    search.addEventListener("input", function () {
      global.clearTimeout(timer);
      timer = global.setTimeout(function () {
        state.query = search.value.trim();
        writeUrlState();
        if (state.loaded) render();
      }, 150);
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      load(true);
    });
  }

  global.setInterval(function () {
    if (document.visibilityState === "visible") load(false);
  }, cfg.refreshMs);

  global.setInterval(function () {
    if (state.loaded && document.visibilityState === "visible") render();
  }, 30000);

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && state.loaded && Date.now() - state.savedAt > cfg.cacheTtl) {
      load(false);
    }
  });

  readUrlState();
  load(false);
})(window);
