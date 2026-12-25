# Decisions

**The search is code, the reading is AI, the decision is a person's.** A conflict check has to give the same answer twice and
explain it. A model cannot promise either, so it only turns free text into a list of names.

**The app never says "no conflict".** An empty result is worded as a search result, and an attorney still has to decide.

**Two measures for spelling.** Jaro-Winkler alone calls "Brightway" and "Brightwater" the same word because they start alike.
A match also needs a small edit distance, and numbers must be equal: "Pier 4" is not "Pier 5".

**A different middle name does not hide a match.** The column is shown and the attorney judges it.

**A check belongs to the names it was run on.** Change a name and the check no longer counts. If the record gained a new
match in the meantime, deciding and opening a matter are refused until the check is run again.

**One decision per check, and no edits.** To change a decision, run a new check. The log keeps both. In the database a
trigger refuses updates and deletes even from the table owner.

**A new matter always adds new entries on file.** Two people can be called Robert Chen. Joining them would hide a later
conflict, while two entries only show one match more.

**Paralegals see the outcome, not the reason.** An attorney's reasoning can be privileged. The server leaves it out of the
data, and the database gives paralegals a view without that column.

**The home screen is an ordinary dashboard.** Earlier versions drew every name on file, then a loop of names. Both had to be
explained. Three figures, a list, one decision and one column chart do not. The reason for a match is a short list next to the
buttons, and `lib/proof.ts` still turns a hit of the matching code into its steps.

**The proof starts in the letter.** On the page of one inquiry the thread begins at the name in the original text, so an
attorney can check the reading of the AI and the match of the rules in one look. The other matches are one click away.

**Red means a possible conflict.** It is never used for a decision that is already made, or for a button that only saves.
