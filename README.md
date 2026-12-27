# SaaS dashboard

An admin dashboard for a subscription app: revenue, customers, invoices and team.
Pick any month in the chart, and the page explains what changed, down to the last dollar.

**[Open the live demo](https://mmhfs-hub.github.io/nextjs-saas-dashboard/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.webp">
  <img alt="Overview with the sentence: in December, revenue grew by $1,027 to $23,007 a month" src="docs/overview-light.webp">
</picture>

> Demo project. All companies, people and figures are made up.
> Your changes stay in your browser, and one click brings the sample data back.

## What you can do in it

- See new customers, upgrades, downgrades and cancellations of every month
- Search, filter and sort 260 customers, and export the result for Excel
- Change or cancel a plan, and watch the revenue follow at once
- Mark invoices as paid, and see what is still open
- Invite people and give them a role. The last owner can't be removed by accident
- Take back any change with Undo
- Use it in light or dark, with a phone or with only a keyboard

| Customer                                                                 | Invoices                                                              | On a phone                                   |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------- | -------------------------------------------- |
| ![A customer with plan, history and latest invoices](docs/customer.webp) | ![Overdue invoices, with one just marked as paid](docs/invoices.webp) | ![The dashboard on a phone](docs/phone.webp) |

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command         | What it does                       |
| --------------- | ---------------------------------- |
| `npm test`      | Runs the 42 tests                  |
| `npm run lint`  | Checks the code style              |
| `npm run build` | Writes the finished site to `out/` |

## How it is built

Next.js 16, React 19, TypeScript and Tailwind CSS. No chart library and no table library: the chart is one small file, so the page stays light and every detail can change.

```
app/          pages
components/   parts of the pages
lib/          metrics, state, tables and texts, without any screen code
tests/        tests for everything in lib/
```

Lighthouse, Google's test for websites, gives the pages 100 of 100 for accessibility, best practices and SEO (tested in December 2026).

Three choices worth a look:

- **The figures always add up.** New, upgraded, downgraded and cancelled together are exactly the difference with the month before. A test proves it for every month. See `lib/metrics.ts`.
- **The app saves what you did, not the result.** The state is the sample data plus a list of your actions. That makes undo, reset and two open tabs simple. See `lib/store.ts`.
- **Safe exports.** A name that starts like a formula can't run in the spreadsheet of the person who opens the file. See `lib/csv.ts`.

## What a real dashboard adds

Sign-in, a database and payments. My [Node.js API](https://github.com/MMHFS-Hub/nodejs-saas-api) shows that part: accounts, teams with roles, and Stripe billing. I can connect the two and fit them to your app.

**Muhammad Hammad**, full stack developer: [Fiverr](https://www.fiverr.com/hammadwebexpert) · [CodesKitchen](https://codeskitchen.com) · [more projects](https://github.com/MMHFS-Hub)

## License

[MIT](LICENSE). Use the code as you like.
