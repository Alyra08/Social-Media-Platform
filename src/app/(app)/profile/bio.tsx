"use client";
import { useState } from "react";
import { Notes } from "@/components/notes";
import { BIO_LIMIT, checkBio } from "@/lib/profile-checks";

export function BioCheck() {
  const [bio, setBio] = useState("");
  return (
    <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-2">
      <div>
        <label htmlFor="bio" className="label text-deepred">
          Your bio
        </label>
        <textarea id="bio" className="textarea mt-3 !rounded-[14px]" rows={5} maxLength={1000} value={bio} onChange={(e) => setBio(e.target.value)} aria-describedby="bio-count" />
        <p id="bio-count" className="mt-2 text-[14px] lining-nums">
          {bio.trim().length} of {BIO_LIMIT} characters
        </p>
      </div>
      <div aria-live="polite">{bio.trim() ? <Notes notes={checkBio(bio)} /> : <p className="rounded-[14px] bg-peach px-5 py-6 text-[15px] text-ink">Paste your bio to see what to keep and what to change. It isn&apos;t saved or sent anywhere.</p>}</div>
    </div>
  );
}
