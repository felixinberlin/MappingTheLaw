// SPDX-License-Identifier: Apache-2.0
// The article's words. No numbers here: they come from the release (stats.ts).
import type { KnownPredicate } from "@mappingthelaw/package-text";
import { pick } from "@mappingthelaw/explorer/language";

export interface TypeText {
  /** The question a reader has when this relation helps. */
  question: string;
  /** Why the graph has this type. */
  why: string[];
  /** An everyday picture. */
  picture: string;
}

export interface TypeGroup {
  id: string;
  title: string;
  text: string;
  types: KnownPredicate[];
}

export const GROUPS: TypeGroup[] = [
  {
    id: "norm",
    title: pick("Zum Gesetz", "To the law"),
    text: pick("Eine Art führt aus der Welt der Begriffe hinaus zum Gesetzestext.", "One type leads out of the world of terms to the text of the law."),
    types: ["governed_by"],
  },
  {
    id: "ablauf",
    title: pick("Der Ablauf", "The course of events"),
    text: pick("Diese Arten beschreiben, was vorher da sein muss, was folgen kann, wann etwas nicht gilt und womit man es zeigt.",
      "These types describe what has to be there first, what can follow, when something does not apply and how to show it."),
    types: ["requires", "triggers", "exception_to", "evidence_for", "asks_for"],
  },
  {
    id: "ordnung",
    title: pick("Die Ordnung der Begriffe", "The order of the terms"),
    text: pick("Diese Arten sortieren: Oberbegriff, Bestandteil, Nachfolger, Nummer.", "These types sort things: broader term, component, successor, number."),
    types: ["broader_than", "part_of", "supersedes", "identifies"],
  },
  {
    id: "naehe",
    title: pick("Die Nähe", "Closeness"),
    text: pick("Diese Arten haben keine Richtung. Sie sagen nur, wie nah zwei Begriffe beieinanderliegen.", "These types have no direction. They only say how close two terms are."),
    types: ["related_to", "close_match", "exact_match"],
  },
];

export const TYPE_TEXTS: Record<KnownPredicate, TypeText> = {
  governed_by: {
    question: pick("Wo steht das?", "Where is that written?"),
    why: [
      pick("Wer in einem Bescheid auf ein unbekanntes Wort stößt, will wissen, worauf es sich stützt. Diese Verbindung führt vom Begriff zur Norm, oft bis zum Absatz oder Satz. Sie ist die einzige Art, die einen Begriff mit einer Norm verbindet; alle anderen verbinden Begriffe miteinander.",
        "Anyone who meets an unknown word in an official decision wants to know what it rests on. This relation leads from the term to the provision, often down to the subsection or sentence. It is the only type that links a term with a provision; all others link terms with each other."),
      pick("In der Gegenrichtung hilft sie bei Reformen: Ändert sich ein Paragraph, zeigt sie, welche Begriffe zu prüfen sind. Ein Begriff kann in mehreren Normen geregelt sein, und eine Norm kann viele Begriffe regeln.",
        "Read backwards, it helps with reforms: when a section changes, it shows which terms need checking. A term can be governed by several provisions, and one provision can govern many terms."),
    ],
    picture: pick("Wie das Register eines Buches: links das Stichwort, rechts die Seite.", "Like the index of a book: the keyword on the left, the page on the right."),
  },
  requires: {
    question: pick("Was ist nötig?", "What is needed?"),
    why: [
      pick("Viele Schritte im Sozialrecht bauen aufeinander auf. Diese Verbindung zeigt, was man zuerst nachsehen sollte: Gab es überhaupt eine Aufforderung? Lag schon ein Bescheid vor?",
        "Many steps in social law build on one another. This relation shows what to look up first: was there a request at all? Was there already a decision?"),
      pick("Ohne das eine gibt es das andere nicht. Es reicht aber nicht immer allein. Hat ein Begriff mehrere Voraussetzungen, braucht es alle. Genügt eine von mehreren, steht das nicht als „setzt voraus“ im Graphen.",
        "Without the one there is no other. But it is not always enough on its own. If a term has several requirements, all of them are needed. If one of several is enough, the graph does not record it as “requires”."),
      pick("Manche Regeln haben Ausnahmen. Im Explorer stehen sie mit eigenem Zitat unter „Ausnahmen und Sonderregeln“. Sie zeigen, wann die Voraussetzung entfällt oder anders gilt.",
        "Some rules have exceptions. The explorer lists them with their own quotation under “Exceptions and special rules”. They show when the requirement falls away or applies differently."),
      pick("Was im Einzelfall geschieht, wenn die Voraussetzung fehlt, sagt die Verbindung nicht.", "The relation does not say what happens in an individual case when the requirement is missing."),
    ],
    picture: pick("Wie beim Pfannkuchen: Ohne Teig gibt es keinen, aber Teig allein ist noch kein Pfannkuchen.", "Like a pancake: without batter there is none, but batter alone is not yet a pancake."),
  },
  triggers: {
    question: pick("Was kann danach kommen?", "What can come next?"),
    why: [
      pick("Ein Brief, ein Termin oder ein Umzug bringt oft den nächsten Schritt in Gang. Wer weiß, was folgen kann, ist weniger überrascht und kann sich vorbereiten.",
        "A letter, an appointment or a move often sets the next step in motion. Anyone who knows what can follow is less surprised and can prepare."),
      pick("Das „kann“ ist Absicht: Ob der Schritt wirklich folgt, hängt von weiteren Bedingungen ab. „Setzt voraus“ blickt zurück, „kann auslösen“ blickt nach vorn.",
        "The “can” is deliberate: whether the step really follows depends on further conditions. “Requires” looks back, “can trigger” looks ahead."),
    ],
    picture: pick("Wie ein Dominostein, nach dem der nächste fallen kann, aber nicht muss.", "Like a domino after which the next one can fall, but does not have to."),
  },
  exception_to: {
    question: pick("Wann gilt das nicht?", "When does that not apply?"),
    why: [
      pick("Ausnahmen stehen oft in einem anderen Satz als die Regel, manchmal in einem anderen Gesetz. Wer nur die Regel kennt, übersieht sie leicht. Deshalb ist die Ausnahme eine eigene Verbindung und keine Fußnote.",
        "Exceptions are often in a different sentence from the rule, sometimes in a different act. Anyone who knows only the rule easily misses them. That is why an exception is a relation of its own and not a footnote."),
    ],
    picture: pick("Wie das Schild „Anlieger frei“ unter dem Verbotsschild.", "Like the “residents only” sign under a no-entry sign."),
  },
  evidence_for: {
    question: pick("Womit lässt sich das zeigen?", "How can that be shown?"),
    why: [
      pick("Recht haben und es zeigen können sind zwei verschiedene Dinge. Diese Verbindung führt von einem Papier, etwa einer Bescheinigung oder einer Anlage zum Antrag, zu dem, was es zeigen soll.",
        "Being right and being able to show it are two different things. This relation leads from a document, such as a certificate or an annex to the application, to what it is meant to show."),
    ],
    picture: pick("Wie der Kassenbon beim Umtausch.", "Like the receipt when you return something to a shop."),
  },
  asks_for: {
    question: pick("Was will der Vordruck sehen?", "What does the form want to see?"),
    why: [
      pick("Was ein Formular verlangt und was das Gesetz verlangt, ist nicht immer dasselbe. Deshalb gibt es „fragt nach“ neben „setzt voraus“: Die Verbindung hält nur fest, was auf dem Vordruck steht.",
        "What a form asks for and what the law asks for is not always the same. That is why “asks for” exists next to “requires”: the relation only records what the form says."),
    ],
    picture: pick("Wie die Packliste vor der Klassenfahrt: Sie sagt, was die Schule sehen möchte, nicht, was im Gesetz steht.",
      "Like the packing list for a school trip: it says what the school would like to see, not what the law says."),
  },
  broader_than: {
    question: pick("Was ist der größere Begriff?", "What is the broader term?"),
    why: [
      pick("Bescheide haben viele Namen: Änderungsbescheid, Ablehnungsbescheid, Widerspruchsbescheid. Der Oberbegriff zeigt, dass sie alle Verwaltungsakte sind. So findet man vom besonderen Wort zum allgemeinen und zurück.",
        "Official decisions have many names in German: Änderungsbescheid, Ablehnungsbescheid, Widerspruchsbescheid. The broader term shows that they are all administrative acts. This leads from the special word to the general one and back."),
      pick("Der Graph zieht daraus keine Schlüsse: Er überträgt keine Verbindung vom Oberbegriff auf den engeren Begriff.",
        "The graph draws no conclusions from this: it does not transfer any relation from the broader term to the narrower one."),
    ],
    picture: pick("Wie Obst und Apfel: Jeder Apfel ist Obst, aber nicht jedes Obst ein Apfel.", "Like fruit and apple: every apple is a fruit, but not every fruit is an apple."),
  },
  part_of: {
    question: pick("Wovon ist das ein Stück?", "What is this a piece of?"),
    why: [
      pick("Manches versteht man erst als Teil eines Ganzen. Ein Bewilligungszeitraum etwa ist nichts für sich allein, sondern eine Angabe im Bewilligungsbescheid.",
        "Some things only make sense as part of a whole. A benefit period, for example, does not stand alone; it is a piece of information in the decision granting the benefit."),
    ],
    picture: pick("Der Unterschied zum Oberbegriff: Ein Apfel ist Obst, das Kerngehäuse ist ein Teil des Apfels.", "How it differs from the broader term: an apple is a fruit, the core is a part of the apple."),
  },
  supersedes: {
    question: pick("Was gibt es jetzt stattdessen?", "What is there now instead?"),
    why: [
      pick("Reformen ändern Namen und Verfahren, aber die alten Schreiben liegen weiter im Ordner. Wer dort „Eingliederungsvereinbarung“ liest, findet über diese Verbindung den Kooperationsplan.",
        "Reforms change names and procedures, but the old letters stay in the folder. Anyone who reads “Eingliederungsvereinbarung” (integration agreement) there finds the Kooperationsplan (cooperation plan) through this relation."),
    ],
    picture: pick("Wie ein Nachsendeauftrag: Die alte Adresse führt zur neuen.", "Like mail forwarding: the old address leads to the new one."),
  },
  identifies: {
    question: pick("Wen oder was meint diese Nummer?", "Whom or what does this number stand for?"),
    why: [
      pick("Auf Schreiben vom Amt stehen oft mehrere Nummern. Die eine gehört zu einer Person, die andere zu einer ganzen Bedarfsgemeinschaft. Diese Verbindung hält beide auseinander.",
        "Letters from the authorities often carry several numbers. One belongs to a person, another to a whole benefit household. This relation keeps them apart."),
    ],
    picture: pick("Wie das Namensschild an der Klingel.", "Like the name plate next to the doorbell."),
  },
  related_to: {
    question: pick("Was sollte ich mir noch ansehen?", "What else should I look at?"),
    why: [
      pick("Manchmal gehören zwei Begriffe erkennbar zusammen, aber keine genauere Art passt. Dann ist ein loses Band ehrlicher als eine genaue Behauptung, die nicht stimmt.",
        "Sometimes two terms clearly belong together, but no more precise type fits. Then a loose tie is more honest than a precise claim that is not true."),
    ],
    picture: pick("Wie „Siehe auch“ im Lexikon.", "Like “see also” in an encyclopaedia."),
  },
  close_match: {
    question: pick("Ist das fast dasselbe?", "Is that almost the same?"),
    why: [
      pick("Gesetze, Behörden und Formulare benutzen oft verschiedene Wörter für beinahe dieselbe Sache. Die Verbindung führt vom einen zum anderen, ohne den Unterschied zu verwischen.",
        "Laws, authorities and forms often use different words for nearly the same thing. The relation leads from one to the other without blurring the difference."),
    ],
    picture: pick("Wie Suppe und Eintopf.", "Like soup and stew."),
  },
  exact_match: {
    question: pick("Ist das dasselbe?", "Is that the same?"),
    why: [
      pick("Beim Aufbau des Graphen sind einzelne Begriffe doppelt entstanden. Statt einen Eintrag still zu löschen, sagt diese Verbindung offen, dass beide dasselbe meinen. Beide Einträge bleiben erreichbar.",
        "While the graph was being built, a few terms were created twice. Instead of quietly deleting one entry, this relation says openly that both mean the same. Both entries stay reachable."),
    ],
    picture: pick("Wie Brötchen und Semmel.", "Like sofa and couch."),
  },
};

/** One sentence per step of STORY. */
export const STORY_TEXTS = [
  pick("Einen Termin versäumen kann nur, wer dazu aufgefordert wurde. Also zuerst nachsehen: Gab es diese Aufforderung?",
    "You can only miss an appointment you were asked to attend. So look first: was there such a request?"),
  pick("Hier steht, was das Gesetz unter einem Meldeversäumnis versteht.", "This is where the law says what a missed appointment (Meldeversäumnis) is."),
  pick("Das Amt fragt nach, bevor es entscheidet. Das ist die Gelegenheit, den eigenen Grund zu nennen.",
    "The authority asks before it decides. This is the opportunity to give your reason."),
  pick("Wer einen wichtigen Grund hatte, für den gilt die Regel nicht. Ob ein Grund genügt, entscheidet sich im Einzelfall.",
    "The rule does not apply to anyone who had an important reason. Whether a reason is enough is decided in the individual case."),
  pick("Wer krank war, kann das mit einer Bescheinigung zeigen.", "Anyone who was ill can show it with a doctor's certificate."),
  pick("Das Gesetz unterscheidet, ob ein Termin einmal oder wiederholt versäumt wurde.", "The law distinguishes between missing an appointment once and missing them repeatedly."),
  pick("Seit dem 1. Juli 2026 kommt erst beim wiederholten Versäumnis eine Minderung in Betracht, und dafür braucht es einen Bescheid.",
    "Since 1 July 2026, only repeated missed appointments can lead to a reduction, and that takes a formal decision."),
];
