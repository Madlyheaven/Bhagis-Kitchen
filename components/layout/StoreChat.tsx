"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, ChefHat, MessageCircleMore, X } from "lucide-react";
import { useAppMode } from "@/lib/app-mode";
import { CHAT_QUESTION_LIMIT, type StoreChatReply } from "@/lib/store-chat";

type Turn = { question: string; reply: StoreChatReply };

const WELCOME_SEEN_KEY = "bhagi-kitchen-chat-welcome-seen";

function markWelcomeSeen() {
  try {
    window.localStorage.setItem(WELCOME_SEEN_KEY, "1");
  } catch {
    // The component tracks the welcome in memory when storage is unavailable.
  }
}

function ChefAvatar() {
  return (
    <span aria-hidden="true" className="relative block size-11 shrink-0 overflow-hidden rounded-full bg-[#F8DB98] shadow-[inset_0_-3px_0_#BA66262B]">
      <span className="absolute -right-2 -top-3 size-10 rounded-full bg-[#FFF3CA]/75" />
      <span className="absolute bottom-[2px] left-1/2 size-3 -translate-x-1/2 rotate-45 rounded-[3px] bg-[#347956]" />
      <span className="absolute left-1/2 top-[17px] h-[20px] w-[24px] -translate-x-1/2 rounded-[42%_42%_47%_47%] bg-[#C47B4F] shadow-[inset_0_-2px_0_#A45C39]">
        <span className="absolute left-[6px] top-[6px] size-[3px] rounded-full bg-[#38251D] shadow-[9px_0_0_#38251D]" />
        <span className="absolute left-[3px] top-[10px] h-[3px] w-[5px] rounded-full bg-[#DE8C73] shadow-[13px_0_0_#DE8C73]" />
        <span className="absolute left-1/2 top-[10px] h-[5px] w-[7px] -translate-x-1/2 rounded-b-full border-b-[1.5px] border-[#38251D]" />
      </span>
      <ChefHat className="absolute left-1/2 top-[2px] size-[22px] -translate-x-1/2 -rotate-[7deg] fill-[#FFF9ED] text-[#513625]" strokeWidth={1.3} />
    </span>
  );
}

const foodPrompts = ["Where do you deliver fresh meals?", "When can I order lunch?"];
const shelfPrompts = ["Do you ship across India?", "What Shelf products do you sell?"];

export function StoreChat() {
  const { isRedZone } = useAppMode();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [error, setError] = useState("");
  const busy = Boolean(pendingQuestion);
  const showWelcome = pathname === "/" && !open && welcomeVisible;
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const latestReply = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const welcomeSeen = useRef(false);

  useEffect(() => {
    if (pathname !== "/" || open || welcomeSeen.current) return;

    let hideTimer: number | undefined;
    const showTimer = window.setTimeout(() => {
      try {
        if (window.localStorage.getItem(WELCOME_SEEN_KEY) === "1") {
          welcomeSeen.current = true;
          return;
        }
      } catch {
        // The welcome can still appear once during this visit.
      }

      welcomeSeen.current = true;
      markWelcomeSeen();
      setWelcomeVisible(true);
      hideTimer = window.setTimeout(() => setWelcomeVisible(false), 8_000);
    }, 500);

    return () => {
      window.clearTimeout(showTimer);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
        setWelcomeVisible(false);
      }
    };
  }, [pathname, open]);

  useEffect(() => {
    if (!open && !showWelcome) return;
    if (open) closeButton.current?.focus();
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (open) {
        setOpen(false);
        launcher.current?.focus();
      } else {
        setWelcomeVisible(false);
      }
    }
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [open, showWelcome]);

  useEffect(() => {
    const log = transcript.current;
    const reply = latestReply.current;
    if (!open || !log) return;

    if (!busy && !error && reply && reply.offsetHeight > log.clientHeight - 16) {
      log.scrollTop += reply.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
    } else {
      log.scrollTop = log.scrollHeight;
    }
  }, [open, turns, busy, error]);

  function closeChat(restoreFocus = true) {
    setOpen(false);
    if (restoreFocus) launcher.current?.focus();
  }

  function toggleChat() {
    if (open) {
      closeChat();
      return;
    }

    welcomeSeen.current = true;
    markWelcomeSeen();
    setOpen(true);
  }

  async function ask(value: string) {
    const question = value.trim();
    if (!question || sending.current) return;

    sending.current = true;
    setPendingQuestion(question);
    setError("");
    setDraft("");

    let sent = false;
    try {
      const response = await fetch("/api/store-chat", {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          question,
          previous: turns.at(-1)?.question,
          store: isRedZone ? "food" : "shelf",
          page: pathname.match(/^\/(?:products|food)\/[a-z0-9-]+(?=\/?$)/)?.[0],
        }),
      });

      if (response.status === 429) {
        setError("Please wait a minute and try again.");
        return;
      }
      if (!response.ok) throw new Error("Chat request failed");

      const reply: StoreChatReply = await response.json();
      setTurns((current) => [...current, { question, reply }]);
      sent = true;
    } catch {
      setError("Kitchen Chat couldn’t connect. Try again or contact the kitchen.");
    } finally {
      if (!sent) setDraft((current) => current || question);
      sending.current = false;
      setPendingQuestion("");
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  return (
    <div
      className={`fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] lg:left-6 ${open ? "z-[55]" : "z-[39]"}`}
    >
      {open && (
        <section
          id="kitchen-chat-panel"
          role="dialog"
          aria-labelledby="kitchen-chat-title"
          className="absolute bottom-full left-0 mb-3 flex h-[min(31rem,calc(100dvh-10.25rem))] w-[min(23rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[26px] border border-[#CBD9C6] bg-[#FFFCF5] text-[#23382C] shadow-[0_16px_64px_-14px_#102C2670] lg:h-[min(31rem,calc(100dvh-6.5rem))]"
        >
          <header className="relative flex shrink-0 items-center gap-3 overflow-hidden bg-[#1B4332] px-4 py-3 text-[#FFFCF5]">
            <span aria-hidden="true" className="pointer-events-none absolute -top-24 right-8 size-52 rounded-full bg-[#478164]/30 blur-2xl" />
            <ChefAvatar />
            <h2 id="kitchen-chat-title" className="relative flex-1 font-serif text-lg font-semibold">Kitchen Chat</h2>
            <button ref={closeButton} type="button" aria-label="Close Kitchen Chat" onClick={() => closeChat()} className="relative grid size-11 place-items-center rounded-full text-white/85 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8D89C]">
              <X size={19} />
            </button>
          </header>

          <div ref={transcript} role="log" aria-label="Kitchen Chat messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed">
            <p className="w-fit max-w-[92%] rounded-2xl rounded-tl-sm border border-[#E2E7D9] bg-white px-3 py-2.5">
              Hi! Ask me about Bhagi’s Kitchen’s menu, Shelf products, offers or delivery.
            </p>
            {!turns.length && !busy && !error && (
              <div className="flex flex-wrap gap-2">
                {(isRedZone ? foodPrompts : shelfPrompts).map((prompt) => (
                  <button key={prompt} type="button" onClick={() => { closeButton.current?.focus(); void ask(prompt); }} className="min-h-10 rounded-full border border-[#C5D6C7] bg-[#EEF5EC] px-3 py-2 text-left text-xs font-semibold text-[#1B4332] hover:bg-[#DDEDDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]">
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {turns.map(({ question, reply }, index) => (
              <div key={index} className="space-y-3">
                <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-tr-sm bg-[#1B4332] px-3 py-2.5 text-white">{question}</p>
                <div ref={index === turns.length - 1 ? latestReply : undefined} className="w-fit max-w-[94%] space-y-2 rounded-2xl rounded-tl-sm border border-[#E2E7D9] bg-white px-3 py-2.5">
                  <p className="whitespace-pre-wrap wrap-anywhere">{reply.text}</p>
                  {reply.links.map(({ href, label, group }, linkIndex) => (
                    <div key={href}>
                      {group && group !== reply.links[linkIndex - 1]?.group && (
                        <p className="pt-1 text-xs font-bold text-[#23382C]">{group}</p>
                      )}
                      <Link href={href} prefetch={group ? false : undefined} onClick={() => closeChat(false)} className="flex min-h-8 w-fit items-center gap-1 font-semibold text-[#215D41] underline decoration-[#A2C4AE] underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2">
                        {label} <ArrowUpRight aria-hidden="true" className="shrink-0" size={14} />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {busy && (
              <>
                <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-tr-sm bg-[#1B4332] px-3 py-2.5 text-white">{pendingQuestion}</p>
                <p className="text-xs font-medium text-[#45624E]">Looking that up…</p>
              </>
            )}
            {error && (
              <div className="rounded-xl bg-[#F9EDDF] px-3 py-2 text-[#6D3F28]">
                <p>{error}</p>
                <Link href="/contact-us" onClick={() => closeChat(false)} className="font-semibold underline underline-offset-4">Contact the kitchen</Link>
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="shrink-0 border-t border-[#DEE7D8] bg-white px-3 pb-2.5 pt-2">
            <div className="flex gap-2">
              <input
                aria-label="Ask Kitchen Chat a question"
                value={draft}
                maxLength={CHAT_QUESTION_LIMIT}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Ask the kitchen…"
                className="h-11 min-w-0 flex-1 rounded-full border border-[#CBD9C6] bg-[#FFFCF5] px-4 text-base placeholder:text-[#526456] focus-visible:outline-2 focus-visible:outline-[#28664B]"
              />
              <button type="submit" aria-label="Send question" disabled={busy || !draft.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#1B4332] text-white hover:bg-[#28664B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] disabled:bg-[#E3EBE2] disabled:text-[#536C5C]">
                <ArrowUp size={20} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 px-1 text-xs text-[#526456]">Keep personal and payment details out of chat.</p>
          </form>
        </section>
      )}

      {showWelcome && (
        <div id="kitchen-chat-welcome" role="tooltip" className="pointer-events-none absolute bottom-full left-0 mb-3 w-56 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#DEC895] bg-[#FFFCF2] px-3.5 py-2.5 text-[#23382C] shadow-[0_10px_28px_-8px_#172E2355]">
          <span aria-hidden="true" className="absolute -bottom-[5px] left-[22px] size-[9px] rotate-45 border-b border-r border-[#DEC895] bg-[#FFFCF2]" />
          <p className="font-serif text-sm font-bold">Need a hand?</p>
          <p className="mt-0.5 text-xs leading-[1.45] text-[#405B48]">Tap the chef to ask about our menu, offers or delivery.</p>
        </div>
      )}
      <button
        ref={launcher}
        type="button"
        aria-label={open ? "Close Kitchen Chat panel" : "Open Kitchen Chat"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "kitchen-chat-panel" : undefined}
        aria-describedby={showWelcome ? "kitchen-chat-welcome" : undefined}
        onClick={toggleChat}
        className="group flex items-center gap-2 rounded-full border border-[#AFC5A8] bg-[#1B4332] p-1.5 text-sm font-semibold text-[#FFFCF5] shadow-[0_6px_18px_#173A3050] hover:bg-[#28664B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] motion-safe:transition-colors sm:pr-4"
      >
        <span className="relative shrink-0 motion-safe:transition-transform motion-safe:group-hover:-rotate-6">
          <ChefAvatar />
          <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 grid size-[19px] place-items-center rounded-full border-2 border-[#1B4332] bg-[#FFFCF2] text-[#1B4332]">
            <MessageCircleMore size={11} strokeWidth={2.4} />
          </span>
        </span>
        <span className="hidden sm:inline">Kitchen Chat</span>
      </button>
    </div>
  );
}
