# PlacementHub | Campus Placement Portal

A full-stack campus placement management workspace for students and placement coordinators, with real historical placement analytics and role-restricted account management.

**Developer:** Umashankar S  
**Stack:** React · Vite · Node.js · SQLite

## Try the live demo

[Open PlacementHub on mobile or desktop](https://placementhub-umashankar-demo.spryjoust64.chatgpt.site)

The public browser demo starts with Principal or Student signup, requires explicit sign-in, and allows only the first Principal to create Placement Coordinator accounts. Test accounts and changes are isolated to the current page session and reset on refresh. Use made-up .invalid test emails; no real credentials or production records are collected.

See [public-demo documentation and source](public-demo/README.md). The original full-stack local application remains below.

![PlacementHub login and registration](login-preview.png)

## Features

| Student workspace | Placement coordinator workspace |
| --- | --- |
| Register and sign in securely | Create, close and reopen opportunities |
| Browse and search campus opportunities | Review submitted applications |
| Apply without duplicate submissions | Manually update application workflow status |
| Track application status and edit profile | Primary coordinator-only account management |
| Explore historical placement analytics | Review historical cohort insights |

## Architecture

```text
React UI (Vite build)
        |
        | JSON / HTTP + HttpOnly session cookie
        v
Node.js REST API (role validation)
        |
        +-- SQLite: accounts, opportunities, applications
        |
        +-- Aggregated Kaggle historical analytics
```

## Historical analytics

![PlacementHub historical placement analytics](analytics-preview.png)

Source: [Campus Recruitment — Ben Roshan, Kaggle](https://www.kaggle.com/datasets/benroshan/factors-affecting-campus-placement), `Placement_Data_Full_Class.csv`.

| Measure | Observed value |
| --- | ---: |
| Total historical records | 215 |
| Placed | 148 |
| Not placed | 67 |
| Historical placement rate | 68.84% |
| Median reported salary | 265,000 |

The portal shows aggregate outcome, degree-stream, specialisation, work-experience, and reported salary visualizations. Historical outcomes are not live jobs or forecasts. No automated hiring decisions, candidate rankings, or individual recommendations are generated. The original CSV, local SQLite database, private accounts, and logs are not distributed.

## Getting started

**Prerequisites:** Node.js with built-in `node:sqlite` support (tested with Node.js 26.15.1) and npm.

```bash
npm install
npm run build
npm start
```

Open **http://127.0.0.1:5056**. On Windows, you can also run `Start-Portal.cmd`.

Click **Student** or **Coordinator** to fill the local demonstration credentials, then Sign in. New students can register; only the primary coordinator can add coordinator accounts. Passwords use salted scrypt hashes. No real credentials or prepopulated job listings are included.

**Local demonstration only:** The server binds to loopback. Do not deploy the demo accounts to a public production service. Production would require HTTPS, deployment-specific authentication and database configuration, with proper data protection.

## Project structure

```text
src/main.jsx          React UI and workflows
src/styles.css        Responsive visual system
server.mjs            HTTP API, role checks and SQLite
data/analytics.json   Computed aggregate historical data
Start-Portal.cmd      Windows launcher
```

## Verified workflows

- Student registration and login, password confirmation, duplicate email protection.
- Primary coordinator creation of secondary accounts; permission checks reject student and secondary coordinator attempts.
- Opportunity posting, student application, and manual application status update.
- Desktop and mobile layout, verified with isolated test data (never stored in the live database).
