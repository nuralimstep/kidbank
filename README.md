# KidBank

KidBank is an educational banking simulation for ages 8–14. It uses virtual learning coins only, with no payment processing, trackers, or ads. The guest demo runs entirely in the browser; optional KidBank accounts sync practice progress.

## Run

Requires Node 18 or newer.

```bash
npm install
npm run dev
```

Then open the local URL Vite prints. Run `npm run dev:accounts` instead to try signup and login with a persistent local database in `.kidbank-dev/`. `npm run build` creates a production bundle. `npm test` checks translations and runs the banking, quiz, and account tests.

## Enable accounts on Vercel

1. Connect a PostgreSQL database to the KidBank Vercel project. Run `server/accounts.sql` once against the deployment database.
2. Set the server-only Production environment variables `DATABASE_URL` (use a TLS-enabled, pooled connection string) and `KIDBANK_RATE_SECRET` (generate a random secret with `openssl rand -hex 32`). Do not prefix either with `VITE_`.
3. Redeploy and check `/api/account` returns `{"enabled":true,"account":null}` when signed out. Without the variables, the guest demo stays available and account entry links are hidden.

To initialize the tables without copying database credentials out of Vercel, connect the database first, then run `vercel deploy --prod --skip-domain --build-env KIDBANK_INIT_ACCOUNTS=1`. This applies the schema during that build only. If you already have a local PostgreSQL connection in `DATABASE_URL`, run `npm run db:init` instead.

Signup asks for a made-up username and a unique password. There is no email-based recovery. The password is hashed server-side, and progress is scoped to the authenticated account. Users may copy guest progress at signup without copying private notes. The account and its synced data can be deleted from Privacy Center.

## Guided learning journey

1. On the welcome screen choose English, Russian, or Kazakh and light or dark theme, then choose **Set up local demo** and a made-up nickname. Age group is optional. A new profile receives exactly 10,000 KC.
2. The guided tutorial begins on Home. Follow its eight instructions through KidCity, Savings Lab, and Learning Academy. Create a Bicycle goal for 5,000 KC, deposit exactly 100 KC, then answer all five questions and complete the first lesson.
3. Each step checks the resulting page or saved demo state. An incorrect action leaves the step open with feedback and an optional hint. Completed steps save immediately. Exit at any time; **Resume tutorial** starts from the first unfinished step, including after a refresh.
4. The Home learning path connects the tutorial to deeper practice in Academy, Budget Hero, KidMarket, and mini-games. These activities remain available during and after the guided path.
5. Use Privacy Center to reset the demo to 10,000 KC or delete all local data. Reset keeps profile choices, preferences, and private notes, and restarts the tutorial; delete removes them too.

The guided route uses only local virtual coins. After the tutorial, the expected balances are 10,000 KC available and 100 KC saved: the 100 KC lesson reward offsets the 100 KC savings transfer.

## Design and ethics

The ledger uses integer coins. Each accepted financial action updates balances and a transaction record together. Savings transfers preserve the total. Each completion reward has a stable key and is granted once. The demo checks ledger consistency when loading saved state. Tests cover the starting balance, journey, duplicate prevention, invalid amounts, insufficient funds, and withdrawals.

The child chooses goals, lessons, and purchases. The fictional store shows price and remaining balance before confirmation. Wrong educational answers do not cost coins. Achievements have visible rules, with no streaks, leaderboards, loot boxes, countdowns, or paid learning features. The welcome screen, Home, and Settings include light and dark themes. Home also has a language selector for the full interface and a back button for returning to an earlier KidBank page; when no earlier KidBank page exists, it opens the welcome screen without clearing progress. Settings include text size, reduced motion, hidden badges, and optional break reminders. The parent screen is visibly labeled as a demo and shares only the progress already visible to the child. Destructive choices have equal visual weight, the safe choice receives focus first, and break-reminder dismissal is honored for the session.

Guest state is stored in this browser's `localStorage` under `kidbank-demo-v1`; guest tutorial progress is stored under `kidbank-tutorial-v1`. Account progress is separate and includes completed lessons, correct answers in unfinished quizzes, practice coins, goals, and preferences. Private notes stay in the current browser and can be read or deleted individually. Only the guest demo has an optional age-group setting. Settings lets users change the nickname shown in the app without changing their login username.

See [DESIGN.md](DESIGN.md) for the design system, layout rules and reference choices.

The [ethical-design audit](ETHICS.md) records the patterns reviewed, fixes, and current limits.

## Current limits

- English, Russian, and Kazakh cover all screens, lessons, games, forms, messages, and transaction labels. User-written nicknames, goal names, and notes stay in the language entered. Human review of Russian and Kazakh wording is still needed before public deployment.
- Account sync requires a configured database. Practice balances are simulated, not real financial records. An account-enabled deployment for children needs a separate privacy and security review.
- The interface uses React, native controls, Lucide line icons and theme tokens in CSS. The KidCity illustration and Golos Text font are served locally. The visual direction draws on Wise’s typography, NerdWallet’s financial summaries, and Mastercard’s warm surfaces.
- Accessibility targets WCAG 2.2 AA but needs an external audit before real deployment.

## Sources

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [UN SDG 4](https://sdgs.un.org/goals/goal4)
- [UN SDG 10](https://sdgs.un.org/goals/goal10)

## License

- Code: [MIT](LICENSE)
- Lesson texts, illustrations and other content: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
