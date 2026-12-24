import type { frFaq } from "../fr/faq";

/** English texts of the help page: frequent questions, and tutorials by chapter. */
export const enFaq: Record<keyof typeof frFaq, string> = {
  "help.open": "Help",
  "help.title": "Help",
  "help.faq": "Frequent questions",
  "help.tutorials": "Tutorials",
  "help.replay": "Replay",
  "help.start": "Start",
  "help.left": "{n} to do",
  "help.opensOn": "opens on day {n}",
  "help.opensPlaying": "opens as you play",
  "help.done": "Done",
  "help.notDone": "To do",
  "help.lexicon": "Words of the game →",
  "help.signOpen": "−",
  "help.signClosed": "+",
  "help.signDone": "✓",
  "stats.help.title": "Help: opened, tutorials replayed, questions read",
  "gesture.tutoReread": "Tutorial explanation read again",
  "gesture.helpOpen": "Help opened",
  "gesture.helpInTuto": "Help opened during a tutorial",
  "gesture.helpOnBadge": "Help opened from its badge",
  "gesture.tutoReplay": "Tutorial replayed",
  "faq.Offline.q": "What does my cell do while I’m away?",
  "faq.Offline.a":
    "Its organelles keep producing until the store is full. When you return, a summary tells you what happened.",
  "faq.Words.q": "I don’t know a word.",
  "faq.Words.a":
    "Under the book, at the top of the screen, every word of the game is explained, and simpler words are offered.",
  "faq.Season.q": "How long is a season?",
  "faq.Season.a":
    "{seasonDays} days, for every player at the same time. Chapters open as the days go by.",
  "faq.Full.q": "I’m not earning anything. Why?",
  "faq.Full.a": "Your store is full: anything more is lost. Upgrade the {o:vacuole} to keep more.",
  "faq.Off.q": "A button is off. Why?",
  "faq.Off.a": "Something is missing: it says so right next to it, with what produces it.",
  "faq.Faster.q": "How do I go faster?",
  "faq.Faster.a":
    "Upgrade the organelles that produce. The green figure under each counter shows what you earn per minute.",
  "faq.Energy.q": "I’m out of energy.",
  "faq.Energy.a": "It comes back on its own: 1 every {energyMinutes} min, up to {energyMax}.",
  "faq.Starve.q": "My daughter cells are dying. Why?",
  "faq.Starve.a": "Each one eats from your stores. When they run dry, the extra cells starve.",
  "faq.Attacked.q": "Can I be attacked?",
  "faq.Attacked.a":
    "Yes. A defence at least equal to the attack pushes it back. And each day, {h:nightHours} are safe from attacks.",
  "faq.Next.q": "When does the next part open?",
  "faq.Next.a":
    "Each chapter opens on its day, or as you play. The calendar, at the top, tells you when.",
};
