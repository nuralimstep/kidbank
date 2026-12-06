# KidBank ethical design audit

Reviewed 2026-12-02 against the user-supplied **Ethical Design & Avoiding Dark Patterns** guide. The review covered the local educational demo, not the later optional username-and-password account feature. KidBank has no real purchases, subscriptions, advertising, or analytics. Findings below describe interface risks, not legal violations.

## Findings and fixes

| Severity | Guide pattern | Finding | Change |
| --- | --- | --- | --- |
| Medium | Privacy Zuckering / incomplete disclosure | Onboarding saved a nickname, age group, preferences, progress, and session time before explaining local storage. Age group was preselected. | Explained storage before profile creation, recommended a made-up nickname, made age group optional with **Prefer not to say** as the default, and listed all saved fields in Privacy Center. |
| Medium | Bait-and-switch / conflicting information | Onboarding said choices could be changed later, while age group, avatar, and learning pace could not. **Try Demo** and **Start Adventure** led to the same setup. | Added controls for those choices in Settings and used one clearly labeled **Set up local demo** action. |
| Medium | Visual interference | The destructive action in reset and delete dialogs had stronger styling than the safe action and took no explanatory label. | Both choices now have equal size, contrast, and one-click access. **Keep my data** is focused first; the other button says exactly what it does. Escape closes the dialog, and keyboard focus stays inside it. |
| Medium | Privacy Zuckering / dead end | The local “feedback” form implied delivery to KidBank, but saved notes could not be read or individually removed. | Reframed it as private learning notes, showed saved notes, and added individual deletion. |
| Medium | Language discontinuity | The language selector implied a full translation, while many pages were English. | All screens, lessons, games, forms, and messages now have English, Russian, and Kazakh text. Translation coverage is checked automatically; human review remains a deployment prerequisite. |
| Low | Nagging | Dismissing a break reminder allowed it to return 20 minutes later. | **No more reminders this session** suppresses further prompts until a new session; Settings can disable reminders. |
| Low | Misleading reward claim | The featured lesson promised 100 KC after every lesson had already been completed. | The completed state says review is available without an additional reward. |
| Low | Forced continuity / nagging | Making the tutorial the main route could trap learners or pressure them to finish. | The route starts with one instruction, allows exit at every step, preserves the first unfinished step for a voluntary return, and keeps other educational pages available. Wrong attempts have no penalty or retry limit. |

## Controls checked

- Purchases are fictional, opt-in, and show the full coin price and resulting wallet balance before confirmation.
- Savings deposits and withdrawals are both available without penalties. A transfer shows its amount and balance effect before confirmation.
- Rewards are deterministic and one-time. There are no streaks, countdowns, fabricated activity, ads, or leaderboards.
- Declining a purchase, transfer, or deletion takes one click. No marketing or tracking consent is requested because the app has no marketing or tracking.
- Data can be reset or deleted in Privacy Center. Guest deletion removes local demo data. Account deletion removes the login, sessions, synced progress, and private notes on the device used to delete the account. Notes on other devices remain in those browsers.

## Scope and legal note

This is a design audit of the demo, not a claim of regulatory compliance. The [FTC dark-pattern report](https://www.ftc.gov/reports/bringing-dark-patterns-light) discusses deceptive privacy, cost, and cancellation interfaces, including children's apps. The [EDPB guidelines](https://www.edpb.europa.eu/documents/guideline/guidelines-032022-on-deceptive-design-patterns-in-social-media-platform_ga) address transparency, privacy defaults, and obstruction in social media interfaces; they inform this review by analogy. The supplied guide's statement that the FTC **Click-to-Cancel** amendment is currently in force is outdated: the FTC's [2026 rulemaking notice](https://www.ftc.gov/system/files/ftc_gov/pdf/p064202negativeoptionruleanprm.pdf) says the 2024 amendment was vacated in July 2025. KidBank has no subscription flow.

The redesigned Home, Savings Lab, and Academy screens were visually checked in headless Chrome, including mobile and dark-theme views. Assistive-technology testing is still needed before public deployment. Build and logic tests passed.
