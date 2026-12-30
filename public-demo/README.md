# PlacementHub browser demo

[Launch the live demonstration](https://placementhub-umashankar-demo.spryjoust64.chatgpt.site)

This folder contains the mobile-ready public build of PlacementHub, separate from the full-stack Node.js and SQLite application at the repository root.

## Demonstration workflow

1. Register the first Principal account using a made-up email ending in .invalid and a test password.
2. Sign in explicitly as Principal. Only this role can create additional Placement Coordinator accounts.
3. Sign out and sign in as a coordinator or register a separate Student.
4. Try opportunity posting, application tracking and manual status updates.

Demo accounts and activities exist only in the current page session; refreshing resets everything. Never enter real credentials or personal information. There are no real or pre-seeded vacancies. Historical analytics use the same aggregate Kaggle records as the local project. This is not a production authentication system.

## Local preview

```bash
cd public-demo
npm ci
npm run build
npm run preview
```

Open the local URL printed by Vite. The resulting dist folder can be served by a static host.