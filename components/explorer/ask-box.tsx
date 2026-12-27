"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ask, EXAMPLES, offers } from "@/lib/ask/ask";
import { EVERYTHING } from "@/lib/engine/filter";
import { setView, type View } from "@/lib/view/state";

/** Understands questions such as "failed bank transfers in Germany since October". */
export function AskBox({ view }: { view: View }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    // The slash key jumps into the box, as in many tools.
    const jump = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || /INPUT|TEXTAREA|SELECT/.test(target.tagName)) {
        return;
      }
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", jump);
    return () => window.removeEventListener("keydown", jump);
  }, []);

  const words = text.trim() ? offers(text) : [];
  const list = text.trim()
    ? words.map((word) => text.replace(/[^\s]*$/, "") + word)
    : EXAMPLES;

  const go = (question: string) => {
    const { filter, by, colour, unknown, known } = ask(question);
    if (!known) {
      setProblem(
        unknown.length
          ? `I don't know ${unknown.map((word) => `"${word}"`).join(", ")}. Try a country, a plan, a month or an amount.`
          : "Try a country, a plan, a month or an amount.",
      );
      return;
    }
    setProblem(
      unknown.length
        ? `I left out ${unknown.map((word) => `"${word}"`).join(", ")}.`
        : "",
    );
    setView({
      filter: { ...EVERYTHING, ...filter },
      by: by ?? view.by,
      colour: colour ?? view.colour,
    });
    setText(question);
    setOpen(false);
    setAt(-1);
  };

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        go(at >= 0 && list[at] ? list[at] : text);
      }}
    >
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label="Ask a question about the payments"
        aria-expanded={open && list.length > 0}
        aria-controls={`${id}list`}
        aria-activedescendant={at >= 0 ? `${id}${at}` : undefined}
        aria-describedby={`${id}problem`}
        autoComplete="off"
        spellCheck={false}
        placeholder="Ask: failed bank transfers in Germany"
        value={text}
        className="w-full field pr-14"
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setAt(-1);
          setProblem("");
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          setOpen(true);
          const step = event.key === "ArrowDown" ? 1 : -1;
          setAt((now) => (now + step + list.length + 1) % (list.length + 1));
        }}
      />
      <button
        type="submit"
        className="absolute inset-y-0 right-0 px-3.5 pt-0.5 font-semibold hover:underline hover:underline-offset-4"
      >
        Ask
      </button>
      {open && list.length > 0 && (
        <ul
          id={`${id}list`}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1.5 rounded border border-line bg-deep py-1.5 shadow-xl"
        >
          {list.map((line, i) => (
            <li
              key={line}
              id={`${id}${i}`}
              role="option"
              aria-selected={i === at}
              className="cursor-pointer px-3.5 pt-1.5 pb-1 hover:bg-fold aria-selected:bg-fold"
              onPointerDown={(event) => {
                event.preventDefault();
                go(line);
              }}
            >
              {line}
            </li>
          ))}
        </ul>
      )}
      <p
        id={`${id}problem`}
        role="status"
        className={`absolute inset-x-0 top-full z-20 mt-1.5 rounded border border-line bg-deep px-3.5 pt-2.5 pb-2 shadow-xl ${problem && !open ? "" : "hidden"}`}
      >
        {problem}
      </p>
    </form>
  );
}
