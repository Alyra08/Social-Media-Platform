"use server";
import { act } from "@/lib/flash";
import { audit } from "@/lib/system";
import { setFindingStatus, type FindingStatus } from "@/lib/alignment";
import { giveStrategyToAva, saveMoney, saveYearPage, setKindDone, setTaskDone } from "@/lib/strategy";

/** Tick or untick one step of the plan. */
export async function toggleTaskAction(id: string, done: boolean) {
  await act("editor", async ({ db }) => setTaskDone(db, id, done), ["/strategy"]);
}

/** Tick or untick one of this week's kindnesses. */
export async function toggleKindAction(id: string, done: boolean) {
  await act("editor", async ({ db }) => setKindDone(db, id, done), ["/strategy"]);
}

/** Mark one of the daily findings as done, not for SBF, or open again. */
export async function findingStatusAction(id: string, status: FindingStatus | null) {
  await act("editor", async ({ db }) => setFindingStatus(db, id, status), ["/strategy"]);
}

/** Save the owner's own prices, costs and numbers. */
export async function saveMoneyAction(plan: unknown) {
  await act(
    "owner",
    async ({ db, user }) => {
      await saveMoney(db, plan);
      await audit(db, user, "strategy.money", "settings");
      return "Your numbers are saved.";
    },
    ["/strategy"],
  );
}

/** Save 2027 on one page. */
export async function saveYearPageAction(f: FormData) {
  await act(
    "owner",
    async ({ db, user }) => {
      await saveYearPage(db, Object.fromEntries(f));
      await audit(db, user, "strategy.year_page", "settings");
      return "Your year is saved. Change it whenever it stops being true.";
    },
    ["/strategy"],
  );
}

/** Add the weekly rhythm and care rules to Ava's instructions. The owner's own instructions are kept. */
export async function strategyToAvaAction() {
  await act(
    "owner",
    async ({ db, user }) => {
      await giveStrategyToAva(db);
      await audit(db, user, "ava.strategy", "settings");
      return "Ava has the strategy. She follows it from her next draft, and you can edit it on her page.";
    },
    ["/strategy", "/ava"],
  );
}
