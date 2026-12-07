"use server";
import { act } from "@/lib/flash";
import { clearSandboxAnalytics, loadSandboxAnalytics, syncAllAnalytics } from "@/lib/data-sources";
import { audit } from "@/lib/system";

export async function syncNowAction() {
  await act(
    "editor",
    async ({ db }) => {
      const r = await syncAllAnalytics(db);
      return `Synced: ${r.accountsSynced} ${r.accountsSynced === 1 ? "account" : "accounts"}, ${r.adRows} ad results, ${r.webRows} website rows.`;
    },
    ["/plugins", "/analytics", "/"],
  );
}

export async function loadTestDataAction() {
  await act(
    "owner",
    async ({ db, user }) => {
      await loadSandboxAnalytics(db);
      await audit(db, user, "analytics.load_test_data", "analytics");
      return "Test data loaded. It's labelled as test data everywhere and is never mixed with real results.";
    },
    ["/plugins", "/analytics"],
  );
}

export async function clearTestDataAction() {
  await act(
    "owner",
    async ({ db, user }) => {
      await clearSandboxAnalytics(db);
      await audit(db, user, "analytics.clear_test_data", "analytics");
      return "Test data cleared.";
    },
    ["/plugins", "/analytics"],
  );
}
