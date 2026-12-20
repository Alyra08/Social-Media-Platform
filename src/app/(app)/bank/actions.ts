"use server";
import { redirect } from "next/navigation";
import { act } from "@/lib/flash";
import { createBank, deleteBank, draftBankItems, scheduleBank, sendBankForApproval, setItemSkipped, updateItemIdea } from "@/lib/content-bank";

const PATHS = (id?: string) => ["/bank", ...(id ? [`/bank/${id}`] : []), "/planner", "/content", "/design", "/publishing", "/"];

/** Plan a new bank of evergreen ideas (nothing is drafted yet). */
export async function createBankAction(f: FormData) {
  let id = "";
  await act(
    "editor",
    async ({ db, user }) => {
      id = await createBank(db, user, {
        name: String(f.get("name") ?? ""),
        start: new Date(`${String(f.get("start") ?? "")}T09:00:00+10:00`),
        weeks: Number(f.get("weeks")),
        ideasPerWeek: Number(f.get("perWeek")),
        sizes: f.getAll("sizes").map(String),
        style: String(f.get("style") ?? "auto"),
        focus: String(f.get("focus") ?? ""),
      });
    },
    PATHS(),
  );
  if (id) redirect(`/bank/${id}`);
}

/** Draft the next n planned ideas as post sets. */
export async function draftBankAction(bankId: string, f: FormData) {
  await act(
    "editor",
    async ({ db, user }) => {
      const r = await draftBankItems(db, user, bankId, Number(f.get("count")) || 1);
      const left = r.remaining ? ` ${r.remaining} still to draft.` : " Every idea is drafted.";
      return `${r.drafted} ${r.drafted === 1 ? "idea" : "ideas"} drafted.${left}${r.problems.length ? ` Not drafted: ${r.problems.slice(0, 3).join("; ")}.` : ""}`;
    },
    PATHS(bankId),
  );
}

export async function sendBankAction(bankId: string) {
  await act(
    "editor",
    async ({ db, user }) => {
      const r = await sendBankForApproval(db, user, bankId);
      if (!r.sent && !r.problems.length) return "Nothing new to send. Draft more ideas first, or approve what's waiting.";
      return `${r.sent} posts sent for approval.${r.problems.length ? ` Not sent: ${r.problems.slice(0, 3).join("; ")}.` : ""}`;
    },
    PATHS(bankId),
  );
}

export async function scheduleBankAction(bankId: string) {
  await act(
    "owner",
    async ({ db, user }) => {
      const r = await scheduleBank(db, user, bankId);
      if (!r.scheduled) return r.waiting ? `Nothing scheduled yet: ${r.waiting} posts still need content and design approval.` : "Everything approved is already scheduled.";
      return `${r.scheduled} posts scheduled in their planned weeks.${r.waiting ? ` ${r.waiting} still waiting for approval.` : ""}`;
    },
    PATHS(bankId),
  );
}

export async function skipItemAction(bankId: string, itemId: string, skip: boolean) {
  await act("editor", async ({ db, user }) => setItemSkipped(db, user, itemId, skip), PATHS(bankId));
}

export async function editItemAction(bankId: string, itemId: string, f: FormData) {
  await act(
    "editor",
    async ({ db, user }) => {
      await updateItemIdea(db, user, itemId, String(f.get("title") ?? ""), String(f.get("angle") ?? ""));
      return "Idea updated.";
    },
    PATHS(bankId),
  );
}

export async function deleteBankAction(bankId: string, withUnsentDrafts: boolean) {
  await act(
    "owner",
    async ({ db, user }) => {
      const r = await deleteBank(db, user, bankId, { withUnsentDrafts });
      return withUnsentDrafts
        ? `Plan deleted, with ${r.removed} unsent ${r.removed === 1 ? "draft" : "drafts"}. Anything already sent for approval is still in the studio.`
        : "Plan deleted. Posts drafted from it are still in the studio.";
    },
    PATHS(),
  );
  redirect("/bank");
}
