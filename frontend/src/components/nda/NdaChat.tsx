import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { applyNdaUpdate, GREETING, sendChat, type ChatMessage } from "@/lib/nda/chat";
import type { NdaFormValues } from "@/lib/nda/types";

type Status = "idle" | "waiting" | "failed";

type Props = {
  values: NdaFormValues;
  onChange: (values: NdaFormValues) => void;
};

/** The conversation with the AI assistant, which fills in the agreement from the answers. */
export function NdaChat({ values, onChange }: Props) {
  const [messages, setMessages] = useState([GREETING]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // Keeps the latest message in view.
    list.current!.scrollTop = list.current!.scrollHeight;
  }, [messages, status]);

  const text = draft.trim();
  const canSend = text !== "" && status !== "waiting";

  async function send() {
    const conversation: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(conversation);
    setDraft("");
    setStatus("waiting");
    try {
      const { reply, update } = await sendChat(conversation, values);
      setMessages([...conversation, { role: "assistant", content: reply }]);
      onChange(applyNdaUpdate(values, update));
      setStatus("idle");
    } catch (error) {
      console.error("The assistant could not answer", error);
      // Hand the message back to the user, so it can be sent again.
      setMessages(messages);
      setDraft(text);
      setStatus("failed");
    }
  }

  function sendOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) send();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ol
        ref={list}
        aria-label="Conversation"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
      >
        {messages.map((message, index) => (
          <li
            key={index}
            className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
              message.role === "user"
                ? "ml-auto bg-sky-700 text-white"
                : "bg-slate-100 text-slate-900"
            }`}
          >
            <span className="sr-only">{message.role === "user" ? "You: " : "Assistant: "}</span>
            {message.content}
          </li>
        ))}
        {status === "waiting" && (
          <li role="status" className="text-sm text-slate-500">
            The assistant is writing…
          </li>
        )}
      </ol>

      <form
        className="border-t border-slate-200 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        {status === "failed" && (
          <p role="alert" className="mb-2 text-sm text-red-700">
            The assistant could not answer. Please try again.
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            aria-label="Your message"
            rows={2}
            placeholder="Type your answer…"
            className="block w-full resize-none rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={sendOnEnter}
          />
          <button
            type="submit"
            disabled={!canSend}
            className="rounded-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
