<div align="center">

# 🧭 Easy Learn

### Learn to code. Explore four worlds. Complete the expedition.

**A browser-based coding adventure built around interactive challenges, instant feedback, and a final multi-language mission.**

[![Missions](https://img.shields.io/badge/Missions-29%2F29-22c55e?style=for-the-badge)](docs/final-sprint/02-mission-readiness-matrix.md)
[![Stack](https://img.shields.io/badge/React_%2B_Django-Fullstack-2563eb?style=for-the-badge)](ARCHITECTURE.md)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/artushbagratunyan/easy-learn/foundation.yml?branch=main&label=CI&style=for-the-badge)](https://github.com/artushbagratunyan/easy-learn/actions)

**[Quick start](#-run-locally) · [The worlds](#-explore-the-worlds) · [Architecture](#-technology--architecture) · [Documentation](#-documentation)**

</div>

---

## ✨ What is Easy Learn?

**Easy Learn** turns introductory web development and programming into a guided expedition. Students travel through four themed worlds—**HTML, CSS, JavaScript, and Python**—solving progressively structured tasks in a browser-based editor.

Each mission combines a learning objective, starter code, hints, an interactive preview where applicable, and **server-validated feedback**. Completing all four worlds unlocks **The Final Mission**, a four-part capstone called *The Expedition Guide*.

> **Project status:** The complete **29-mission MVP is integrated into `main`**, with automated technical acceptance completed. The repository contains source code and local-run instructions; **Easy Learn is not yet a publicly hosted service**. Physical-device testing, independent reviews, and production deployment are separate follow-up work.

## 🌍 Explore the worlds

| World | Missions | What you'll practice |
| :--- | :---: | :--- |
| 🏝️ **HTML Island** | **7 / 7** | Semantic structure, documents, links, and accessible markup |
| 🎨 **CSS Kingdom** | **7 / 7** | Selectors, layouts, grids, and responsive design |
| ⚡ **JavaScript City** | **7 / 7** | Interactive behavior, events, filtering, and UI state |
| 🐍 **Python Universe** | **7 / 7** | Functions, loops, collections, conditionals, and problem-solving |
| 🏁 **The Final Mission** | **1 / 1** | A combined HTML/CSS/JavaScript/Python expedition portfolio |
| **Total** | **29 / 29** | **Complete learning journey** |

### 🏁 The Final Mission — *The Expedition Guide*

After completing the first 28 missions, the student unlocks a capstone with **four separate code editors** and four safe previews. HTML, CSS, JavaScript, and Python are checked using their existing mission validators. A single successful server-side submission records one final completion.

For safety, this is **not** an unrestricted HTML/CSS/JS playground: its previews remain isolated, and Python executes only within a bounded educational language profile.

## 💡 Highlights

- **Interactive learning:** edit code, explore previews, and get targeted feedback.
- **Guided progression:** missions unlock through validated prerequisites.
- **Server-owned progress:** achievements cannot be granted by changing client-side state.
- **Guest experience:** get started without creating an account.
- **Responsive UI:** designed for desktop and smaller screens, with light and dark themes.
- **Safety-conscious implementation:** restricted language profiles, isolated previews, request validation, resource quotas, and replay protection.
- **Reproducible quality gates:** automated backend, frontend, browser, regression, and security tests.

## 🧱 Technology & architecture

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19, Vite 7, JavaScript |
| Backend | Python 3.14, Django 5.2, Django REST Framework |
| Local persistence | SQLite, Django sessions and application models |
| Validation | Server-owned mission rubrics, bounded interpreters, isolated client previews |
| Testing | Django test suite, Node.js tests, Playwright-based browser gates |
| CI | GitHub Actions |

```text
Browser (React + Vite)
      │
      │  /api · session + CSRF
      ▼
Django REST API
      │
      ├── Mission catalog & prerequisites
      ├── Bounded validators and attempt handling
      ├── Guest progress & completion records
      └── SQLite (local development)
```

The client provides the learning experience; the server decides whether each attempt counts. HTML/CSS/JavaScript/Python previews use restricted, purpose-built mechanisms rather than executing arbitrary learner code in the trusted application context.

**PostgreSQL, persistent hosting, and domain configuration are not part of this source release.** They will be evaluated during a separate production-readiness and security audit.

## 🚀 Run locally

**Requirements:** Python **3.14**, Node.js **24** with npm, and Git.

Clone the repository:

```bash
git clone https://github.com/artushbagratunyan/easy-learn.git
cd easy-learn
```

The verified setup below uses **Windows PowerShell** and a fresh, isolated SQLite database. From the repository root:

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install --require-hashes --only-binary=:all: -r backend/requirements-ci.lock
.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm ci --prefix frontend

New-Item -ItemType Directory -Force .wave30-qa | Out-Null
$env:DJANGO_DEBUG = '1'
$env:DJANGO_DB_PATH = Join-Path (Get-Location) '.wave30-qa/local-final07.sqlite3'

.venv/Scripts/python.exe backend/manage.py migrate
.venv/Scripts/python.exe backend/manage.py seed_learning_catalog
.venv/Scripts/python.exe backend/manage.py publish_wave31
.venv/Scripts/python.exe backend/manage.py publish_intro_missions
.venv/Scripts/python.exe backend/manage.py publish_html_island
.venv/Scripts/python.exe backend/manage.py publish_css_kingdom
.venv/Scripts/python.exe backend/manage.py publish_javascript_city
.venv/Scripts/python.exe backend/manage.py publish_python_universe
.venv/Scripts/python.exe backend/manage.py publish_final_mission --dry-run
.venv/Scripts/python.exe backend/manage.py publish_final_mission

.venv/Scripts/python.exe backend/manage.py runserver 127.0.0.1:8000
```

In a **second terminal**, from the repository root:

```powershell
cd frontend
npm run dev
```

Open **http://127.0.0.1:5173/**.

> Use a **new database** for the walkthrough. Do not delete, reset, or overwrite an existing learner database to publish missions. Environment variables are not loaded automatically from `.env`. Debug mode is for local development only.

For existing databases, upgrade guidance, browser prerequisites, and complete test commands, follow the **[FINAL-07 local runbook](docs/final-sprint/36-final-07-local-runbook.md)**.

## 🧪 Quality & verification

The final integrated `main` commit passed [Foundation CI](https://github.com/artushbagratunyan/easy-learn/actions/runs/52592771488) with **3/3 jobs successful**.

| Check | Verified result |
| :--- | :--- |
| Backend | **146 Django tests passed** |
| Frontend | **96 tests passed**, production build passed |
| Browsers | **Chrome, Firefox, Edge** in the final local acceptance |
| Missions | **29/29**, published and completed in isolated test databases |
| Security & regression | Automated checks passed, including existing resource limits and replay protections |
| Existing progress | Preservation verified in disposable test databases |

The numbers above describe the validated release candidate, **not** ongoing independent monitoring or a production security certification.

### Known limitations

- **Guest progress is session-based.** It is not automatically shared between devices; the documented guest inactivity/maximum lifetimes are 30/90 days.
- **Draft code does not persist across reloads.**
- The JavaScript and Python educational evaluators intentionally support **bounded subsets**, not unrestricted language execution.
- Full physical-device QA, independent security/accessibility/pedagogical reviews, production TLS, backup/restore and hosting are **not yet complete**.
- No public hosted application or cross-device account system is included in this release.

## 📚 Documentation

| Resource | Description |
| :--- | :--- |
| [Architecture](ARCHITECTURE.md) | System design, trust boundaries and runtime architecture |
| [Local runbook](docs/final-sprint/36-final-07-local-runbook.md) | Installation, publishing, tests and migration precautions |
| [Mission matrix](docs/final-sprint/02-mission-readiness-matrix.md) | Complete 29-mission catalog and status |
| [Final technical report](docs/final-sprint/35-final-07b-completion.md) | Automated acceptance, evidence and remaining review work |
| [Security review](docs/security/final-07-implementation-review.md) | Implementation security notes and scope |
| [Security policy](SECURITY.md) | Reporting security issues |
| [Project tasks](TASK.md) | Project planning and work history |

Earlier development milestones and their original documentation remain archived under [`docs/history/`](docs/history/).

## 🤝 Team & contributions

Easy Learn is a team project developed by:

- **[COUnT / Suren Ayvazyan](https://github.com/count-rzy)** — project leadership, frontend, integration, security and learning content from Wave 3.1.
- **[Artush Bagratunyan](https://github.com/artushbagratunyan)** — Django/API development and project contributions.
- **Hayk (KernelPanicKid)** — earlier mission registry, content and UX contributions.

Contributions and authorship are preserved in the Git history. See [LICENSE](LICENSE) for the project's legal attribution.

## 📄 License

Distributed under the **[MIT License](LICENSE)**.

---

<div align="center">

**Four worlds. Twenty-nine missions. One complete expedition.** 🧭

Made with care by the Easy Learn team.

</div>
