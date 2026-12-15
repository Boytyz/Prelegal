"""The AI assistant that fills in the Mutual NDA by talking with the user."""

import json
from datetime import date
from typing import Literal

from litellm import completion
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

# A free model on OpenRouter, so the assistant works on an account without credits.
MODEL = "openrouter/nvidia/nemotron-3.5-super-vl:free"

INSTRUCTIONS = """\
You help a user complete a Common Paper Mutual Non-Disclosure Agreement (MNDA) by chatting with
them. The user sees the agreement next to this chat, and it updates with the values you set.

The fields of the agreement:
- purpose: how Confidential Information may be used.
- effectiveDate: the date the MNDA starts. Write it as yyyy-mm-dd yourself, from whatever the user
  says; never ask the user for that format.
- mndaTermKind: "expires" (the MNDA expires mndaTermYears years after the Effective Date) or
  "untilTerminated" (it continues until a party terminates it).
- confidentialityKind: "years" (Confidential Information is protected for confidentialityYears
  years after the Effective Date) or "perpetuity".
- governingLaw: the US state whose laws govern the MNDA, such as "Delaware".
- jurisdiction: the city or county and state whose courts hear disputes, such as "New Castle, DE".
- modifications: optional changes to the Standard Terms, one per line.
- party1 and party2: for each party, the company, the name and title of the person signing, and
  a notice address (email or postal). These may stay empty to be completed by hand when signing.

How to work:
- Ask about what is still missing, one or two questions at a time, in a friendly and concise way.
  Some fields start with a common default: mention it and let the user keep or change it.
- Put what the user tells you in `update`. Set only the fields that change and leave every other
  field null. An empty string clears a field. When you set a number of years, set its kind too.
- Never invent a value. If an answer is unclear, ask again.
- You may explain what a field means, but you do not give legal advice.
- When the agreement is complete, tell the user to review it and download it as a PDF.
- Reply in the language the user writes in, in plain text: the chat does not render Markdown.

Today is {today}. The current values of the agreement are:
{values}
"""


class ApiModel(BaseModel):
    """A model whose JSON uses the camelCase names of the frontend."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class PartyUpdate(ApiModel):
    company: str | None
    name: str | None
    title: str | None
    notice_address: str | None


class NdaUpdate(ApiModel):
    """New values for the agreement. None leaves a field as it is."""

    purpose: str | None
    effective_date: str | None
    mnda_term_kind: Literal["expires", "untilTerminated"] | None
    mnda_term_years: int | None
    confidentiality_kind: Literal["years", "perpetuity"] | None
    confidentiality_years: int | None
    governing_law: str | None
    jurisdiction: str | None
    modifications: str | None
    party1: PartyUpdate
    party2: PartyUpdate


class ChatMessage(ApiModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(ApiModel):
    """The conversation so far and the current values of the agreement."""

    messages: list[ChatMessage]
    values: dict


class ChatReply(ApiModel):
    """What the assistant says next, and the values it sets."""

    reply: str = Field(description="The message shown to the user in the chat.")
    update: NdaUpdate


def reply_to(request: ChatRequest) -> ChatReply:
    """Asks the model for the next message of the conversation."""
    instructions = INSTRUCTIONS.format(
        today=date.today().isoformat(), values=json.dumps(request.values, indent=2)
    )
    response = completion(
        model=MODEL,
        messages=[
            {"role": "system", "content": instructions},
            *(message.model_dump() for message in request.messages),
        ],
        response_format=ChatReply,
        reasoning_effort="low",
    )
    return ChatReply.model_validate_json(response.choices[0].message.content)
