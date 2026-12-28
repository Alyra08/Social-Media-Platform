export type PublishInput = {
  postId: string;
  caption: string; // final platform-specific text incl. hashtags
  altText: string | null;
  imageUrl: string | null; // public URL of the approved creative (PNG)
  imageBytes: Buffer | null;
  imageMime?: string;
  format: string;
  idempotencyKey: string;
};

export type PublishResult =
  | { kind: "published"; externalId: string; url: string }
  | { kind: "manual"; instructions: string } // direct publishing not permitted for this format
  | { kind: "failed"; error: string; retryable: boolean };

export type AccountCredentials = {
  accessToken: string;
  refreshToken?: string | null;
  externalId?: string | null;
  handle: string;
};

export type MetricsSnapshot = {
  impressions?: number;
  reach?: number;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  clicks?: number;
  profileVisits?: number;
  watchTimeSeconds?: number;
};

/** Account-level results for one day (all content on the account, not only posts made in the studio). */
export type AccountDay = { date: string; followers?: number; newFollowers?: number; unfollows?: number; reach?: number; impressions?: number; profileVisits?: number; websiteClicks?: number };
export type { AudienceData } from "@/db/schema";

export type IncomingInteraction = {
  externalId: string;
  kind: "comment" | "mention" | "dm";
  author: string;
  text: string;
  postExternalId?: string;
  receivedAt?: Date;
};

export type OAuthConfig = {
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecretEnv: string;
  pkce?: boolean;
  /** Some networks take the app ID and secret as a header, never in the form. */
  tokenAuth?: "basic";
  extraAuthParams?: Record<string, string>;
};

export interface PlatformAdapter {
  id: string;
  name: string;
  /** "oauth" (official OAuth 2.0), "app_password" (e.g. Bluesky), or "sandbox". */
  auth: "oauth" | "app_password" | "sandbox";
  oauth?: OAuthConfig;
  /** Formats that may be published directly through the official API. */
  directFormats: string[];
  docsUrl: string;
  connect?(input: { handle: string; secret: string }): Promise<AccountCredentials>;
  /** Called after OAuth to look up the account id / handle. */
  identify?(accessToken: string): Promise<{ externalId: string; handle: string }>;
  publish(creds: AccountCredentials, input: PublishInput): Promise<PublishResult>;
  fetchMetrics?(creds: AccountCredentials, externalId: string): Promise<MetricsSnapshot>;
  /** Daily account totals since a date: followers, reach, impressions, profile visits, website clicks. */
  fetchAccountInsights?(creds: AccountCredentials, since: Date): Promise<AccountDay[]>;
  /** Who follows: age, gender, countries, cities and the hours they are online. */
  fetchAudience?(creds: AccountCredentials): Promise<import("@/db/schema").AudienceData>;
  fetchInteractions?(creds: AccountCredentials, since: Date): Promise<IncomingInteraction[]>;
  reply?(creds: AccountCredentials, interactionExternalId: string, text: string): Promise<void>;
}
