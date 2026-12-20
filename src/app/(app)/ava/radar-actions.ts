"use server";
import { redirect } from "next/navigation";
import { act } from "@/lib/flash";
import { draftFromSignal, setSignalStatus } from "@/lib/trend-radar";

const PATHS = ["/ava", "/", "/create", "/planner"];

/** Draft a post set that joins the trend, then open it. */
export async function draftFromSignalAction(id: string) {
  let setId = "";
  await act("editor", async ({ db, user }) => {
    setId = await draftFromSignal(db, user, id);
  }, PATHS);
  if (setId) redirect(`/create/set/${setId}`);
}

export async function signalStatusAction(id: string, status: "seen" | "dismissed" | "new") {
  await act("editor", async ({ db, user }) => {
    await setSignalStatus(db, user, id, status);
    return status === "dismissed" ? "Trend dismissed. Ava won't suggest it again." : undefined;
  }, PATHS);
}
