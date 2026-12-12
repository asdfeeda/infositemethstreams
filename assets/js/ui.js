/* DOM rendering helpers — all upstream strings go through textContent. */
(function (global) {
  "use strict";

  var cfg = global.MS_CONFIG;
  var fmt = global.MSFormat;

  var CATEGORY_LOGOS = {
    "american-football": "nfl.png",
    "basketball": "nba.png",
    "football": "soccer.png",
    "baseball": "mlb.png",
    "hockey": "nhl.png",
    "motor-sports": "f1.png",
    "fight": "mmax.png"
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function logoFor(match, options) {
    var root = (options && options.root) || "";
    if (options && options.league && options.league.logo) {
      return root + cfg.imgPath + options.league.logo;
    }
    if (match.leagueLogo) return match.leagueLogo;
    return root + cfg.imgPath + (CATEGORY_LOGOS[match.category] || cfg.defaultLogo);
  }

  function fallbackLogo(match, options) {
    var root = (options && options.root) || "";
    return root + cfg.imgPath + (CATEGORY_LOGOS[match.category] || cfg.defaultLogo);
  }

  function leagueLabel(match, options) {
    if (options && options.league) return options.league.label;
    return match.leagueName || cfg.sportLabel(match) || "Other";
  }

  function statusNote(match, now) {
    var state = fmt.status(match, now);
    if (state === "live") {
      var live = el("span", "card-live", "LIVE");
      if (match.score && match.score.clock) live.textContent = "LIVE " + match.score.clock;
      return live;
    }
    if (state === "finished") {
      var text = "Final";
      if (fmt.hasScore(match)) text += " \u00B7 " + fmt.scoreLine(match);
      return el("span", "card-final", text);
    }
    return null;
  }

  function buildCard(match, options, now) {
    var link = el("a", "card schedule-card");
    link.href = cfg.watchUrl(match.id);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", "Watch " + match.title + " (opens in a new tab)");

    var left = el("div", "card-left");
    var img = el("img", "schedule-card-logo");
    img.src = logoFor(match, options);
    img.alt = leagueLabel(match, options) + " logo";
    img.loading = "lazy";
    img.addEventListener("error", function () {
      var fallback = fallbackLogo(match, options);
      if (img.getAttribute("src") !== fallback) {
        img.src = fallback;
      } else {
        img.style.visibility = "hidden";
      }
    });

    var content = el("div", "card-content");
    content.appendChild(el("div", "card-title", match.title));

    var sub = el("div", "card-subtitle");
    sub.appendChild(
      document.createTextNode(
        leagueLabel(match, options) + " \u00B7 " + fmt.timeWithZone(match.startTime)
      )
    );
    var note = statusNote(match, now);
    if (note) {
      sub.appendChild(document.createTextNode(" \u00B7 "));
      sub.appendChild(note);
    }
    content.appendChild(sub);

    left.appendChild(img);
    left.appendChild(content);
    link.appendChild(left);

    return link;
  }

  function groupByDay(matches) {
    var order = [];
    var groups = Object.create(null);

    matches.forEach(function (match) {
      var key = fmt.dayKey(match.startTime);
      if (!groups[key]) {
        groups[key] = { key: key, start: match.startTime, matches: [] };
        order.push(key);
      }
      groups[key].matches.push(match);
    });

    order.sort();

    return order.map(function (key) {
      groups[key].matches.sort(function (a, b) {
        return a.startTime - b.startTime;
      });
      return groups[key];
    });
  }

  global.MSUI = {
    el: el,

    skeleton: function (container) {
      container.replaceChildren();
      var wrap = el("div", "schedule-skeleton");
      wrap.appendChild(el("div", "sk-date"));

      for (var i = 0; i < 6; i++) {
        var card = el("div", "card schedule-card sk-card");
        var left = el("div", "card-left");
        left.appendChild(el("span", "sk-logo"));

        var content = el("div", "card-content");
        content.appendChild(el("span", "sk-line sk-title"));
        content.appendChild(el("span", "sk-line sk-sub"));
        left.appendChild(content);
        card.appendChild(left);
        wrap.appendChild(card);
      }

      container.appendChild(wrap);
    },

    renderCards: function (container, matches, options) {
      options = options || {};
      var now = Date.now();
      var fragment = document.createDocumentFragment();

      groupByDay(matches).forEach(function (group) {
        var day = el("section", "schedule-day");
        day.appendChild(el("h2", "custom-date-heading", fmt.dayLong(group.start)));

        group.matches.forEach(function (match) {
          day.appendChild(buildCard(match, options, now));
        });

        fragment.appendChild(day);
      });

      container.replaceChildren();
      container.appendChild(fragment);
    },

    empty: function (container, title, message) {
      var card = el("div", "state-card");
      card.appendChild(el("div", "state-icon", "\u23F1"));
      card.appendChild(el("h2", "state-title", title));
      card.appendChild(el("p", "state-text", message));
      container.replaceChildren();
      container.appendChild(card);
    },

    error: function (container, message, onRetry) {
      var card = el("div", "state-card state-error");
      card.appendChild(el("div", "state-icon", "\u26A0"));
      card.appendChild(el("h2", "state-title", "Could not load the schedule"));
      card.appendChild(el("p", "state-text", message));

      if (typeof onRetry === "function") {
        var button = el("button", "state-retry", "Try again");
        button.type = "button";
        button.addEventListener("click", onRetry);
        card.appendChild(button);
      }

      container.replaceChildren();
      container.appendChild(card);
    }
  };
})(window);
