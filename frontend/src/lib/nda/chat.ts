import type { MndaTermKind, ConfidentialityKind, NdaFormValues, PartyDetails } from "./types";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** New values for the agreement, as set by the assistant. `null` leaves a field as it is. */
export type NdaUpdate = {
  purpose: string | null;
  effectiveDate: string | null;
  mndaTermKind: MndaTermKind | null;
  mndaTermYears: number | null;
  confidentialityKind: ConfidentialityKind | null;
  confidentialityYears: number | null;
  governingLaw: string | null;
  jurisdiction: string | null;
  modifications: string | null;
  party1: PartyUpdate;
  party2: PartyUpdate;
};

type PartyUpdate = { [Key in keyof PartyDetails]: string | null };

export type ChatReply = { reply: string; update: NdaUpdate };

export const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'll help you prepare a Mutual NDA. To start, which two companies is it between, and what do they want to discuss or evaluate together?",
};

/** Sends the conversation and the current values to the assistant, and returns its answer. */
export async function sendChat(messages: ChatMessage[], values: NdaFormValues): Promise<ChatReply> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, values }),
  });
  if (!response.ok) {
    throw new Error(`The assistant answered with status ${response.status}.`);
  }
  return response.json();
}

/** The fields of an update that carry a value, as the text the form values hold. */
function changes(update: Record<string, string | number | null>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(update)
      .filter(([, value]) => value !== null)
      .map(([key, value]) => [key, String(value)]),
  );
}

/** The values of the agreement once the assistant's update is applied. */
export function applyNdaUpdate(values: NdaFormValues, update: NdaUpdate): NdaFormValues {
  const { party1, party2, ...terms } = update;
  return {
    ...values,
    ...changes(terms),
    party1: { ...values.party1, ...changes(party1) },
    party2: { ...values.party2, ...changes(party2) },
  };
}
