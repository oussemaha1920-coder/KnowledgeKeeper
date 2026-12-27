// The four states of a rule. Python calculates them (see describe_rule in api.py).
export const STATUS = {
  valid: { de: "Gilt heute", en: "Valid today" },
  historical: { de: "Historisch", en: "Historical" },
  future: { de: "Gilt später", en: "Valid later" },
  open: { de: "Nicht entschieden", en: "Not decided" },
};
