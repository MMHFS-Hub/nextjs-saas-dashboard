# Daana: a dashboard that shows one million payments, one grain for each

Most dashboards draw bars that stand for the data. Here the bars **are** the data: every payment is a grain, and a million of them move to answer your question. Point at one and you see who paid, how much and when.

**[Open the live dashboard](https://mmhfs-hub.github.io/nextjs-saas-dashboard/)**

[![One million grains fly from columns by week to countries, to the hours of a week, to amounts, and back](docs/daana.webp)](https://mmhfs-hub.github.io/nextjs-saas-dashboard/)

> Demo project. The company, its customers and all payments are made up, and they are made in your browser.

## What you can do in it

- **Arrange a million payments** by week, country, amount, hour, plan or loyalty, and watch them run to their new places
- **Ask in plain words:** "failed bank transfers in Germany since October over $100"
- **See what was unusual.** The dashboard finds odd days by itself and says what the payments behind them have in common
- **Look at a single payment** with the loupe, in the middle of a million
- **Click on anything to filter it.** Every list counts along, and every picture has a link that you can share
- **Export what you see** as a file for Excel
- **Search 84,780 customers**, sort them, and open one to see every payment

|                                                                         |                                                                                           |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![Every country as a round heap of payments](docs/where.webp)           | ![An odd day in October, explained: failed bank transfers in Germany](docs/why.webp)      |
| ![A loupe over the columns, with the payment under it](docs/loupe.webp) | ![The list of customers, with the payments of one of them beside it](docs/customers.webp) |

## How it keeps up with a million

On a MacBook, all of them move with 120 pictures a second (measured in Chrome, December 2026).

- **Columns instead of objects.** Payments live in typed arrays: time, cents, customer, plan and so on. A filter is one walk over them. See [`lib/engine/filter.ts`](lib/engine/filter.ts).
- **Off the page.** Filtering, counting and placing happen in a worker, so the page never stands still. While you drag, only the newest question is answered. See [`lib/engine/client.ts`](lib/engine/client.ts).
- **The graphics card moves the grains.** A new picture is one buffer with a million places. A move that starts in the middle of another goes on from where every grain is at that moment. Written in WebGL 2, without a library. See [`lib/view/grains.ts`](lib/view/grains.ts).
- **Finding a grain again takes no search.** The way a payment was placed can be turned round, from a point on the screen to a row in the data. See [`lib/engine/layout.ts`](lib/engine/layout.ts).

## How it explains an odd day

It compares every day with the same weekday in the weeks around it. For a day that stands out, it looks for the smallest group that explains nearly all of the extra payments: a way to pay, a country, a plan or an amount. Nobody tells it where to look, and the tests check that it finds the four things that went wrong in the data. See [`lib/engine/why.ts`](lib/engine/why.ts).

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command         | What it does                       |
| --------------- | ---------------------------------- |
| `npm test`      | Runs the 85 tests                  |
| `npm run lint`  | Checks the code style              |
| `npm run build` | Writes the finished site to `out/` |

## How it is built

Next.js 16, React 19, TypeScript and Tailwind CSS. No library for charts, tables or dates.

```
app/          pages
components/   the picture, the lists, the strip of time, customers and team
lib/data/     makes the payments: one seed, the same data for everyone
lib/engine/   filters, places, customers and odd days, all in a worker
lib/ask/      turns a question into a filter
lib/view/     the grains, the words and the address
tests/        tests for everything in lib/, against a slow and simple search
```

## Use it with your own payments

The pages only ask the worker, and the worker only needs the columns in [`lib/data/make.ts`](lib/data/make.ts). Fill them from Stripe, from a database or from a file, and everything else stays the same.

**Muhammad Hammad**, full stack developer. [More projects](https://github.com/MMHFS-Hub)

## License

[MIT](LICENSE). Use the code as you like.
