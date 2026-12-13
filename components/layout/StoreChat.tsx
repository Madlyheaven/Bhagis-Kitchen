"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowUpRight, BookOpen, ChefHat, X } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { useAppMode } from "@/lib/app-mode";
import {
  boundedChatHistory, CHAT_COPY, CHAT_LANGUAGES, CHAT_QUESTION_LIMIT, CHAT_REPLY_LIMIT,
  type ChatLanguage, type StoreChatReply,
} from "@/lib/store-chat";
import { OPEN_MENU_CATALOG_EVENT } from "./MenuCatalog";

type Turn = { question: string; reply: StoreChatReply; language: ChatLanguage };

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

const prompts = {
  en: ["Can you deliver to me?", "Any offers today?"],
  te: ["మా ఊరికి డెలివరీ చేస్తారా?", "ఈరోజు ఆఫర్లు ఏమున్నాయి?"],
  hi: ["क्या मेरे शहर में डिलीवरी होगी?", "आज कौन-से ऑफ़र हैं?"],
} as const;

function ReplyLinks({ links, language, onNavigate }: {
  links: StoreChatReply["links"];
  language: ChatLanguage;
  onNavigate: () => void;
}) {
  const items = links.map(({ href, label, group }, index) => (
    <div key={href}>
      {group && group !== links[index - 1]?.group && (
        <p className="mt-2 text-xs font-bold text-[#23382C]">{group}</p>
      )}
      <Link href={href} prefetch={group ? false : undefined} onClick={onNavigate} className="flex min-h-8 w-fit items-center gap-1 font-semibold text-[#215D41] underline decoration-[#A2C4AE] underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2">
        {href === "/contact-us" ? CHAT_COPY[language].contact : label} <ArrowUpRight aria-hidden="true" className="shrink-0" size={14} />
      </Link>
    </div>
  ));

  if (links.length <= 4) return items;
  return (
    <details className="rounded-lg bg-[#EEF5EC] px-3 py-2">
      <summary className="cursor-pointer font-semibold text-[#215D41]">{CHAT_COPY[language].more} ({links.length})</summary>
      <div className="mt-1">{items}</div>
    </details>
  );
}

export function StoreChat() {
  const { isRedZone } = useAppMode();
  const { isCartOpen } = useCart();
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [language, setLanguage] = useState<ChatLanguage | null>(null);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [error, setError] = useState("");
  const busy = Boolean(pendingQuestion);
  const copy = CHAT_COPY[language ?? "en"];
  const chatVisible = open && !isCartOpen;
  const showWelcome = pathname === "/" && !open && !isCartOpen && welcomeVisible;
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const latestReply = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const welcomeSeen = useRef(false);

  useEffect(() => {
    if (pathname !== "/" || open || isCartOpen || welcomeSeen.current) return;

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
  }, [pathname, open, isCartOpen]);

  useEffect(() => {
    if (!chatVisible && !showWelcome) return;
    if (chatVisible) closeButton.current?.focus();
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (chatVisible) {
        setOpen(false);
        launcher.current?.focus();
      } else {
        setWelcomeVisible(false);
      }
    }
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [chatVisible, showWelcome]);

  useEffect(() => {
    const log = transcript.current;
    const reply = latestReply.current;
    if (!chatVisible || !log) return;

    if (!busy && !error && reply && reply.offsetHeight > log.clientHeight - 16) {
      log.scrollTop += reply.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
    } else {
      log.scrollTop = log.scrollHeight;
    }
  }, [chatVisible, turns, busy, error]);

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
    if (!language || !question || sending.current) return;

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
          language,
          history: boundedChatHistory(turns).map(({ question, reply }) => ({
            question,
            answer: reply.text.slice(0, CHAT_REPLY_LIMIT),
            sources: reply.sources,
          })),
          store: isRedZone ? "food" : "shelf",
          page: pathname.match(/^\/(?:products|food)\/[a-z0-9-]+(?=\/?$)/)?.[0],
        }),
      });

      if (response.status === 429) {
        setError(copy.rate);
        return;
      }
      if (!response.ok) throw new Error("Chat request failed");

      const reply: StoreChatReply = await response.json();
      setTurns((current) => [...current, { question, reply, language }]);
      sent = true;
    } catch {
      setError(copy.connection);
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

  if (isCartOpen) return null;

  return (
    <div
      data-floating-actions
      className={`fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:right-[max(1.5rem,env(safe-area-inset-right))] sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] ${open ? "z-[55]" : "z-50"}`}
    >
      {open && (
        <section
          id="kitchen-chat-panel"
          role="dialog"
          aria-labelledby="kitchen-chat-title"
          lang={language ?? "en"}
          className={`absolute right-0 bottom-full mb-3 flex max-h-[calc(100dvh-7rem-env(safe-area-inset-bottom))] w-[min(23rem,calc(100vw-1.5rem-env(safe-area-inset-right)))] flex-col overflow-hidden rounded-[26px] border border-[#CBD9C6] bg-[#FFFCF5] text-[#23382C] shadow-[0_16px_64px_-14px_#102C2670] ${language ? "h-[31rem]" : ""}`}
        >
          <header className="relative flex shrink-0 items-center gap-3 overflow-hidden bg-[#1B4332] px-4 py-3 text-[#FFFCF5]">
            <span aria-hidden="true" className="pointer-events-none absolute -top-24 right-8 size-52 rounded-full bg-[#478164]/30 blur-2xl" />
            <ChefAvatar />
            <div className="relative min-w-0 flex-1">
              <h2 id="kitchen-chat-title" className="font-serif text-lg font-semibold leading-tight sm:text-xl">Chitti</h2>
              <p className="truncate text-xs text-[#D9EBDC] max-[360px]:hidden">Bhagi’s Kitchen</p>
            </div>
            {language && (
              <select aria-label="Chat language" disabled={busy} value={language} onChange={(event) => {
                setLanguage(event.target.value as ChatLanguage);
                setError("");
              }} className="relative max-w-24 rounded-full border border-white/30 bg-[#1B4332] px-2 py-1.5 text-xs text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8D89C]">
                {CHAT_LANGUAGES.map((value) => <option key={value} value={value} lang={value}>{CHAT_COPY[value].name}</option>)}
              </select>
            )}
            <button ref={closeButton} type="button" aria-label="Close Chitti" onClick={() => closeChat()} className="relative grid size-11 shrink-0 place-items-center rounded-full text-white/85 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8D89C]">
              <X size={19} />
            </button>
          </header>

          <div ref={transcript} role="log" aria-label="Chitti messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed">
            <p className="w-fit max-w-[92%] rounded-2xl rounded-tl-sm border border-[#E2E7D9] bg-white px-3 py-2.5">
              {language ? copy.intro : (
                <>Hi, I’m Chitti, your little helper at Bhagi’s Kitchen.<span className="mt-1 block text-[#526456]">Pick a language and let’s chat.</span></>
              )}
            </p>
            {!language && (
              <div role="group" aria-label="Choose a language" className="flex flex-wrap gap-2">
                {CHAT_LANGUAGES.map((value) => (
                  <button key={value} type="button" lang={value} onClick={() => { setLanguage(value); closeButton.current?.focus(); }} className="min-h-10 rounded-full bg-[#1B4332] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#28664B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]">
                    {CHAT_COPY[value].name}
                  </button>
                ))}
              </div>
            )}
            {language && !turns.length && !busy && !error && (
              <div className="flex flex-wrap gap-2">
                {prompts[language].map((prompt) => (
                  <button key={prompt} type="button" onClick={() => { closeButton.current?.focus(); void ask(prompt); }} className="min-h-10 rounded-full border border-[#C5D6C7] bg-[#EEF5EC] px-3 py-2 text-left text-xs font-semibold text-[#1B4332] hover:bg-[#DDEDDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]">
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {turns.map(({ question, reply, language: replyLanguage }, index) => (
              <div key={index} className="space-y-3">
                <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-tr-sm bg-[#1B4332] px-3 py-2.5 text-white">{question}</p>
                <div ref={index === turns.length - 1 ? latestReply : undefined} className="w-fit max-w-[94%] space-y-2 rounded-2xl rounded-tl-sm border border-[#E2E7D9] bg-white px-3 py-2.5">
                  <p lang={replyLanguage} className="whitespace-pre-wrap wrap-anywhere">{reply.text}</p>
                  <ReplyLinks links={reply.links} language={replyLanguage} onNavigate={() => closeChat(false)} />
                </div>
              </div>
            ))}
            {busy && (
              <>
                <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-tr-sm bg-[#1B4332] px-3 py-2.5 text-white">{pendingQuestion}</p>
                <p className="text-xs font-medium text-[#45624E]">{copy.thinking}</p>
              </>
            )}
            {error && (
              <div className="rounded-xl bg-[#F9EDDF] px-3 py-2 text-[#6D3F28]">
                <p>{error}</p>
                <Link href="/contact-us" onClick={() => closeChat(false)} className="font-semibold underline underline-offset-4">{copy.contact}</Link>
              </div>
            )}
          </div>

          {language && <form onSubmit={onSubmit} className="shrink-0 border-t border-[#DEE7D8] bg-white px-3 pt-2">
            <div className="flex gap-2">
              <input
                aria-label={copy.placeholder}
                value={draft}
                maxLength={CHAT_QUESTION_LIMIT}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={copy.placeholder}
                className="h-11 min-w-0 flex-1 rounded-full border border-[#CBD9C6] bg-[#FFFCF5] px-4 text-base placeholder:text-[#526456] focus-visible:outline-2 focus-visible:outline-[#28664B]"
              />
              <button type="submit" aria-label="Send question" disabled={busy || !draft.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#1B4332] text-white hover:bg-[#28664B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] disabled:bg-[#E3EBE2] disabled:text-[#536C5C]">
                <ArrowUp size={20} aria-hidden="true" />
              </button>
            </div>
          </form>}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-white px-3 py-1">
            {language && <p className="px-1 text-xs text-[#526456]">{copy.privacy}</p>}
            <button
              type="button"
              aria-label="Browse menu catalog"
              title="Browse menu catalog"
              onClick={() => {
                closeChat(false);
                window.dispatchEvent(new Event(OPEN_MENU_CATALOG_EVENT));
              }}
              className="ml-auto inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold text-[#215D41] hover:bg-[#EEF5EC] focus-visible:outline-2 focus-visible:outline-[#1B4332]"
            >
              <BookOpen aria-hidden="true" size={16} />
              {!language && <span>Browse menu</span>}
            </button>
          </div>
        </section>
      )}

      {showWelcome && (
        <div id="kitchen-chat-welcome" role="tooltip" className="pointer-events-none absolute right-0 bottom-full mb-3 w-56 max-w-[calc(100vw-1.5rem-env(safe-area-inset-right))] rounded-2xl border border-[#DEC895] bg-[#FFFCF2] px-3.5 py-2.5 text-[#23382C] shadow-[0_10px_28px_-8px_#172E2355]">
          <span aria-hidden="true" className="absolute right-[25px] -bottom-[5px] size-[9px] rotate-45 border-b border-r border-[#DEC895] bg-[#FFFCF2]" />
          <p className="font-serif text-sm font-bold">Need a hand?</p>
          <p className="mt-0.5 text-xs leading-[1.45] text-[#405B48]">Tap Chitti to ask about our menu, offers or delivery.</p>
        </div>
      )}
      <LiquidMetalButton
        ref={launcher}
        data-floating-actions-trigger
        type="button"
        size="md"
        tone={isRedZone ? "red" : "green"}
        reducedMotion={Boolean(prefersReducedMotion)}
        aria-label={open ? "Close Chitti chat" : "Chat with Chitti"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "kitchen-chat-panel" : undefined}
        aria-describedby={showWelcome ? "kitchen-chat-welcome" : undefined}
        onClick={toggleChat}
      >
        {open ? <X aria-hidden="true" className="size-5" strokeWidth={2.4} /> : (
          <span aria-hidden="true" className="flex flex-col items-center">
            <span className="text-[8px] font-black uppercase leading-none tracking-[0.2em] opacity-85">Ask</span>
            <span className="mt-1 font-serif text-[12px] font-black leading-none tracking-[0.07em]">CHITTI</span>
          </span>
        )}
      </LiquidMetalButton>
    </div>
  );
}
