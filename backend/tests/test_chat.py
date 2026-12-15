import json
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.chat import ChatReply
from app.main import app

EMPTY_PARTY = {"company": None, "name": None, "title": None, "noticeAddress": None}

MODEL_ANSWER = {
    "reply": "Got it: Delaware law. Which courts should hear disputes?",
    "update": {
        "purpose": None,
        "effectiveDate": None,
        "mndaTermKind": "expires",
        "mndaTermYears": 3,
        "confidentialityKind": None,
        "confidentialityYears": None,
        "governingLaw": "Delaware",
        "jurisdiction": None,
        "modifications": None,
        "party1": {**EMPTY_PARTY, "company": "Acme Corp"},
        "party2": EMPTY_PARTY,
    },
}

CONVERSATION = [
    {"role": "assistant", "content": "Which state's laws should govern the NDA?"},
    {"role": "user", "content": "Delaware, for 3 years. We are Acme Corp."},
]


def test_chat_sends_the_conversation_to_the_model_and_returns_its_answer(monkeypatch):
    sent = {}

    def completion(**arguments):
        sent.update(arguments)
        message = SimpleNamespace(content=json.dumps(MODEL_ANSWER))
        return SimpleNamespace(choices=[SimpleNamespace(message=message)])

    monkeypatch.setattr("app.chat.completion", completion)

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json={"messages": CONVERSATION, "values": {"governingLaw": "", "mndaTermYears": "1"}},
        )

    assert response.status_code == 200
    assert response.json() == MODEL_ANSWER

    instructions, *conversation = sent["messages"]
    assert instructions["role"] == "system"
    assert '"mndaTermYears": "1"' in instructions["content"]
    assert conversation == CONVERSATION
    assert sent["response_format"] is ChatReply


def test_the_model_is_asked_for_the_field_names_of_the_frontend():
    update = ChatReply.model_json_schema()["$defs"]["NdaUpdate"]

    assert "mndaTermYears" in update["required"]
    assert "mnda_term_years" not in update["properties"]
