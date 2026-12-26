"use server";
import { act } from "@/lib/flash";
import { setOutletMark, type OutletStatus } from "@/lib/outlets";

/** Mark an outlet as sent or published, or clear the mark. */
export async function markOutletAction(id: string, status: OutletStatus | null) {
  await act("editor", async ({ db }) => setOutletMark(db, id, status), ["/get-published", "/"]);
}
