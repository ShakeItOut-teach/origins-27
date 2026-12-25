/** English texts: the update notes (ADR 0100, point 8). */
import type { UpdateTextKey } from "../fr/updates";

export const enUpdates = {
  "update.spliceosomeArrives":
    "New organelle: {organelle}. You can build it once your first research into more powerful daughter cells is done, and it transforms the ones you already have.",
  "update.alliedHelp":
    "Your daily donations and your allies’ help grow with the alliance research “Generous giving” and “Lively help”. Changing banners no longer needs an organelle; if you had built it, everything it cost comes back to you.",
  "update.strongerSooner":
    "{organelle}: it can be built much sooner. More powerful daughter cells no longer wait for a date, only for your organelles, your resources and the time of their research.",
  "update.oceanAbove":
    "The ocean is seen from above: each rival and each deposit is at its true place. Tap a free spot to move there.",
  "update.threeMarches":
    "{marches} marches can be out at once, each to its own target. The map follows them and calls them back.",
  "update.quickParty":
    "A group is set in one move: all, a third, just enough, by slider or keyboard.",
  "update.humanGuard":
    "Against a human species, “Just enough” waits for a spy report that tells its guard, without promising victory.",
  "update.birthTray":
    "{organelle}: your daughter cells at the top, the one you pick at the bottom, under your thumb.",
  "update.heroFights":
    "A hero earns its levels by fighting, no longer with amber. Every hero’s bonus is lower from this update on.",
  "update.heroHumans":
    "Against a human species as strong as you, a hero gains up to {human} times more experience.",
  "update.heroGiant":
    "The first Leviathan beaten or driven back each day gives a hero {giant} times more experience. The next ones give none.",
  "update.heroStars":
    "A hero’s stars multiply its strength, and are paid for in essences and amber.",
  "update.heroMeal":
    "A devoured hero stays yours, but goes back to its first level and loses a star. The other takes {meal} of its level.",
  "update.heroHome":
    "{organelle}: the home of your heroes and their chests, there from the start. Each level strengthens the hero placed on attack.",
  "update.wildPredators":
    "Predators can no longer be tamed. If you had a companion, it has gone back to the open sea.",
  "update.chestParty":
    "The chest shakes, then opens: a card for a hero, a drop for essences. The rarer the hero, the finer the party.",
  "update.battleReport": "A fight’s report first shows your gains, then attack facing defence.",
  "update.earlyQueue": "Worksites line up in a queue from your very first organelles.",
  "update.genesPage": "Genes are chosen in Evolve: each gene you can take shows its effect.",
  "update.sparedCells":
    "Flagellum and Mobility spare daughter cells in fights, instead of shortening trips.",
  "update.lossCuts": "Loss reductions no longer add up: together, they spare less than before.",
  "update.evolutionPrice": "Evolutions cost noticeably more sugar, and barely fewer bricks.",
  "update.clearTabs": "Rankings are in the Season tab, evolutions in Evolve.",
  "update.apexLand":
    "Setting foot on dry land no longer gives a chest. Events that reach you there bring far more, and each organelle gains one more level there.",
  "update.genesGrid": "In the gene grid, a choice is for good. The last row announces your APEX.",
  "update.apexAllLevels":
    "Leaving the water now takes all your organelles at their highest level, with no date to wait for.",
  "update.troopLook":
    "Each daughter cell has its own engraving, drawn from its living model, and its level in a coloured number.",
  "update.stillMotion":
    "When your device asks for less motion, the cell, the drop and the ocean stay still.",
  "update.shorterTexts": "Shorter texts: sentences that did not help you play are gone.",
  "update.nucleusRotation":
    "{organelle}: to go up a level, it asks for other organelles at the right level. Its sheet says which are missing.",
  "update.rankResearch":
    "More powerful daughter cells open level by level, through a research at the {organelle}, as soon as your organelles are high enough, without waiting for a date.",
  "update.plasmidArrives":
    "New organelle: {organelle}. The higher its level, the cheaper a mutation.",
  "update.reticulumArrives":
    "New organelle: {organelle}. It gives access to more powerful daughter cells, and each level speeds up research.",
  "update.missingPath":
    "When you lack an organelle, the screen says which one; tap its name to go there.",
  "update.birthUpkeep":
    "Set the number of births: the top of the page shows what your daughter cells will eat per hour.",
  "update.birthQueue": "Births line up in a queue.",
  "update.hoursTimer": "A timer longer than an hour reads in hours and minutes.",
  "update.foldHelp": "Evolve tab: explanations fold behind a “?”.",
  "update.settingsHome": "Language and game words are set in “My game”.",
  "update.harvestNeed":
    "Auto-harvest heads for what your cell lacks most, and says what it is doing.",
  "update.storeCap": "Tap a resource: its sheet tells its ceiling.",
  "update.chestFlight": "A chest’s haul flies to your counters.",
  "update.returnFights":
    "When you come back, fights and the summary of your absence open one by one.",
  "update.vesicles": "The cell’s cytoplasm is made of vesicles.",
  "update.pinchZoom":
    "In the app, two fingers no longer zoom the page; turn it back on in “My game”.",
  "update.undoLaunch": "“Undo” right after a launch: you get everything back.",
  "update.mapLayers": "Ocean layers: show or hide what is in it.",
  "update.notifications": "Notifications are set in “My game”.",
} as const satisfies Record<UpdateTextKey, string>;
