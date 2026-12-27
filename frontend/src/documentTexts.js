// Texts for the state of a document and for problems with a file. The codes come from documents.py.

export const STATES = {
  new: { de: "Noch nicht gelesen", en: "Not read yet" },
  waiting: { de: "Wartet", en: "Waiting" },
  reading: { de: "Wird gelesen", en: "Reading" },
  comparing: { de: "Wird verglichen", en: "Comparing" },
  failed: { de: "Hat nicht geklappt", en: "Did not work" },
};

export const PROBLEMS = {
  wrong_type: { de: "Dieses Format kann die KI nicht lesen.", en: "The AI cannot read this format." },
  exists: {
    de: "Diesen Namen gibt es schon, vielleicht von einem Kollegen. Ist es eine neue Version? Geben Sie ihr einen neuen Namen, dann wird die alte historisch.",
    en: "This name already exists, maybe from a colleague. Is it a new version? Give it a new name, then the old one becomes historical.",
  },
  no_text: {
    de: "Darin ist kein Text. Vielleicht ist es ein Scan oder ein Bild.",
    en: "There is no text in it. Maybe it is a scan or a picture.",
  },
  broken: {
    de: "Die Datei lässt sich nicht öffnen. Vielleicht ist sie kaputt oder hat ein Passwort.",
    en: "The file cannot be opened. Maybe it is damaged or has a password.",
  },
  too_big: { de: "Die Datei ist größer als 10 MB.", en: "The file is bigger than 10 MB." },
  too_long: {
    de: "Der Text ist zu lang. Bitte teilen Sie die Datei, zum Beispiel nach Kapiteln.",
    en: "The text is too long. Please split the file, for example by chapters.",
  },
  bad_name: { de: "Bitte geben Sie der Datei einen kürzeren, einfachen Namen.", en: "Please give the file a shorter, simple name." },
  busy: { de: "Die Datei wird gerade benutzt. Bitte gleich noch einmal versuchen.", en: "The file is being used. Please try again in a moment." },
  offline: { de: "Die App läuft nicht. Starten Sie KnowledgeKeeper noch einmal.", en: "The app is not running. Start KnowledgeKeeper again." },
};
