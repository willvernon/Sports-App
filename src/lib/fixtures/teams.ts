import type { LeagueId } from "../types";

export interface FixtureTeam {
  id: string;
  location: string;
  name: string;
  abbreviation: string;
  color: string;
}

/**
 * A representative slice of each league — enough distinct teams to build a
 * believable slate without shipping a full franchise database. Colours are the
 * real primary team colours so the UI's accent treatment looks right.
 */
export const FIXTURE_TEAMS: Record<LeagueId, FixtureTeam[]> = {
  nfl: [
    { id: "12", location: "Kansas City", name: "Chiefs", abbreviation: "KC", color: "#e31837" },
    { id: "2", location: "Buffalo", name: "Bills", abbreviation: "BUF", color: "#00338d" },
    { id: "21", location: "Philadelphia", name: "Eagles", abbreviation: "PHI", color: "#004c54" },
    { id: "27", location: "San Francisco", name: "49ers", abbreviation: "SF", color: "#aa0000" },
    { id: "3", location: "Baltimore", name: "Ravens", abbreviation: "BAL", color: "#241773" },
    { id: "6", location: "Dallas", name: "Cowboys", abbreviation: "DAL", color: "#041e42" },
    { id: "9", location: "Green Bay", name: "Packers", abbreviation: "GB", color: "#203731" },
    { id: "8", location: "Detroit", name: "Lions", abbreviation: "DET", color: "#0076b6" },
    { id: "13", location: "Las Vegas", name: "Raiders", abbreviation: "LV", color: "#000000" },
    { id: "19", location: "New York", name: "Giants", abbreviation: "NYG", color: "#0b2265" },
  ],
  nba: [
    { id: "13", location: "Los Angeles", name: "Lakers", abbreviation: "LAL", color: "#552583" },
    { id: "2", location: "Boston", name: "Celtics", abbreviation: "BOS", color: "#007a33" },
    { id: "9", location: "Golden State", name: "Warriors", abbreviation: "GSW", color: "#1d428a" },
    { id: "17", location: "Milwaukee", name: "Bucks", abbreviation: "MIL", color: "#00471b" },
    { id: "7", location: "Denver", name: "Nuggets", abbreviation: "DEN", color: "#0e2240" },
    { id: "25", location: "Oklahoma City", name: "Thunder", abbreviation: "OKC", color: "#007ac1" },
    { id: "18", location: "New York", name: "Knicks", abbreviation: "NYK", color: "#006bb6" },
    { id: "20", location: "Philadelphia", name: "76ers", abbreviation: "PHI", color: "#006bb6" },
    { id: "5", location: "Cleveland", name: "Cavaliers", abbreviation: "CLE", color: "#860038" },
    { id: "6", location: "Dallas", name: "Mavericks", abbreviation: "DAL", color: "#00538c" },
  ],
  wnba: [
    { id: "9", location: "Las Vegas", name: "Aces", abbreviation: "LV", color: "#a7a8aa" },
    { id: "5", location: "New York", name: "Liberty", abbreviation: "NY", color: "#86cebc" },
    { id: "6", location: "Indiana", name: "Fever", abbreviation: "IND", color: "#e03a3e" },
    { id: "3", location: "Connecticut", name: "Sun", abbreviation: "CONN", color: "#f05023" },
    { id: "16", location: "Seattle", name: "Storm", abbreviation: "SEA", color: "#2c5235" },
    { id: "8", location: "Minnesota", name: "Lynx", abbreviation: "MIN", color: "#236192" },
    { id: "19", location: "Phoenix", name: "Mercury", abbreviation: "PHX", color: "#3c286e" },
    { id: "14", location: "Dallas", name: "Wings", abbreviation: "DAL", color: "#0c2340" },
  ],
  mlb: [
    { id: "10", location: "New York", name: "Yankees", abbreviation: "NYY", color: "#003087" },
    { id: "19", location: "Los Angeles", name: "Dodgers", abbreviation: "LAD", color: "#005a9c" },
    { id: "2", location: "Atlanta", name: "Braves", abbreviation: "ATL", color: "#ce1141" },
    { id: "4", location: "Baltimore", name: "Orioles", abbreviation: "BAL", color: "#df4601" },
    { id: "16", location: "Houston", name: "Astros", abbreviation: "HOU", color: "#002d62" },
    { id: "23", location: "Philadelphia", name: "Phillies", abbreviation: "PHI", color: "#e81828" },
    { id: "3", location: "Boston", name: "Red Sox", abbreviation: "BOS", color: "#bd3039" },
    { id: "6", location: "Chicago", name: "Cubs", abbreviation: "CHC", color: "#0e3386" },
    { id: "27", location: "San Diego", name: "Padres", abbreviation: "SD", color: "#2f241d" },
    { id: "9", location: "Cleveland", name: "Guardians", abbreviation: "CLE", color: "#00385d" },
  ],
  nhl: [
    { id: "14", location: "Florida", name: "Panthers", abbreviation: "FLA", color: "#c8102e" },
    { id: "10", location: "Edmonton", name: "Oilers", abbreviation: "EDM", color: "#ff4c00" },
    { id: "5", location: "Colorado", name: "Avalanche", abbreviation: "COL", color: "#6f263d" },
    { id: "3", location: "Boston", name: "Bruins", abbreviation: "BOS", color: "#fcb514" },
    { id: "27", location: "Vegas", name: "Golden Knights", abbreviation: "VGK", color: "#b4975a" },
    { id: "21", location: "New York", name: "Rangers", abbreviation: "NYR", color: "#0038a8" },
    { id: "28", location: "Toronto", name: "Maple Leafs", abbreviation: "TOR", color: "#00205b" },
    { id: "8", location: "Dallas", name: "Stars", abbreviation: "DAL", color: "#006847" },
  ],
  ncaaf: [
    { id: "333", location: "Alabama", name: "Crimson Tide", abbreviation: "ALA", color: "#9e1b32" },
    { id: "61", location: "Georgia", name: "Bulldogs", abbreviation: "UGA", color: "#ba0c2f" },
    { id: "194", location: "Ohio State", name: "Buckeyes", abbreviation: "OSU", color: "#bb0000" },
    { id: "130", location: "Michigan", name: "Wolverines", abbreviation: "MICH", color: "#00274c" },
    { id: "99", location: "LSU", name: "Tigers", abbreviation: "LSU", color: "#461d7c" },
    { id: "251", location: "Texas", name: "Longhorns", abbreviation: "TEX", color: "#bf5700" },
    { id: "2390", location: "Miami", name: "Hurricanes", abbreviation: "MIA", color: "#f47321" },
    { id: "228", location: "Clemson", name: "Tigers", abbreviation: "CLEM", color: "#f56600" },
  ],
  ncaab: [
    { id: "150", location: "Duke", name: "Blue Devils", abbreviation: "DUKE", color: "#003087" },
    { id: "153", location: "North Carolina", name: "Tar Heels", abbreviation: "UNC", color: "#7bafd4" },
    { id: "2305", location: "Kansas", name: "Jayhawks", abbreviation: "KU", color: "#0051ba" },
    { id: "96", location: "Kentucky", name: "Wildcats", abbreviation: "UK", color: "#0033a0" },
    { id: "2250", location: "Gonzaga", name: "Bulldogs", abbreviation: "GONZ", color: "#041e42" },
    { id: "127", location: "Michigan State", name: "Spartans", abbreviation: "MSU", color: "#18453b" },
    { id: "26", location: "UCLA", name: "Bruins", abbreviation: "UCLA", color: "#2d68c4" },
    { id: "2752", location: "Houston", name: "Cougars", abbreviation: "HOU", color: "#c8102e" },
  ],
  pga: [],
  epl: [
    { id: "359", location: "Arsenal", name: "Arsenal", abbreviation: "ARS", color: "#ef0107" },
    { id: "382", location: "Manchester City", name: "Man City", abbreviation: "MCI", color: "#6cabdd" },
    { id: "364", location: "Liverpool", name: "Liverpool", abbreviation: "LIV", color: "#c8102e" },
    { id: "363", location: "Chelsea", name: "Chelsea", abbreviation: "CHE", color: "#034694" },
    { id: "360", location: "Manchester United", name: "Man United", abbreviation: "MUN", color: "#da291c" },
    { id: "367", location: "Tottenham", name: "Spurs", abbreviation: "TOT", color: "#132257" },
    { id: "362", location: "Aston Villa", name: "Aston Villa", abbreviation: "AVL", color: "#95bfe5" },
    { id: "371", location: "Newcastle", name: "Newcastle", abbreviation: "NEW", color: "#241f20" },
  ],
  ucl: [
    { id: "86", location: "Real Madrid", name: "Real Madrid", abbreviation: "RMA", color: "#febe10" },
    { id: "83", location: "Barcelona", name: "Barcelona", abbreviation: "BAR", color: "#a50044" },
    { id: "132", location: "Bayern Munich", name: "Bayern", abbreviation: "BAY", color: "#dc052d" },
    { id: "160", location: "Paris", name: "PSG", abbreviation: "PSG", color: "#004170" },
    { id: "382", location: "Manchester City", name: "Man City", abbreviation: "MCI", color: "#6cabdd" },
    { id: "110", location: "Inter", name: "Inter Milan", abbreviation: "INT", color: "#0068a8" },
  ],
  mls: [
    { id: "20232", location: "Inter Miami", name: "Inter Miami", abbreviation: "MIA", color: "#f7b5cd" },
    { id: "187", location: "LA Galaxy", name: "LA Galaxy", abbreviation: "LA", color: "#00245d" },
    { id: "18966", location: "LAFC", name: "LAFC", abbreviation: "LAFC", color: "#c39e6d" },
    { id: "190", location: "Seattle", name: "Sounders FC", abbreviation: "SEA", color: "#5d9732" },
    { id: "9678", location: "Atlanta", name: "Atlanta United", abbreviation: "ATL", color: "#80000a" },
    { id: "182", location: "Columbus", name: "Crew", abbreviation: "CLB", color: "#fff200" },
  ],
};

/** Real PGA Tour names make the golf leaderboard read as genuine. */
export const FIXTURE_GOLFERS = [
  "Scottie Scheffler",
  "Rory McIlroy",
  "Xander Schauffele",
  "Collin Morikawa",
  "Ludvig Åberg",
  "Wyndham Clark",
  "Viktor Hovland",
  "Patrick Cantlay",
  "Hideki Matsuyama",
  "Justin Thomas",
  "Tommy Fleetwood",
  "Jordan Spieth",
  "Max Homa",
  "Sahith Theegala",
  "Russell Henley",
  "Tony Finau",
  "Sungjae Im",
  "Brian Harman",
  "Shane Lowry",
  "Cameron Young",
];

export const FIXTURE_COURSES = [
  { name: "TPC Sawgrass", event: "THE PLAYERS Championship", purse: "$25.0M" },
  { name: "Augusta National", event: "Masters Tournament", purse: "$20.0M" },
  { name: "Pebble Beach Golf Links", event: "AT&T Pebble Beach Pro-Am", purse: "$9.0M" },
  { name: "Bay Hill Club & Lodge", event: "Arnold Palmer Invitational", purse: "$20.0M" },
];
