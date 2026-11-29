# Easy Learn — Wave 0 Backend & API Proposal

**Author:** Artush
**Status:** Proposed — pending team approval

## Technology Stack

- Django
- Django REST Framework
- SQLite

## Data Models

### Track

- id
- name
- slug
- description
- order

### Lesson

- id
- track (ForeignKey)
- title
- content
- order

### Challenge

- id
- lesson (ForeignKey)
- title
- description
- starter_code
- hints
- validation_type
- validation_rules
- order

## Relationships

- Track → Lessons: One-to-Many
- Lesson → Challenges: One-to-Many

## Proposed API Endpoints

- GET /api/tracks/
- GET /api/tracks/{id}/
- GET /api/lessons/
- GET /api/lessons/{id}/
- GET /api/challenges/{id}/

## Security Requirements

- Do not execute untrusted user code inside Django.
- Do not expose hidden validation rules.
- Validate incoming data.
- Apply appropriate input size limits.
- Agree on a safe mission validation strategy before implementation.

## Pending Decisions

- Final model fields.
- Mission data format.
- First HTML mission validation strategy.
- API response structure.
- Team approval from COUnT and Hayk.

Implementation begins after Wave 0 approval.

## COUnT technical review ? 29.11.2026

Original proposal by Artush preserved above. Moved from `wave0-manual-test-report.md`; original commit and author metadata remain unchanged. This proposal is not an implemented API or evidence of team approval.

Reconciliation completed in [API contract 0.1](api-contract.md): stable public slugs/mission IDs rather than database IDs in URLs; explicit field types and uniqueness; `check_type` as the single public name for `validation_type`; explicit serializer allowlists excluding `validation_rules` and hidden cases; display order constraints; cross-track prerequisites for the final mission; request limits, errors, permissions and structural HTML checking without execution. COUnT approved the package in [the decision log](wave-0-decisions.md); the original proposal above remains historical source material, not an implemented API. No catalog models or endpoints are implemented in Wave 0.
