# 004 — Risk & prevention page, symptoms and self-care on possible conditions

## Context
Users want to know how likely a condition or injury is to come back, and what they can do about the possible conditions SIGNAL lists.

## Decision (Walker, product)
- **Risk & prevention page** (`app/src/pages/RiskPage.tsx`, data in `app/src/lib/risk.ts`): for each condition or past injury the user adds (diagnosed or self-reported), show published recurrence figures with a link to the source, the study's caveat, and evidence-based prevention guidance.
  - Covered: previous fracture, low back pain, ankle sprain, hamstring strain, shoulder dislocation, ACL injury, tennis elbow, neck pain, plantar heel pain, carpal tunnel syndrome.
  - Figures are **never** turned into a personal score; the page says they describe groups of people in studies.
  - A "From your own records" section repeats the descriptive recurring patterns from the user's entries.
- **Possible conditions** now expand to show typical symptoms, *general self-care often suggested* (public-health-guidance level, no medicine names or doses, "ask a pharmacist" for pain relief), and when to see a professional (`app/src/lib/conditionInfo.ts`). A link lets the user add a condition a professional has diagnosed.

## Consequences
- Every number in `risk.ts` must keep its source link. Add new conditions only with a cited figure.
- Self-care text and the condition list need clinical review before real-world use.
- Supabase: a `user_conditions` table (risk_id, label, side, since, source, notes) will be needed.
