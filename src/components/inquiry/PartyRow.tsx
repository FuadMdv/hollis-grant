import { X } from "lucide-react";
import { partyNote } from "@/lib/party";
import { PARTY_ROLES, type Party } from "@/lib/types";

type PartyRowProps = {
  party: Party;
  onChange: (changes: Partial<Party>) => void;
  onRemove: () => void;
  /** Called with true while the pointer or the cursor is in this row. */
  onActive: (isActive: boolean) => void;
};

/** One name with its kind and its part in the inquiry. */
export function PartyRow({ party, onChange, onRemove, onActive }: PartyRowProps) {
  return (
    <div
      className="party"
      onMouseEnter={() => onActive(true)}
      onMouseLeave={() => onActive(false)}
      onFocus={() => onActive(true)}
      onBlur={() => onActive(false)}
    >
      <input className="input" aria-label="Name" value={party.name} maxLength={120} onChange={(e) => onChange({ name: e.target.value })} />
      <select aria-label="Person or company" value={party.kind} onChange={(e) => onChange({ kind: e.target.value as Party["kind"] })}>
        <option value="person">Person</option>
        <option value="company">Company</option>
      </select>
      <select aria-label="Part in the inquiry" value={party.role} onChange={(e) => onChange({ role: e.target.value as Party["role"] })}>
        {PARTY_ROLES.map((role) => <option key={role} value={role}>{partyNote(role)}</option>)}
      </select>
      <button type="button" className="btn btn-square" aria-label={`Remove ${party.name || "this name"}`} onClick={onRemove}><X /></button>
    </div>
  );
}
