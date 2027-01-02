import { canConfirm, nextInvoice, stepOf, topUpFor, unbilled, type CaseFile } from "@/lib/case-file";
import { today } from "@/lib/clock";
import { isOpenOn } from "@/lib/conflicts";
import type { Matter, Person } from "@/lib/types";
import { canDecide } from "@/lib/workflow";
import { caseView, deadlineViews } from "./case-views";
import { roleOf } from "./people";
import { Refusal } from "./refusal";
import type { CaseStepInput } from "./requests";
import type { Store } from "./store";


const refuse = (message: string): never => {
  throw new Refusal(409, message);
};

/** Everything that happens on a matter after it is opened. */
export function createCases(store: Store) {
  async function openCases() {
    const [{ matters, entries }, files] = [await store.record(), await store.caseFiles()];
    return files.flatMap((file) => {
      const matter = matters.find(({ id }) => id === file.matterId)!;
      return isOpenOn(matter, today()) ? [{ matter, file, client: clientOf(matter, entries) }] : [];
    });
  }

  return {
    async list(viewer: Person) {
      return (await openCases()).map((item) => caseView(item, viewer));
    },

    async find(viewer: Person, number: string) {
      return (await this.list(viewer)).find((item) => item.number === number) ?? null;
    },

    async deadlines(viewer: Person) {
      return (await openCases()).flatMap((item) => deadlineViews(item, viewer)).sort((a, b) => a.on.localeCompare(b.on));
    },

    /** One step on one matter. The rules run on the stored file, so two people cannot do the same thing twice. */
    async change(person: Person, matterId: string, step: CaseStepInput) {
      const matter = (await store.record()).matters.find(({ id }) => id === matterId);
      if (!matter) throw new Refusal(404, "This matter does not exist.");
      if (!isOpenOn(matter, today())) refuse("This matter is closed.");
      if ((step.do === "send letter" || step.do === "invoice") && !canDecide(person, matter)) {
        throw new Refusal(403, "Only the responsible attorney or a partner can do this.");
      }
      await store.changeCaseFile(matterId, (file) => apply(file, person, step));
    },
  };
}

const clientOf = (matter: Matter, entries: { id: string; name: string }[]) =>
  entries.find(({ id }) => id === matter.parties.find(({ role }) => role === "client")!.recordId)!.name;

function apply(file: CaseFile, person: Person, step: CaseStepInput) {
  const stage = stepOf(file);
  switch (step.do) {
    case "send letter":
      if (stage !== "letter") refuse("The letter is already sent.");
      file.letterSentOn = today();
      return;
    case "sign letter":
      if (stage !== "signature") refuse("There is no letter waiting for a signature.");
      file.letterSignedOn = today();
      return;
    case "deposit": {
      if (stage === "letter" || stage === "signature") refuse("The client signs the letter first.");
      const missing = topUpFor(file);
      if (!missing) refuse("The deposit is still more than half full.");
      file.deposits.push({ id: `p${file.deposits.length + 1}`, on: today(), amount: missing });
      return;
    }
    case "time":
      if (stage !== "working") refuse("Work starts when the letter is signed and the deposit is here.");
      file.time.push({ id: `t${file.time.length + 1}`, on: step.on, personId: person.id, hours: step.hours, note: step.note, invoiceId: null });
      return;
    case "invoice": {
      const entries = unbilled(file);
      if (!entries.length) refuse("There are no hours to bill.");
      const { hours, amount, fromDeposit, toPay } = nextInvoice(file, roleOf);
      const id = `i${file.invoices.length + 1}`;
      file.invoices.push({ id, on: today(), hours, amount, fromDeposit, paidOn: toPay ? null : today() });
      for (const entry of entries) entry.invoiceId = id;
      return;
    }
    case "invoice paid": {
      const invoice = file.invoices.find(({ id }) => id === step.id);
      if (!invoice || invoice.paidOn) return refuse("This invoice is already paid.");
      invoice.paidOn = today();
      return;
    }
    case "deadline":
      file.deadlines.push({ id: `d${file.deadlines.length + 1}`, title: step.title, on: step.on, addedBy: person.id, confirmedBy: null, doneOn: null });
      return;
    case "confirm deadline":
    case "finish deadline": {
      const deadline = file.deadlines.find(({ id }) => id === step.id);
      if (!deadline || deadline.doneOn) return refuse("This is already done.");
      if (step.do === "finish deadline") {
        deadline.doneOn = today();
        return;
      }
      if (deadline.confirmedBy) refuse("Somebody has already confirmed this date.");
      if (!canConfirm(person, deadline)) refuse("Somebody else has to confirm a date you added.");
      deadline.confirmedBy = person.id;
    }
  }
}

