"use client";

import { House, RotateCw } from "lucide-react";
import Link from "next/link";
import { Notice } from "@/components/Notice";
import "./(staff)/staff.css";

/** Shown when a page cannot be made, for example while the database is away. The error itself is in the server log. */
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  return (
    <Notice title="This page did not load" text={`What you saved before is still there. Please try again in a minute.${error.digest ? ` If it goes on, give your office this code: ${error.digest}.` : ""}`}>
      <button className="btn btn-primary" onClick={() => window.location.reload()}><RotateCw /> Try again</button>
      <Link className="btn" href="/"><House /> Home</Link>
    </Notice>
  );
}
