// Example data, so that we can build the pages without the backend.
// In step 3 this data comes from api.py and this file gets smaller.
// { de, en } means: this text exists in German and in English.

const LAST_DAY = new Date(2027, 0, 31); // Karin's last working day: 31 January 2027
const DAYS_LEFT = Math.max(0, Math.ceil((LAST_DAY - new Date()) / (1000 * 60 * 60 * 24)));

export const users = [
  {
    id: 1,
    name: "Karin Vogel",
    greeting: { de: "Guten Tag, Frau Vogel", en: "Hello, Mrs Vogel" },
    initials: "KV",
    role: { de: `Schichtleiterin, geht in ${DAYS_LEFT} Tagen in Rente`, en: `Shift leader, retires in ${DAYS_LEFT} days` },
    interview: {
      text: { de: `Ihr letzter Arbeitstag ist in ${DAYS_LEFT} Tagen.`, en: `Your last working day is in ${DAYS_LEFT} days.` },
      questions: [
        {
          question: { de: "Woran erkennen Sie, dass Roggenbrot fertig ist?", en: "How do you know that rye bread is done?" },
          why: {
            de: "In Ihren Notizen steht: „Rye bread I do by feel.“ Damit kann jemand Neues noch nicht backen.",
            en: "Your notes say: “Rye bread I do by feel.” Somebody new cannot bake with that yet.",
          },
          example: { de: "Man sieht es einfach.", en: "You just see it." },
          followUp: {
            de: "Was sehen Sie genau? Stellen Sie sich vor, ich stehe zum ersten Mal am Ofen.",
            en: "What exactly do you see? Imagine it is my first day at the oven.",
          },
          followUpExample: {
            de: "Die Kruste ist dunkelbraun. Und wenn man unten klopft, klingt es hohl.",
            en: "The crust is dark brown. And if you tap the bottom, it sounds hollow.",
          },
          facts: [
            {
              de: "Roggenbrot ist fertig, wenn die Kruste dunkelbraun ist und der Boden beim Klopfen hohl klingt.",
              en: "Rye bread is done when the crust is dark brown and the bottom sounds hollow when you tap it.",
            },
          ],
        },
        {
          question: {
            de: "Kurz bevor das Band rutscht, hören Sie ein Geräusch. Was machen Sie dann?",
            en: "Shortly before the belt slips, you hear a noise. What do you do then?",
          },
          why: {
            de: "In Ihren Notizen steht nur „the usual adjustment“. Niemand sonst weiß, was das ist.",
            en: "Your notes only say “the usual adjustment”. Nobody else knows what that is.",
          },
          example: { de: "Es quietscht. Dann ziehe ich die Schraube nach.", en: "It squeaks. Then I tighten the screw." },
          followUp: {
            de: "Welche Schraube ist das, und muss das Band dafür stehen?",
            en: "Which screw is it, and does the belt have to stand still?",
          },
          followUpExample: {
            de: "Ja, immer zuerst das Band stoppen. Dann die linke Schraube vorne, eine Vierteldrehung.",
            en: "Yes, always stop the belt first. Then the left screw at the front, a quarter turn.",
          },
          facts: [
            { de: "Wenn das Band quietscht, rutscht es bald.", en: "If the belt squeaks, it will slip soon." },
            { de: "Vor dem Nachstellen immer zuerst das Band stoppen.", en: "Always stop the belt before you adjust it." },
            {
              de: "Danach die linke Schraube vorne eine Vierteldrehung nachziehen.",
              en: "Then tighten the left screw at the front by a quarter turn.",
            },
          ],
        },
        {
          question: {
            de: "Warum soll man vor der großen Hotelbestellung zuerst mit Tom sprechen?",
            en: "Why should people talk to Tom before the big hotel order?",
          },
          why: {
            de: "In Ihrer E-Mail steht: „He knows why.“ Der Grund steht in keinem Dokument.",
            en: "Your email says: “He knows why.” The reason is in no document.",
          },
          example: {
            de: "Tom weiß, wie viele Teigmaschinen am Samstag frei sind.",
            en: "Tom knows how many dough machines are free on Saturday.",
          },
          facts: [
            {
              de: "Vor der Hotelbestellung am Samstag Tom fragen, wie viele Teigmaschinen frei sind.",
              en: "Before the hotel order on Saturday, ask Tom how many dough machines are free.",
            },
          ],
        },
      ],
    },
    // Best quiz results so far, one number for each module (1 = everything right)
    learning: { level: "expert", results: { beginner: [1, 1, 1, 1], advanced: [1, 1, 1, 1], expert: [1, 1, 1, 1] } },
    history: [
      {
        id: "a",
        question: { de: "Reinigung zweimal pro Woche?", en: "Cleaning twice a week?" },
        info: { de: "Interview, 18. Dezember", en: "Interview, 18 December" },
        status: "open",
      },
    ],
  },
  {
    id: 2,
    name: "Jonas Berg",
    greeting: { de: "Guten Tag, Herr Berg", en: "Hello, Mr Berg" },
    initials: "JB",
    role: { de: "Neu im Team", en: "New in the team" },
    interview: {
      text: {
        de: "Wissen Sie etwas, das nirgends steht? Die KI fragt, Sie erzählen.",
        en: "Do you know something that is written nowhere? The AI asks, you tell.",
      },
      questions: [
        {
          question: { de: "Was geht schief, wenn Sie im Urlaub sind?", en: "What goes wrong when you are on holiday?" },
          why: {
            de: "Dazu steht in keinem Dokument etwas. Solches Wissen geht verloren, wenn niemand danach fragt.",
            en: "No document says anything about this. Such knowledge gets lost if nobody asks.",
          },
          example: {
            de: "Niemand schaut nach, ob noch genug Backpapier da ist.",
            en: "Nobody checks if there is enough baking paper left.",
          },
          followUp: { de: "Woran merkt man, dass es knapp wird?", en: "How do you notice that it is running out?" },
          followUpExample: {
            de: "Wenn nur noch zwei Kartons im Regal stehen.",
            en: "When there are only two boxes left on the shelf.",
          },
          facts: [
            {
              de: "Backpapier nachbestellen, sobald nur noch zwei Kartons im Regal stehen.",
              en: "Order new baking paper as soon as there are only two boxes left on the shelf.",
            },
          ],
        },
      ],
    },
    learning: { level: "beginner", results: { beginner: [1, 0.75] } },
    history: [
      {
        id: "b",
        question: { de: "Was tun, wenn der Ofen E12 meldet?", en: "What to do if the oven shows E12?" },
        info: { de: "3. Dezember: Sensor tauschen", en: "3 December: replace the sensor" },
        status: "changed",
      },
    ],
  },
];

// The areas of the company. The AI suggests the area of a new document (see AREAS in documents.py).
export const areas = [
  { id: "production", name: { de: "Produktion", en: "Production" } },
  { id: "staff", name: { de: "Personal", en: "Staff" } },
  { id: "delivery", name: { de: "Lieferung", en: "Delivery" } },
  { id: "safety", name: { de: "Sicherheit", en: "Safety" } },
  { id: "finance", name: { de: "Finanzen", en: "Finance" } },
  { id: "customers", name: { de: "Kunden", en: "Customers" } },
  { id: "it", name: { de: "IT", en: "IT" } },
  { id: "unsorted", name: { de: "Nicht zugeordnet", en: "Not sorted yet" } },
];

// date: the day of the document, for sorting. ownerId: who uploaded it (and may delete it).
// questions: how many interview questions came out of it. modules: numbers in training.js.
export const documents = [
  {
    id: "notes",
    name: { de: "Notizen von Karin Vogel", en: "Karin Vogel's notes" },
    type: "Word",
    area: "production",
    date: "2026-12-10",
    ownerId: 1,
    questions: 2,
    modules: [0, 1, 2],
  },
  {
    id: "email",
    name: { de: "E-Mail zur Übergabe", en: "Handover email" },
    type: "E-Mail",
    area: "production",
    date: "2026-12-10",
    ownerId: 1,
    questions: 1,
    modules: [3],
  },
  {
    id: "letter",
    name: { de: "Brief an die Hotels", en: "Letter to the hotels" },
    type: "PDF",
    area: "delivery",
    date: "2026-11-16",
    ownerId: 2,
    questions: 0,
    modules: [],
  },
  {
    id: "agreement",
    name: { de: "Betriebsvereinbarung 2024", en: "Works agreement 2024" },
    type: "PDF",
    area: "staff",
    date: "2024-01-15",
    ownerId: 1,
    questions: 0,
    modules: [],
  },
  {
    id: "delivery-rules",
    name: { de: "Lieferregeln", en: "Delivery rules" },
    type: "Word",
    area: "delivery",
    date: "2023-06-01",
    ownerId: 1,
    questions: 0,
    modules: [],
  },
  {
    id: "instruction",
    name: { de: "Arbeitsanweisung Ofen", en: "Oven instruction" },
    type: "PDF",
    area: "production",
    date: "2023-05-01",
    ownerId: 1,
    questions: 0,
    modules: [0, 1, 2, 3],
  },
  {
    id: "safety",
    name: { de: "Sicherheitsregeln Backstube", en: "Bakery safety rules" },
    type: "PDF",
    area: "safety",
    date: "2023-01-09",
    ownerId: 1,
    questions: 0,
    modules: [],
  },
  {
    id: "handbook",
    name: { de: "Mitarbeiterhandbuch 2022", en: "Staff handbook 2022" },
    type: "PowerPoint",
    area: "staff",
    date: "2022-01-03",
    ownerId: 1,
    questions: 0,
    modules: [],
  },
];

// What the tool knows. Every entry has one or more rules. Every rule has its time (from, until)
// and the document it comes from. "proposals" are ideas that nobody has decided yet.
export const knowledge = [
  {
    label: { de: "Weizenbrot", en: "Wheat bread" },
    question: { de: "Bei wie viel Grad backen wir Weizenbrot?", en: "At what temperature do we bake wheat bread?" },
    words: ["weizen", "wheat"],
    rules: [
      {
        from: "2023-05-01",
        until: "2024-02-29",
        value: "230 °C",
        text: {
          de: "28 Minuten backen. Kerntemperatur mindestens 96 °C.",
          en: "Bake for 28 minutes. Core temperature at least 96 °C.",
        },
        documentId: "instruction",
        quote: "Bake wheat bread at 230 degrees for 28 minutes.",
      },
      {
        from: "2024-03-01",
        value: "225 °C",
        text: {
          de: "Mit dem neuen Mehl. Bei 230 °C wird die Kruste zu dunkel.",
          en: "With the new flour. At 230 °C the crust gets too dark.",
        },
        documentId: "notes",
        quote: "Since we got the new flour, I bake the wheat bread at 225 degrees and not at 230.",
        exception: {
          text: {
            de: "Ausnahme: Sonntags mit altem Mehl 230 °C, noch bis 31. Januar 2027.",
            en: "Exception: 230 °C with the old flour on Sundays, until 31 January 2027.",
          },
          until: "2027-01-31",
        },
      },
    ],
  },
  {
    label: { de: "Fehler E12", en: "Error E12" },
    question: { de: "Was tun, wenn der Ofen E12 meldet?", en: "What to do if the oven shows E12?" },
    words: ["e12", "sensor", "dichtung", "door seal"],
    rules: [
      {
        from: "2023-05-01",
        until: "2026-12-09",
        value: { de: "Sensor tauschen", en: "Replace the sensor" },
        text: { de: "So stand es in der Arbeitsanweisung.", en: "This is what the instruction said." },
        documentId: "instruction",
        quote: "E12, temperature deviation: replace the temperature sensor.",
      },
      {
        from: "2026-12-10",
        value: { de: "Türdichtung prüfen", en: "Check the door seal" },
        text: {
          de: "Meistens kommt dort Luft herein. Das Prüfen dauert zwei Minuten, ein neuer Sensor kostet 400 Euro.",
          en: "In most cases air gets in there. Checking takes two minutes, a new sensor costs 400 euros.",
        },
        documentId: "notes",
        quote: "Check the seal first.",
      },
    ],
  },
  {
    label: { de: "Reinigung", en: "Cleaning" },
    question: { de: "Wann wird der Ofen gereinigt?", en: "When is the oven cleaned?" },
    words: ["reinig", "putz", "sauber", "clean"],
    rules: [
      {
        from: "2023-05-01",
        value: { de: "Jeden Freitag", en: "Every Friday" },
        text: {
          de: "Nach der letzten Schicht. Der Ofen muss vorher unter 40 °C abgekühlt sein.",
          en: "After the last shift. The oven must have cooled down below 40 °C first.",
        },
        documentId: "instruction",
        quote: "The oven is cleaned every Friday after the last shift.",
      },
    ],
    proposals: [{ value: { de: "Zweimal pro Woche", en: "Twice a week" }, from: "2026-12-10", documentId: "email" }],
  },
  {
    label: { de: "Urlaub", en: "Annual leave" },
    question: { de: "Wie viele Urlaubstage habe ich?", en: "How many days of leave do I have?" },
    words: ["urlaub", "leave", "holiday", "vacation"],
    rules: [
      {
        from: "2022-01-03",
        until: "2024-01-31",
        value: { de: "28 Tage", en: "28 days" },
        text: { de: "Pro Kalenderjahr.", en: "Per calendar year." },
        documentId: "handbook",
        quote: "Every employee has 28 days of leave per year.",
      },
      {
        from: "2024-02-01",
        value: { de: "30 Tage", en: "30 days" },
        text: {
          de: "Pro Kalenderjahr. Resttage müssen bis 31. März genommen werden.",
          en: "Per calendar year. Days that are left must be used by 31 March.",
        },
        documentId: "agreement",
        quote: "The annual leave entitlement is increased to 30 days.",
      },
    ],
  },
  {
    label: { de: "Hotelbestellung", en: "Hotel orders" },
    question: { de: "Bis wann können Hotels bestellen?", en: "Until when can hotels order?" },
    words: ["bestell", "order"],
    rules: [
      {
        from: "2023-06-01",
        until: "2027-01-31",
        value: { de: "Bis 14 Uhr", en: "Until 2 pm" },
        text: { de: "Für die Lieferung am nächsten Morgen.", en: "For delivery the next morning." },
        documentId: "delivery-rules",
        quote: "Hotels can order until 2 pm for the next morning.",
      },
      {
        from: "2027-02-01",
        value: { de: "Bis 12 Uhr", en: "Until 12 noon" },
        text: { de: "Für die Lieferung am nächsten Morgen.", en: "For delivery the next morning." },
        documentId: "letter",
        quote: "From 1 February 2027, please send us your orders by noon.",
      },
    ],
  },
  {
    label: { de: "Handschuhe", en: "Gloves" },
    question: { de: "Wann muss ich Handschuhe tragen?", en: "When do I have to wear gloves?" },
    words: ["handschuh", "glove"],
    rules: [
      {
        from: "2023-01-09",
        value: { de: "Immer am Ofen", en: "Always at the oven" },
        text: { de: "Hitzefeste Handschuhe hängen neben der Tür.", en: "Heat-resistant gloves hang next to the door." },
        documentId: "safety",
        quote: "Wear heat-resistant gloves whenever you work at the oven.",
      },
    ],
  },
];

// What the AI noticed while reading. With a question it opens "Wissen", otherwise the interview.
export const findings = [
  {
    title: { de: "Eine Regel hat sich geändert", en: "A rule has changed" },
    text: { de: "Weizenbrot: früher 230 °C, heute 225 °C", en: "Wheat bread: 230 °C before, 225 °C today" },
    question: knowledge[0].question,
    documentIds: ["instruction", "notes"],
  },
  {
    title: { de: "Zwei Dokumente widersprechen sich", en: "Two documents contradict each other" },
    text: { de: "E12: Sensor tauschen oder Dichtung prüfen?", en: "E12: replace the sensor or check the seal?" },
    question: knowledge[1].question,
    documentIds: ["instruction", "notes"],
  },
  {
    title: { de: "Etwas ist unklar", en: "Something is unclear" },
    text: { de: "Roggenbrot „by feel“: Was heißt das genau?", en: "Rye bread “by feel”: what does that mean exactly?" },
    documentIds: ["notes"],
  },
];
