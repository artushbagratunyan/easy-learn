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