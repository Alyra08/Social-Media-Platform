import type { Db } from "@/db/client";
import { getSetting, setSetting } from "./system";
import { PROFILE_IDS } from "./profile-checks";

export async function getProfileDone(db: Db): Promise<string[]> {
  return (await getSetting(db, "profileChecks")).filter((id) => PROFILE_IDS.has(id));
}

export async function setProfileDone(db: Db, id: string, done: boolean) {
  if (!PROFILE_IDS.has(id)) throw new Error("That isn't one of the profile checks.");
  const rest = (await getProfileDone(db)).filter((x) => x !== id);
  await setSetting(db, "profileChecks", done ? [...rest, id] : rest);
}
