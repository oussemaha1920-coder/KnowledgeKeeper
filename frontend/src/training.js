// Example training. In step 3 this comes from training.py (slides, script and quiz).
// Every module has one slide for each level, and one quiz.

export const LEVELS = [
  { id: "beginner", name: { de: "Einsteiger", en: "Beginner" } },
  { id: "advanced", name: { de: "Fortgeschritten", en: "Advanced" } },
  { id: "expert", name: { de: "Experten", en: "Expert" } },
];
export const PASS_SCORE = 0.75; // the same rule as in quiz.py: 3 of 4 answers must be right

// Writes a text in two languages with less typing
const both = (de, en) => ({ de, en });

export const modules = [
  {
    title: both("Ofen starten", "Starting the oven"),
    slides: {
      beginner: {
        title: both("So starten Sie den Ofen", "How to start the oven"),
        points: [
          both("Prüfen, ob das Band leer ist", "Check that the belt is empty"),
          both("Beide Ventilatoren einschalten, 5 Minuten warten", "Switch on both fans and wait 5 minutes"),
          both("Heizung einschalten", "Switch on the heating"),
        ],
        script: both(
          "Gehen Sie die Schritte immer in dieser Reihenfolge durch. Der Ofen braucht danach etwa 40 Minuten, bis er heiß genug ist.",
          "Always follow the steps in this order. After that, the oven needs about 40 minutes until it is hot enough."
        ),
      },
      advanced: {
        title: both("Ofen starten: worauf es ankommt", "Starting the oven: what matters"),
        points: [
          both("Reihenfolge: Band, Ventilatoren, Heizung", "Order: belt, fans, heating"),
          both("40 Minuten Aufheizzeit einplanen", "Plan 40 minutes to heat up"),
          both("Vor der Produktion ein Testblech schicken", "Send a test tray before production starts"),
        ],
        script: both(
          "Sie kennen die Schritte schon. Denken Sie an das Testblech: Erst wenn es stimmt, beginnt die Produktion.",
          "You already know the steps. Remember the test tray: production only starts when it is right."
        ),
      },
      expert: {
        title: both("Ofen starten im Winter", "Starting the oven in winter"),
        points: [
          both("20 Minuten früher anfangen", "Start 20 minutes earlier"),
          both("Grund: Die Halle ist kalt, die ersten Bleche bleiben blass", "Reason: the hall is cold and the first trays stay pale"),
          both("Steht nur in den Notizen, nicht in der Anweisung", "Only written in the notes, not in the instruction"),
        ],
        script: both(
          "Diese Regel kommt aus der Erfahrung von Karin Vogel. Bitte geben Sie sie an Ihr Team weiter.",
          "This rule comes from Karin Vogel's experience. Please pass it on to your team."
        ),
      },
    },
    quiz: [
      {
        question: both("Was prüfen Sie zuerst?", "What do you check first?"),
        options: [
          both("Ob das Band leer ist", "If the belt is empty"),
          both("Ob das Brot fertig ist", "If the bread is done"),
          both("Ob der Sensor neu ist", "If the sensor is new"),
        ],
        right: 0,
        why: both("Das Band muss leer sein, bevor Sie etwas einschalten.", "The belt must be empty before you switch anything on."),
      },
      {
        question: both("Was schalten Sie vor der Heizung ein?", "What do you switch on before the heating?"),
        options: [both("Das Band", "The belt"), both("Beide Ventilatoren", "Both fans"), both("Nichts", "Nothing")],
        right: 1,
        why: both("Erst beide Ventilatoren, dann fünf Minuten warten.", "First both fans, then wait five minutes."),
      },
      {
        question: both("Wie lange heizt der Ofen auf?", "How long does the oven heat up?"),
        options: [
          both("Etwa 10 Minuten", "About 10 minutes"),
          both("Etwa 20 Minuten", "About 20 minutes"),
          both("Etwa 40 Minuten", "About 40 minutes"),
        ],
        right: 2,
        why: both("Er braucht etwa 40 Minuten.", "It needs about 40 minutes."),
      },
      {
        question: both("Was kommt vor der Produktion in den Ofen?", "What goes into the oven before production starts?"),
        options: [both("Ein Testblech", "A test tray"), both("Zehn volle Bleche", "Ten full trays"), both("Wasser", "Water")],
        right: 0,
        why: both("Ein Testblech zeigt, ob alles stimmt.", "A test tray shows if everything is right."),
      },
    ],
  },
  {
    title: both("Weizenbrot backen", "Baking wheat bread"),
    slides: {
      beginner: {
        title: both("Weizenbrot: 225 Grad", "Wheat bread: 225 degrees"),
        points: [
          both("Temperatur: 225 °C", "Temperature: 225 °C"),
          both("Zeit: 28 Minuten", "Time: 28 minutes"),
          both("Im Kern mindestens 96 °C", "At least 96 °C in the core"),
        ],
        script: both(
          "Messen Sie die Temperatur in der Mitte vom Brot. Erst ab 96 Grad ist es wirklich durchgebacken.",
          "Measure the temperature in the middle of the bread. It is only fully baked at 96 degrees or more."
        ),
      },
      advanced: {
        title: both("Warum 225 und nicht 230?", "Why 225 and not 230?"),
        points: [
          both("Das neue Mehl wird schneller dunkel", "The new flour gets dark faster"),
          both("Bei 230 °C ist die Kruste zu dunkel", "At 230 °C the crust is too dark"),
          both("Die Kerntemperatur bleibt gleich: 96 °C", "The core temperature stays the same: 96 °C"),
        ],
        script: both(
          "In der alten Anweisung stehen noch 230 Grad. Das passt nicht mehr zum neuen Mehl.",
          "The old instruction still says 230 degrees. That no longer fits the new flour."
        ),
      },
      expert: {
        title: both("Weizenbrot: was sich geändert hat", "Wheat bread: what has changed"),
        points: [
          both("Bis Februar 2024: 230 °C", "Until February 2024: 230 °C"),
          both("Seit März 2024: 225 °C", "Since March 2024: 225 °C"),
          both("Sonntags mit altem Mehl 230 °C, bis 31. Januar 2027", "Sundays with the old flour 230 °C, until 31 January 2027"),
        ],
        script: both(
          "Achten Sie auf die Ausnahme am Sonntag. Ab Februar 2027 gelten immer 225 Grad.",
          "Mind the exception on Sundays. From February 2027 it is always 225 degrees."
        ),
      },
    },
    quiz: [
      {
        question: both("Bei wie viel Grad backen Sie Weizenbrot mit dem neuen Mehl?", "At what temperature do you bake wheat bread with the new flour?"),
        options: ["230 °C", "225 °C", "96 °C"],
        right: 1,
        why: both("Mit dem neuen Mehl sind es 225 °C.", "With the new flour it is 225 °C."),
      },
      {
        question: both("Wie lange backt es?", "How long does it bake?"),
        options: [both("28 Minuten", "28 minutes"), both("40 Minuten", "40 minutes"), both("5 Minuten", "5 minutes")],
        right: 0,
        why: both("Die Zeit ist 28 Minuten.", "The time is 28 minutes."),
      },
      {
        question: both("Wie heiß muss der Kern mindestens sein?", "How hot must the core be at least?"),
        options: ["40 °C", "80 °C", "96 °C"],
        right: 2,
        why: both("Unter 96 °C ist das Brot nicht fertig.", "Below 96 °C the bread is not done."),
      },
      {
        question: both("Warum nicht mehr 230 °C?", "Why no longer 230 °C?"),
        options: [
          both("Der Ofen ist zu alt", "The oven is too old"),
          both("Die Kruste wird zu dunkel", "The crust gets too dark"),
          both("Es dauert zu lange", "It takes too long"),
        ],
        right: 1,
        why: both("Das neue Mehl wird schneller dunkel.", "The new flour gets dark faster."),
      },
    ],
  },
  {
    title: both("Fehler E12", "Error E12"),
    slides: {
      beginner: {
        title: both("E12: zuerst die Türdichtung prüfen", "E12: check the door seal first"),
        points: [
          both("E12 heißt: Die Temperatur stimmt nicht", "E12 means: the temperature is not right"),
          both("Meistens kommt Luft durch die Türdichtung", "In most cases air comes in through the door seal"),
          both("Nicht sofort einen neuen Sensor bestellen", "Do not order a new sensor straight away"),
        ],
        script: both(
          "Keine Sorge, E12 sieht schlimmer aus, als es ist. Schauen Sie sich in Ruhe die Dichtung an der Tür an. Das dauert zwei Minuten.",
          "Don't worry, E12 looks worse than it is. Take a calm look at the seal on the door. It takes two minutes."
        ),
      },
      advanced: {
        title: both("E12: Dichtung vor Sensor", "E12: seal before sensor"),
        points: [
          both("Dichtung prüfen: zwei Minuten", "Checking the seal: two minutes"),
          both("Neuer Sensor: 400 Euro", "New sensor: 400 euros"),
          both("Die alte Anweisung nennt nur den Sensor", "The old instruction only names the sensor"),
        ],
        script: both(
          "Sie kennen den Ofen schon. Neu ist die Reihenfolge: erst die Dichtung, dann der Sensor.",
          "You already know the oven. The order is new: first the seal, then the sensor."
        ),
      },
      expert: {
        title: both("E12: was sich geändert hat", "E12: what has changed"),
        points: [
          both("Früher: Sensor tauschen", "Before: replace the sensor"),
          both("Seit 10. Dezember 2026: zuerst Türdichtung prüfen", "Since 10 December 2026: check the door seal first"),
          both("Quelle: Notizen von Karin Vogel", "Source: Karin Vogel's notes"),
        ],
        script: both(
          "Die Anweisung von 2023 ist an dieser Stelle überholt. Bitte geben Sie die neue Reihenfolge weiter.",
          "The instruction from 2023 is outdated here. Please pass on the new order."
        ),
      },
    },
    quiz: [
      {
        question: both("E12 leuchtet auf. Was machen Sie zuerst?", "E12 lights up. What do you do first?"),
        options: [
          both("Neuen Sensor bestellen", "Order a new sensor"),
          both("Türdichtung prüfen", "Check the door seal"),
          both("Beide Ventilatoren ausschalten", "Switch off both fans"),
        ],
        right: 1,
        why: both(
          "Meistens ist die Dichtung schuld. Und bei heißem Ofen nie beide Ventilatoren ausschalten.",
          "In most cases it is the seal. And never switch off both fans while the oven is hot."
        ),
      },
      {
        question: both("Was bedeutet E12?", "What does E12 mean?"),
        options: [
          both("Die Temperatur weicht ab", "The temperature is off"),
          both("Das Band ist zu schnell", "The belt is too fast"),
          both("Der Ofen ist schmutzig", "The oven is dirty"),
        ],
        right: 0,
        why: both("E12 steht für eine Abweichung der Temperatur.", "E12 stands for a temperature deviation."),
      },
      {
        question: both("Wie lange dauert das Prüfen der Dichtung?", "How long does it take to check the seal?"),
        options: [both("Eine Stunde", "One hour"), both("Einen Tag", "One day"), both("Zwei Minuten", "Two minutes")],
        right: 2,
        why: both("Es geht schnell: etwa zwei Minuten.", "It is quick: about two minutes."),
      },
      {
        question: both("Warum nicht sofort den Sensor tauschen?", "Why not replace the sensor straight away?"),
        options: [
          both("Er kostet 400 Euro und ist oft gar nicht kaputt", "It costs 400 euros and is often not broken at all"),
          both("Es gibt keine Sensoren", "There are no sensors"),
          both("Das darf nur der Chef", "Only the boss may do that"),
        ],
        right: 0,
        why: both("Meistens reicht die Dichtung, und das spart 400 Euro.", "The seal is usually enough, and that saves 400 euros."),
      },
    ],
  },
  {
    title: both("Ofen reinigen", "Cleaning the oven"),
    slides: {
      beginner: {
        title: both("Jeden Freitag wird gereinigt", "Cleaning is every Friday"),
        points: [
          both("Immer freitags nach der letzten Schicht", "Always on Friday after the last shift"),
          both("Erst abkühlen lassen: unter 40 °C", "Let it cool down first: below 40 °C"),
          both("Vorher nicht hineinfassen", "Do not reach inside before that"),
        ],
        script: both(
          "Sicherheit geht vor. Warten Sie, bis der Ofen wirklich unter 40 Grad ist, auch wenn es schon spät ist.",
          "Safety first. Wait until the oven is really below 40 degrees, even if it is already late."
        ),
      },
      advanced: {
        title: both("Reinigung und Abkühlen", "Cleaning and cooling down"),
        points: [
          both("Freitag, nach der letzten Schicht", "Friday, after the last shift"),
          both("Unter 40 °C abkühlen lassen", "Let it cool down below 40 °C"),
          both("Beim Abkühlen nie beide Ventilatoren ausschalten", "Never switch off both fans while it cools down"),
        ],
        script: both(
          "Wenn beide Ventilatoren aus sind, beschädigt die Hitze das Band. Das ist 2019 einmal passiert.",
          "If both fans are off, the heat damages the belt. That happened once in 2019."
        ),
      },
      expert: {
        title: both("Reinigung: was noch offen ist", "Cleaning: what is still open"),
        points: [
          both("Es gilt: einmal pro Woche, am Freitag", "Valid today: once a week, on Friday"),
          both("Vorschlag: zweimal pro Woche", "Suggestion: twice a week"),
          both("Der Vorschlag ist noch nicht entschieden", "The suggestion is not decided yet"),
        ],
        script: both(
          "Bis es eine Entscheidung gibt, bleibt es beim Freitag. Ein Vorschlag ist noch keine Regel.",
          "Until there is a decision, it stays on Friday. A suggestion is not a rule yet."
        ),
      },
    },
    quiz: [
      {
        question: both("Wann wird der Ofen gereinigt?", "When is the oven cleaned?"),
        options: [both("Jeden Freitag", "Every Friday"), both("Jeden Tag", "Every day"), both("Einmal im Monat", "Once a month")],
        right: 0,
        why: both("Jeden Freitag nach der letzten Schicht.", "Every Friday after the last shift."),
      },
      {
        question: both("Ab welcher Temperatur dürfen Sie reinigen?", "From which temperature may you clean?"),
        options: [both("Unter 96 °C", "Below 96 °C"), both("Unter 40 °C", "Below 40 °C"), both("Egal", "Any")],
        right: 1,
        why: both("Der Ofen muss unter 40 °C abgekühlt sein.", "The oven must have cooled down below 40 °C."),
      },
      {
        question: both("Was dürfen Sie bei heißem Ofen nie tun?", "What must you never do while the oven is hot?"),
        options: [
          both("Warten", "Wait"),
          both("Das Licht ausschalten", "Switch off the light"),
          both("Beide Ventilatoren ausschalten", "Switch off both fans"),
        ],
        right: 2,
        why: both("Die Hitze beschädigt sonst das Band.", "Otherwise the heat damages the belt."),
      },
      {
        question: both("Gilt schon: zweimal pro Woche reinigen?", "Is it already a rule to clean twice a week?"),
        options: [both("Ja", "Yes"), both("Nein, das ist nur ein Vorschlag", "No, that is only a suggestion")],
        right: 1,
        why: both("Darüber wurde noch nicht entschieden.", "This has not been decided yet."),
      },
    ],
  },
];
