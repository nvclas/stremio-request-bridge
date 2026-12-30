// Texts shown inside the Stremio stream list. Stremio truncates long lines, so keep the first words informative.
const background = 'Das läuft im Hintergrund, du kannst solange etwas anderes schauen.';
const patience = 'Das kann ein paar Minuten dauern.';
const later = 'Sobald es eine gibt, wird sie automatisch geholt. Anklicken, um noch einmal zu suchen.';

export const texts = {
  action: '⬇ Jetzt holen',
  movieDetail: `Anklicken, um diesen Film anzufordern. ${background}`,
  seasonDetail: (n) => `Anklicken, um die ganze Staffel ${n} anzufordern. ${background}`,
  episodeDetail: (n) => `Anklicken, um die ganze Staffel mit Folge ${n} anzufordern. ${background}`,
  requested: '⏳ Angefordert',
  requestedMovie: `Ist angefordert, eine passende Version wird gesucht. ${patience}`,
  requestedSeason: (n) => `Staffel ${n} ist angefordert, eine passende Version wird gesucht. ${patience}`,
  downloading: (pct) => `⏳ Wird geladen: ${pct} %`,
  downloadingMovie: (pct) => `Der Film ist zu ${pct} % geladen.`,
  downloadingSeason: (n, pct) => `Staffel ${n} ist zu ${pct} % geladen.`,
  doneHint: 'Danach den Titel neu öffnen und abspielen.',
  notFound: '⚠ Noch nichts gefunden',
  notFoundMovie: `Noch keine passende Version gefunden. ${later}`,
  notFoundSeason: (n) => `Noch keine passende Version von Staffel ${n} gefunden. ${later}`,
  remove: '🗑 Vom Server löschen',
  removeMovie: 'Schritt 1 von 2. Noch wird nichts gelöscht: Wähle danach unten „Löschen bestätigen“.',
  removeSeason: (n) => `Schritt 1 von 2 für Staffel ${n}. Noch wird nichts gelöscht: Wähle danach unten „Löschen bestätigen“.`,
  confirmRemove: '⚠ Löschen bestätigen (Schritt 2)',
  confirmRemoveMovie: 'Schritt 2 von 2. Geht nur bis eine Minute nach Schritt 1 und löscht die Datei endgültig vom Server.',
  confirmRemoveSeason: (n) => `Schritt 2 von 2. Geht nur bis eine Minute nach Schritt 1 und löscht Staffel ${n} endgültig vom Server.`,
};
