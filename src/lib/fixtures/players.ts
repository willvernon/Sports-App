import type { LeagueId } from "../types";

export interface FixturePlayer {
  id: string;
  name: string;
  position: string;
  jersey: string;
  teamAbbr: string;
}

/**
 * Star players keyed by team abbreviation so leaders, box scores and search all
 * agree with each other. Small on purpose — the generator fills gaps with
 * synthesised names when a team here has no entry.
 */
export const FIXTURE_PLAYERS: Record<LeagueId, FixturePlayer[]> = {
  nfl: [
    { id: "3139477", name: "Patrick Mahomes", position: "QB", jersey: "15", teamAbbr: "KC" },
    { id: "4241389", name: "Travis Kelce", position: "TE", jersey: "87", teamAbbr: "KC" },
    { id: "3918298", name: "Josh Allen", position: "QB", jersey: "17", teamAbbr: "BUF" },
    { id: "4362628", name: "James Cook", position: "RB", jersey: "4", teamAbbr: "BUF" },
    { id: "4040715", name: "Jalen Hurts", position: "QB", jersey: "1", teamAbbr: "PHI" },
    { id: "4362887", name: "A.J. Brown", position: "WR", jersey: "11", teamAbbr: "PHI" },
    { id: "3294320", name: "Brock Purdy", position: "QB", jersey: "13", teamAbbr: "SF" },
    { id: "3116385", name: "Christian McCaffrey", position: "RB", jersey: "23", teamAbbr: "SF" },
    { id: "3916387", name: "Lamar Jackson", position: "QB", jersey: "8", teamAbbr: "BAL" },
    { id: "3043078", name: "Dak Prescott", position: "QB", jersey: "4", teamAbbr: "DAL" },
    { id: "4038941", name: "Jordan Love", position: "QB", jersey: "10", teamAbbr: "GB" },
    { id: "3122840", name: "Jared Goff", position: "QB", jersey: "16", teamAbbr: "DET" },
  ],
  nba: [
    { id: "1966", name: "LeBron James", position: "SF", jersey: "23", teamAbbr: "LAL" },
    { id: "3136776", name: "Anthony Davis", position: "PF", jersey: "3", teamAbbr: "LAL" },
    { id: "4065648", name: "Jayson Tatum", position: "SF", jersey: "0", teamAbbr: "BOS" },
    { id: "3917376", name: "Jaylen Brown", position: "SG", jersey: "7", teamAbbr: "BOS" },
    { id: "3975", name: "Stephen Curry", position: "PG", jersey: "30", teamAbbr: "GSW" },
    { id: "3032977", name: "Giannis Antetokounmpo", position: "PF", jersey: "34", teamAbbr: "MIL" },
    { id: "3112335", name: "Nikola Jokic", position: "C", jersey: "15", teamAbbr: "DEN" },
    { id: "4278073", name: "Shai Gilgeous-Alexander", position: "PG", jersey: "2", teamAbbr: "OKC" },
    { id: "4396993", name: "Jalen Brunson", position: "PG", jersey: "11", teamAbbr: "NYK" },
    { id: "3059318", name: "Joel Embiid", position: "C", jersey: "21", teamAbbr: "PHI" },
    { id: "4066261", name: "Donovan Mitchell", position: "SG", jersey: "45", teamAbbr: "CLE" },
    { id: "4066648", name: "Luka Doncic", position: "PG", jersey: "77", teamAbbr: "DAL" },
  ],
  wnba: [
    { id: "3149391", name: "A'ja Wilson", position: "F", jersey: "22", teamAbbr: "LV" },
    { id: "2529205", name: "Kelsey Plum", position: "G", jersey: "10", teamAbbr: "LV" },
    { id: "3058901", name: "Breanna Stewart", position: "F", jersey: "30", teamAbbr: "NY" },
    { id: "2987869", name: "Sabrina Ionescu", position: "G", jersey: "20", teamAbbr: "NY" },
    { id: "4433403", name: "Caitlin Clark", position: "G", jersey: "22", teamAbbr: "IND" },
    { id: "4066533", name: "Aliyah Boston", position: "F", jersey: "7", teamAbbr: "IND" },
    { id: "2491205", name: "Alyssa Thomas", position: "F", jersey: "25", teamAbbr: "CONN" },
    { id: "2529140", name: "Jewell Loyd", position: "G", jersey: "24", teamAbbr: "SEA" },
    { id: "3913881", name: "Napheesa Collier", position: "F", jersey: "24", teamAbbr: "MIN" },
  ],
  mlb: [
    { id: "33192", name: "Aaron Judge", position: "RF", jersey: "99", teamAbbr: "NYY" },
    { id: "39832", name: "Gerrit Cole", position: "SP", jersey: "45", teamAbbr: "NYY" },
    { id: "39832111", name: "Shohei Ohtani", position: "DH", jersey: "17", teamAbbr: "LAD" },
    { id: "31668", name: "Mookie Betts", position: "SS", jersey: "50", teamAbbr: "LAD" },
    { id: "32129", name: "Ronald Acuña Jr.", position: "RF", jersey: "13", teamAbbr: "ATL" },
    { id: "41307", name: "Gunnar Henderson", position: "SS", jersey: "2", teamAbbr: "BAL" },
    { id: "33653", name: "Jose Altuve", position: "2B", jersey: "27", teamAbbr: "HOU" },
    { id: "31735", name: "Bryce Harper", position: "1B", jersey: "3", teamAbbr: "PHI" },
    { id: "35983", name: "Rafael Devers", position: "3B", jersey: "11", teamAbbr: "BOS" },
  ],
  nhl: [
    { id: "3899938", name: "Matthew Tkachuk", position: "LW", jersey: "19", teamAbbr: "FLA" },
    { id: "3114727", name: "Connor McDavid", position: "C", jersey: "97", teamAbbr: "EDM" },
    { id: "3942068", name: "Leon Draisaitl", position: "C", jersey: "29", teamAbbr: "EDM" },
    { id: "3041999", name: "Nathan MacKinnon", position: "C", jersey: "29", teamAbbr: "COL" },
    { id: "3024816", name: "David Pastrnak", position: "RW", jersey: "88", teamAbbr: "BOS" },
    { id: "3096237", name: "Jack Eichel", position: "C", jersey: "9", teamAbbr: "VGK" },
    { id: "3900209", name: "Artemi Panarin", position: "LW", jersey: "10", teamAbbr: "NYR" },
    { id: "3114736", name: "Auston Matthews", position: "C", jersey: "34", teamAbbr: "TOR" },
  ],
  ncaaf: [
    { id: "4685720", name: "Jalen Milroe", position: "QB", jersey: "4", teamAbbr: "ALA" },
    { id: "4429025", name: "Carson Beck", position: "QB", jersey: "15", teamAbbr: "UGA" },
    { id: "4432762", name: "Will Howard", position: "QB", jersey: "18", teamAbbr: "OSU" },
    { id: "4685284", name: "Quinn Ewers", position: "QB", jersey: "3", teamAbbr: "TEX" },
    { id: "4431452", name: "Cam Ward", position: "QB", jersey: "1", teamAbbr: "MIA" },
  ],
  ncaab: [
    { id: "4683750", name: "Cooper Flagg", position: "F", jersey: "2", teamAbbr: "DUKE" },
    { id: "4432817", name: "RJ Davis", position: "G", jersey: "4", teamAbbr: "UNC" },
    { id: "4433137", name: "Hunter Dickinson", position: "C", jersey: "1", teamAbbr: "KU" },
    { id: "4592182", name: "L.J. Cryer", position: "G", jersey: "4", teamAbbr: "HOU" },
  ],
  pga: [],
  epl: [
    { id: "246175", name: "Bukayo Saka", position: "RW", jersey: "7", teamAbbr: "ARS" },
    { id: "180897", name: "Erling Haaland", position: "ST", jersey: "9", teamAbbr: "MCI" },
    { id: "213345", name: "Mohamed Salah", position: "RW", jersey: "11", teamAbbr: "LIV" },
    { id: "294237", name: "Cole Palmer", position: "AM", jersey: "20", teamAbbr: "CHE" },
    { id: "170691", name: "Son Heung-Min", position: "LW", jersey: "7", teamAbbr: "TOT" },
    { id: "185955", name: "Bruno Fernandes", position: "AM", jersey: "8", teamAbbr: "MUN" },
  ],
  ucl: [
    { id: "231738", name: "Jude Bellingham", position: "AM", jersey: "5", teamAbbr: "RMA" },
    { id: "236229", name: "Vinícius Júnior", position: "LW", jersey: "7", teamAbbr: "RMA" },
    { id: "295081", name: "Lamine Yamal", position: "RW", jersey: "19", teamAbbr: "BAR" },
    { id: "45843", name: "Harry Kane", position: "ST", jersey: "9", teamAbbr: "BAY" },
    { id: "180897", name: "Erling Haaland", position: "ST", jersey: "9", teamAbbr: "MCI" },
  ],
  mls: [
    { id: "45843111", name: "Lionel Messi", position: "RW", jersey: "10", teamAbbr: "MIA" },
    { id: "97182", name: "Luis Suárez", position: "ST", jersey: "9", teamAbbr: "MIA" },
    { id: "148910", name: "Denis Bouanga", position: "LW", jersey: "99", teamAbbr: "LAFC" },
    { id: "231539", name: "Riqui Puig", position: "CM", jersey: "6", teamAbbr: "LA" },
  ],
};
