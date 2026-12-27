"use server";
import { act } from "@/lib/flash";
import { setProfileDone } from "@/lib/profile";

export async function toggleProfileAction(id: string, done: boolean) {
  await act("editor", async ({ db }) => setProfileDone(db, id, done), ["/profile", "/"]);
}
