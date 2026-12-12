/* MethStreams schedule — shared configuration */
(function (global) {
  "use strict";

  var CATEGORY_LABELS = {
    "american-football": "American Football",
    "basketball": "Basketball",
    "football": "Soccer",
    "baseball": "Baseball",
    "hockey": "Hockey",
    "motor-sports": "Motorsport",
    "fight": "Fight Sports",
    "tennis": "Tennis",
    "rugby": "Rugby",
    "golf": "Golf",
    "afl": "AFL",
    "cricket": "Cricket",
    "billiards": "Billiards",
    "darts": "Darts",
    "other": "Other"
  };

  function has(match, text) {
    return (match.leagueName + " " + match.title + " " + match.leagueId).toLowerCase().indexOf(text) !== -1;
  }

  var LEAGUES = {
    nfl: {
      label: "NFL",
      title: "NFL Schedule",
      logo: "nfl.png",
      sport: "American Football",
      filter: function (m) {
        return m.leagueId === "nfl" || (m.category === "american-football" && m.leagueId !== "college-football" && has(m, "nfl"));
      }
    },
    nba: {
      label: "NBA",
      title: "NBA Schedule",
      logo: "nba.png",
      sport: "Basketball",
      filter: function (m) {
        return m.leagueId === "nba" || (m.category === "basketball" && has(m, "nba"));
      }
    },
    mlb: {
      label: "MLB",
      title: "MLB Schedule",
      logo: "mlb.png",
      sport: "Baseball",
      filter: function (m) {
        return m.leagueId === "mlb" || m.category === "baseball";
      }
    },
    nhl: {
      label: "NHL",
      title: "NHL Schedule",
      logo: "nhl.png",
      sport: "Hockey",
      filter: function (m) {
        return m.leagueId === "nhl" || m.category === "hockey";
      }
    },
    mma: {
      label: "MMA",
      title: "MMA & UFC Schedule",
      logo: "mmax.png",
      sport: "Fight Sports",
      filter: function (m) {
        if (m.category !== "fight") return false;
        return !(/boxing|wwe|aew|wrestling/i.test(m.leagueName + " " + m.title));
      }
    },
    boxing: {
      label: "Boxing",
      title: "Boxing Schedule",
      logo: "3aqk6js.webp",
      sport: "Boxing",
      filter: function (m) {
        return m.leagueId === "boxing" || /boxing/i.test(m.leagueName + " " + m.title);
      }
    },
    ncaa: {
      label: "NCAA",
      title: "NCAA Football Schedule",
      logo: "698.png",
      sport: "College Football",
      filter: function (m) {
        if (m.leagueId === "college-football") return true;
        return m.category === "american-football" && m.leagueId !== "nfl" && !has(m, "nfl");
      }
    },
    ncaab: {
      label: "NCAAB",
      title: "NCAA Basketball Schedule",
      logo: "ncaab.png",
      sport: "College Basketball",
      filter: function (m) {
        return m.leagueId === "college-basketball" || /college basketball|ncaab|ncaa/i.test(m.leagueName + " " + m.title);
      }
    },
    wwe: {
      label: "WWE",
      title: "WWE Schedule",
      logo: "wwe.png",
      sport: "Wrestling",
      filter: function (m) {
        return m.leagueId === "wwe" || /\bwwe\b|\bsmackdown\b|\braw\b|\bnxt\b/i.test(m.leagueName + " " + m.title);
      }
    },
    wnba: {
      label: "WNBA",
      title: "WNBA Schedule",
      logo: "wnba.png",
      sport: "Basketball",
      filter: function (m) {
        return m.leagueId === "wnba" || /wnba/i.test(m.leagueName + " " + m.title);
      }
    },
    f1: {
      label: "F1",
      title: "Formula 1 & Motorsport Schedule",
      logo: "f1.png",
      sport: "Motorsport",
      filter: function (m) {
        if (m.category === "motor-sports") return true;
        return ["f1", "formula-1", "formula-one", "motogp", "nascar", "indycar"].indexOf(m.leagueId) !== -1;
      }
    },
    soccer: {
      label: "Soccer",
      title: "Soccer Schedule",
      logo: "soccer.png",
      sport: "Soccer",
      filter: function (m) {
        return m.category === "football";
      }
    }
  };

  global.MS_CONFIG = {
    apiUrl: "https://reedstreams.pk/api/matches/all",
    apiFallbackUrl: "https://reedstreams.st/api/matches/all",
    apiOrigin: "https://reedstreams.pk",
    apiFallbackOrigin: "https://reedstreams.st",
    cacheKey: "ms:matches:v2",
    cacheTtl: 60 * 1000,
    requestTimeout: 8000,
    finishedGraceMs: 3 * 60 * 60 * 1000,
    refreshMs: 60 * 1000,
    imgPath: "dq-content/themes/themes1/img/",
    defaultLogo: "soccer.png",
    siteName: "MethStreams",
    categoryLabels: CATEGORY_LABELS,
    leagues: LEAGUES,
    categoryLabel: function (category) {
      return CATEGORY_LABELS[category] || (category ? category.replace(/-/g, " ") : "Other");
    },
    sportLabel: function (match) {
      if (match.category === "other" && match.leagueId === "darts") return "Darts";
      return this.categoryLabel(match.category);
    },
    watchUrl: function (id) {
      return "https://raaj648.github.io/streampage2sportsurge/?id=" + encodeURIComponent(id);
    }
  };
})(window);
