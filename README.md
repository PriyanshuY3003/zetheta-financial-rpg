# ⚔️ Zetheta Financial RPG

A **gamified, adaptive e-learning platform** that teaches personal finance through RPG mechanics — quests, character progression, mini-games, and certifications.

> **Target Audience:** Students and young adults (16–30) who need to learn budgeting, investing, saving, and taxes in an engaging, risk-free environment.

---

## 🗺️ Architecture Overview

```
zetheta-financial-rpg/
├── public/              # Static assets (avatars, badge SVGs, sprites)
├── data/                # Training data & curriculum JSON/CSV
│   ├── curriculum/      # financial_concepts.json · quest_scenarios.json · difficulty_matrix.json
│   ├── datasets/        # market_data.csv · budget_templates.json · inflation_data.csv
│   └── achievements/    # badges_config.json
├── src/
│   ├── app/             # Next.js 14 App Router
│   │   ├── (auth)/      # Login + Register pages
│   │   ├── dashboard/   # Student progress dashboard (Part 7)
│   │   ├── game/        # World map, quest pages, mini-games (Parts 3–4)
│   │   └── api/         # REST API routes (users, quests, achievements, analytics)
│   ├── components/
│   │   ├── ui/          # Button, Modal, ProgressBar, Card
│   │   ├── game/        # CharacterCreator, CharacterStats, QuestDialogue, QuestMap,
│   │   │                #   BudgetGame, InvestGame
│   │   ├── dashboard/   # ProgressChart, Leaderboard, AchievementBadge
│   │   └── layout/      # Navbar, Sidebar
│   ├── lib/             # Core logic (pure functions, no React)
│   │   ├── curriculum.ts     # Part 1: Concept → quest mapping
│   │   ├── questEngine.ts    # Part 3: Quest scoring, node evaluation
│   │   ├── adaptiveAI.ts     # Part 5: Sliding-window difficulty engine
│   │   ├── achievementEngine.ts # Part 6: Badge condition checker
│   │   ├── gameUtils.ts      # Shared math (XP, compound interest, loan calc)
│   │   └── db.ts             # Prisma singleton
│   ├── store/           # Zustand state (gameStore, userStore)
│   ├── hooks/           # useGame, useAdaptive
│   └── types/           # TypeScript interfaces (user, quest, game)
├── prisma/
│   ├── schema.prisma    # PostgreSQL schema (User, Character, Quest, Achievement, Analytics)
│   └── seed.ts          # Seeds quests + achievements from JSON data files
└── tests/
    ├── unit/            # Jest: adaptiveAI, questEngine, curriculum
    └── e2e/             # Playwright: auth flow, quest flow, dashboard
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 14+ (or [Supabase](https://supabase.com) free tier)
- npm / yarn

### 1. Clone & Install
```bash
git clone https://github.com/your-org/zetheta-financial-rpg.git
cd zetheta-financial-rpg
npm install
```

### 2. Environment Variables
```bash
cp .env.example .env
# Edit .env with your database URL, NextAuth secret, and optional Google OAuth credentials
```

### 3. Database Setup
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed quests, achievements, and demo user
npm run prisma:seed
```

### 4. Run Dev Server
```bash
npm run dev
# → http://localhost:3000
```

### 5. Demo Login
| Email | Password |
|-------|----------|
| demo@zetheta.com | demo1234 |

---

## 📊 Dataset Sources

### Financial Curriculum (Part 1)
| Dataset | Source | Usage |
|---------|--------|-------|
| CFPB Financial Well-Being Survey | https://www.consumerfinance.gov/data-research/financial-well-being-survey-data/ | Concept weighting, difficulty calibration |
| NEFE Research | https://www.nefe.org/research/ | Learning objectives mapping |
| GFLEC Personal Finance Index | https://gflec.org/initiatives/personal-finance-index/ | Concept taxonomy |
| JumpStart Standards | https://www.jumpstart.org/what-we-do/support-financial-education/standards/ | Curriculum alignment |

### Market Data — Investing Mini-Game (Part 4)
| Dataset | Source | Usage |
|---------|--------|-------|
| S&P 500 Historical | https://fred.stlouisfed.org/series/SP500 | SPY annual returns 1993–2024 |
| Yahoo Finance History | https://finance.yahoo.com/quote/%5EGSPC/history/ | Sector ETF returns |
| Kaggle Stock Data | https://www.kaggle.com/datasets/paultimothymooney/stock-market-data | Multi-sector historical prices |

### Budget Data — Budgeting Mini-Game (Part 4)
| Dataset | Source | Usage |
|---------|--------|-------|
| BLS Consumer Expenditure Survey | https://www.bls.gov/cex/ | Budget template calibration |
| CFPB Budget Tool | https://www.consumerfinance.gov/consumer-tools/budget-tool/ | Scenario validation |
| Kaggle Personal Finance | https://www.kaggle.com/datasets/bukolafatunde/personal-finance | Spending pattern benchmarks |

### Credit & Debt (Part: Credit Castle)
| Dataset | Source | Usage |
|---------|--------|-------|
| Federal Reserve Credit Card | https://fred.stlouisfed.org/series/CCLACBW027SBOG | APR benchmarks for quest scenarios |
| myFICO Education | https://www.myfico.com/credit-education/ | FICO factor weights |

### Inflation (Part 4 — Purchasing Power game)
| Dataset | Source | Usage |
|---------|--------|-------|
| BLS CPI Data | https://fred.stlouisfed.org/series/CPIAUCSL | Real vs nominal returns |
| BLS CPI Survey | https://data.bls.gov/cgi-bin/surveymost?cu | Monthly inflation 1947–2024 |

### Adaptive Learning Research (Part 5)
| Resource | Source |
|----------|--------|
| Deep Knowledge Tracing | https://arxiv.org/abs/1905.06463 |
| Khan Academy Mastery Learning | https://www.khanacademy.org/research |
| Educational Data Mining | https://educationaldatamining.org/ |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth v4 (credentials + Google OAuth) |
| State | Zustand (client) |
| Charts | Recharts + D3 |
| Animations | Framer Motion |
| Styling | Tailwind CSS |
| Data Fetching | @tanstack/react-query |
| Testing | Jest (unit) + Playwright (E2E) |
| Validation | Zod |

---

## 📅 15-Day Build Timeline

| Days | Deliverable | Parts |
|------|-------------|-------|
| 1–2  | Architecture design, DB schema, data model | Setup |
| 3–4  | Core module: curriculum mapping, financial_concepts.json | **Part 1** |
| 5–6  | Character creation wizard, Zustand stores, CharacterStats | **Part 2** |
| 7–8  | Quest engine, QuestDialogue, QuestMap, quest API | **Part 3** |
| 9–10 | BudgetGame, InvestGame, market_data.csv integration | **Part 4** |
| 11–12 | Adaptive AI engine, difficulty_matrix.json, useAdaptive hook | **Part 5** |
| 13–14 | Achievement engine, badges_config.json, certification display | **Part 6** |
| 15   | Dashboard, analytics API, Leaderboard, final tests, docs | **Part 7** |

---

## 🎮 Game Features

### 5 Financial Worlds
1. 🏘️ **Budget Village** (Level 1+) — 50/30/20 rule, zero-based budgeting, emergency fund
2. 🌲 **Savings Forest** (Level 5+) — Compound interest, HYSA, Rule of 72
3. 🏙️ **Investment City** (Level 10+) — Stocks, index funds, diversification, 401k/IRA
4. 🏰 **Credit Castle** (Level 15+) — FICO scores, debt avalanche/snowball, APR
5. 🗼 **Tax Tower** (Level 20+) — Tax brackets, effective rate, tax-loss harvesting

### Character Classes
| Class | Focus | Stat Boost |
|-------|-------|-----------|
| 🛡️ Saver | Budgeting & emergency fund | +20 Savings Rate |
| 🧙 Investor | Markets & compounding | +25 Investment IQ |
| ⚔️ Budgeter | Expense discipline | +25 Budget Discipline |
| 🏹 Entrepreneur | Income growth | +25 Income Growth |

### Adaptive Difficulty (Part 5)
The AI engine adjusts difficulty tier (Beginner → Master) using a 10-question sliding window:
- **Upgrade**: ≥85% success rate + 3 consecutive correct + using <60% of time limit
- **Downgrade**: ≤45% success rate OR 3 consecutive wrong OR consistently over time limit
- **Lockout**: Must answer 5 questions at new tier before another change

---

## 🧪 Running Tests

```bash
# Unit tests (Jest)
npm test

# E2E tests (Playwright) — requires running dev server
npx playwright test

# Coverage report
npm test -- --coverage
```

---

## 📦 Build & Deploy

```bash
# Production build
npm run build

# Start production server
npm start

# Deploy to Vercel (recommended)
vercel deploy
```

### Environment for Production
- Set `DATABASE_URL` to your production PostgreSQL (Supabase, Railway, or Neon recommended)
- Set `NEXTAUTH_SECRET` to a strong random string (`openssl rand -base64 32`)
- Set `NEXTAUTH_URL` to your production domain
- Optionally set Google OAuth credentials for social login

---

## 📜 License
MIT — Built for educational purposes. Financial scenarios use real historical data for learning only, not investment advice.
