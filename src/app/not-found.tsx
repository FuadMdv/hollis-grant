import { House } from "lucide-react";
import Link from "next/link";
import { Notice } from "@/components/Notice";
import "./(staff)/staff.css";

export default function NotFound() {
  return (
    <Notice title="Nothing is at this address" text="The link may be old, or a letter in it is missing.">
      <Link className="btn btn-primary" href="/"><House /> Home</Link>
    </Notice>
  );
}
