# IT Knowledge Hub вЂ” Blue Neon Dark

An interactive coding school for beginners (HTML, CSS, JavaScript) with a full learning-analytics dashboard and an XP reward system. Built with React 18 and Vite. It has no UI or chart libraries; charts and icons are custom SVG.

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in /dist
npm run preview   # preview the build
```

`vite.config.js` uses `base: './'` and the app uses hash routing (`#/home`, `#/dashboard`вЂ¦), so the build works from any sub-folder (e.g. GitHub Pages `/IT-Knowledge-Hub/`).

## Vercel preview

Vercel detects Vite automatically. Use `npm run build` as the build command and `dist` as the output directory. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project environment settings for Preview deployments. These browser variables must contain only the Supabase URL and publishable/anon key; never add a service-role key or OAuth client secret to a `VITE_` variable.

After the first deployment, add the Vercel preview URL to the Supabase Auth site and redirect URL settings, and allow the Supabase callback URL in the Google/GitHub provider settings. Preview URLs can change, so update the allowlist when the project URL changes.
## Authentication and learning data

Email and OAuth sign-in use the existing Supabase Auth project. User profiles and learning progress continue to use the existing Supabase tables and local per-user cache. All learning features and themes are available without a paid plan. CSS and JavaScript unlock after completing every HTML lesson.

### Configure Supabase

1. Enable the email, Google, and GitHub providers you intend to use, then set the project Site URL and allowed redirect URLs for your app origins.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Never put the service-role key in a `VITE_` variable.
3. Link the existing project and apply pending migrations with `npx supabase db push`. The subscription shutdown migration disables billing RPCs and removes the premium count from admin stats while preserving historical payment and subscription rows.
## Structure

```
src/
  data/
    courses.js      30 lessons (10 HTML, 10 CSS, 10 JS). Totals are computed from here
    quizzes.js      3 quizzes Г— 6 questions with explanations
    practice.js     7 coding challenges (validated in-browser) + "Code Sprint" game
    rewards.js      XP values, 6 levels, learning paths, 8 achievements
  store/
    ProgressContext.jsx   state, LocalStorage persistence, reward engine, derived stats
    sound.js              Web Audio success / level-up sounds (no audio files)
  components/       Header, Sidebar, mobile drawer, ActivityChart, RewardLayer, widgets
  pages/            Home, Courses + Lesson, Learning Path, Quizzes, Practice, Dashboard, Achievements, Settings
  styles.css        Blue Neon design tokens, light theme, responsive breakpoints
```

## XP rules

| Activity | XP | Duplicate protection |
|---|---|---|
| Correct quiz answer | +10 | once per question (`answer:<id>`) |
| Complete a lesson | +25 | once per lesson |
| Perfect quiz (all first-try) | +50 bonus | once per quiz |
| Coding challenge passed | +30 | once per challenge |
| Win Code Sprint | +20 | once per day |
| Complete a learning path | +100 | once per path (auto-detected) |
| Achievements | +10 вЂ¦ +100 | once each |

Every reward goes through one function, `reward({ key, ... })`, in `ProgressContext.jsx`. If the key was already rewarded, no XP is added. All XP, levels, achievements, completed items, study time, goals and the transaction history are saved in LocalStorage under `itk-progress-v2`.

Every dashboard number (stats, chart, language progress, XP today/week, goals, streak) is derived from that saved progress. None are hardcoded. Learning time is counted while the learner is on lesson, quiz, practice or path pages with the tab visible.

## Responsive

Breakpoints are at 1500 / 1360 / 1180 / 960 / 720 / 560 / 420 / 380 px:
- The sidebar hides on laptops.
- The nav becomes a slide-out drawer on tablets and phones.
- The XP history table turns into stacked cards on phones.
- The chart redraws at its real width, so its text stays readable.

The app also respects `prefers-reduced-motion`.


