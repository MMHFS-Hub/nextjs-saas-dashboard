import type { Jobs } from "./worker";

type Job = keyof Jobs;
type Result<J extends Job> = Awaited<ReturnType<Jobs[J]>>;
type Input<J extends Job> = Parameters<Jobs[J]>[0];

let worker: Worker | null = null;
let next = 0;
const waiting = new Map<
  number,
  { done: (value: never) => void; failed: (error: Error) => void }
>();

function start() {
  const made = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  made.onmessage = ({ data }) => {
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) job?.failed(new Error(data.error));
    else job?.done(data.result as never);
  };
  made.onerror = (event) => {
    for (const job of waiting.values()) job.failed(new Error(event.message));
    waiting.clear();
  };
  return made;
}

/** Asks the worker, and waits for the answer. */
export function run<J extends Job>(
  job: J,
  input?: Input<J>,
): Promise<Result<J>> {
  worker ??= start();
  const id = ++next;
  return new Promise((done, failed) => {
    waiting.set(id, { done, failed });
    worker!.postMessage({ id, job, input });
  });
}

let opened: Promise<Result<"open">> | null = null;

/** The payments are made once, however many pages want them. */
export const open = () => (opened ??= run("open"));

/**
 * While somebody drags, there are more questions than answers. This only keeps
 * the newest one and drops the rest.
 */
export function newest<J extends Job>(
  job: J,
  onResult: (result: Result<J>, input: Input<J>) => void,
) {
  let busy = false;
  let pending: { input: Input<J> } | null = null;
  const go = async (input: Input<J>) => {
    busy = true;
    try {
      onResult(await run(job, input), input);
    } finally {
      busy = false;
      const { input: later } = pending ?? {};
      if (pending) {
        pending = null;
        void go(later as Input<J>);
      }
    }
  };
  return (input: Input<J>) => {
    if (busy) pending = { input };
    else void go(input);
  };
}
