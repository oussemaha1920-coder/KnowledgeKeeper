// The three levels of the training. The browser remembers which one a person chose.

export const LEVELS = [
  { id: "beginner", name: { de: "Einsteiger", en: "Beginner" } },
  { id: "advanced", name: { de: "Fortgeschritten", en: "Advanced" } },
  { id: "expert", name: { de: "Experten", en: "Expert" } },
];

export function loadLevel(user) {
  return localStorage.getItem(`level-${user.id}`) || "beginner";
}

export function saveLevel(user, level) {
  localStorage.setItem(`level-${user.id}`, level);
}
