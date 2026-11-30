# Wave 1 backend handoff and manual testing

Artush can test the HTML learning path against the real Django API. The local seed publishes four worlds, the `html-foundations` lesson, and the `html-01` mission. The other worlds have empty lesson and mission lists. Each world reports seven planned missions in `mission_count`. The draft `final-01` content still needs approval.

## Start the catalog

From the repository root, verify the existing public fixture against Hayk's approved Markdown and start Django.

```powershell
node tools/sync-learning-fixture.mjs --check
cd backend
$env:DJANGO_DEBUG = '1'
.\.venv\Scripts\python.exe manage.py migrate --noinput
.\.venv\Scripts\python.exe manage.py seed_learning_catalog
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

In a second terminal, go to `frontend` and run `npm run dev`. Open the Vite URL, usually `http://127.0.0.1:5173/`. Use the normal API mode so the browser requests the seeded catalog through Vite's same-origin proxy.

## Public catalog and publication

The approved contract leaves publication workflow and the private JSON shape open. The proposed backend policy uses a default-off `is_published` flag per model and a trusted, transactional `publish_catalog` function. The seed command uses this function, reuses the existing public HTML fixture generated from Hayk's specification, and preserves matching rows and their private rules. A conflicting prior edit aborts the transaction.

Publication validates the proposed public records and the staged prerequisite graph together. Drafts can stage a subset of approved edges. Public missions require their exact registry dependencies and published prerequisites. Ordinary missions require a published parent lesson and track, a unique order within their track, and earlier same-track prerequisites. A final mission requires all four published tracks and the four seventh missions. Only `html-01` has an approved `check_type` in this catalog. Private rules are stored as a JSON object, with a detailed schema deferred until a checker is specified.

Public serializers allowlist response fields, and mission reads omit the private rules column. The API hides drafts and descendants with unpublished parents or prerequisites. Use the publication function for content releases. Direct ORM updates, bulk writes and fixture imports can bypass model validation and immutability checks. SQLite enforces local constraints and foreign keys, while the publication transaction enforces rules spanning rows and relationships.

The catalog applies a local throttle of 120 requests per minute per direct peer across its five routes. It uses Django's default per-process cache and ignores forwarding headers. A limit response includes `Retry-After`. COUnT should review the budget and the shared edge policy for a deployment with multiple workers or a reverse proxy.

## Manual checklist for Artush

| Check | Expected evidence |
|---|---|
| Navigation | Follow Home → Worlds → HTML Island → Основы HTML → Семантический маяк. Check breadcrumbs, Back and Forward, the lesson example, all three expandable hints, and the visible mission criteria. |
| API | In the Network panel, verify same-origin JSON responses for `/api/tracks/`, `/api/tracks/html/`, `/api/lessons/html-foundations/`, and `/api/challenges/html-01/`. Open `/api/lessons/?track=html` and `/api/health/` directly. Confirm there is no fixture badge and the mission ID is `html-01`. |
| Error and loading states | Throttle the network and reload the lesson or mission to observe loading. Turn the browser offline before navigation to exercise the error state. Restore the connection and use Retry. Open a well-formed missing mission such as `/missions/html-02` for the not-found state. Check the CSS world for the empty state. |
| API errors | Open `/api/lessons/?track=invalid` for a 400 and `/api/challenges/final-01/` for a 404. Confirm the JSON error has a code and readable message and contains no submitted values or diagnostics. |
| Desktop browsers | Repeat the HTML path in Chrome, Firefox, and Edge. Record each browser and version separately. Check that refresh and direct links on the nested lesson and mission open the expected page. |
| Narrow layout and keyboard | Narrow the viewport and check reading, wrapping and scrolling. Tab and Shift+Tab through the route, use Enter on links and Space or Enter on hints, and confirm focus visibility and logical focus order. |
| Physical iPhone and Android tablet | Use Safari on the iPhone and an available browser on the Android tablet. Repeat the path, refresh, and narrow-screen checks on the physical devices. The iPhone remains **BLOCKED** and the Android tablet **PENDING** until verified. |

For the physical checks, keep Django bound to loopback and run `npm run dev:lan` temporarily on a trusted private network with the firewall enabled. Open the PC's private IP on port 5173, verify `/api/health/`, then follow the HTML path. Use the LAN setup and evidence format in the [README](../README.md#проверка-телефона-и-планшета-в-lan) and [device matrix](device-browser-matrix.md).

Record the tester, date, device, OS and browser versions, route, steps, expected and actual behavior, outcome, and any screenshot needed to reproduce a defect. Record a browser or device result after its real run.

## COUnT review

Review API 0.1 compatibility, the proposed publication policy and private JSON shape, the initial migration and seed, and the sanitized error and logging behavior. Review the actual diff and CI results, confirm the HTML content with Hayk, and review Artush's real browser evidence before accepting Wave 1. COUnT owns the final technical and security approval.
