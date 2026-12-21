# Clinical Context Copilot — Product Case Study

**Independent portfolio concept · synthetic data only · not intended for clinical use**

## 1. Problem hypothesis and discovery plan

Outpatient clinicians may spend significant consultation time navigating fragmented records from clinics, laboratories and hospitals. Relevant facts may be missed when information is distributed across systems. This is a hypothesis, not a validated discovery finding.

**Primary persona:** family physician reviewing a patient's records during or before an outpatient visit.
**Job to be done:** When preparing for a visit, I want to find the records relevant to today's complaint, see precisely where each fact comes from, and retain control over what enters my working context.

| Discovery activity | What to learn |
|---|---|
| Interview 5–8 outpatient clinicians | What records they consult, friction, trust requirements, exceptions |
| Observe 3–5 simulated consultations | Current steps, navigation time and information gaps |
| Interview clinical governance and IT stakeholders | Records access, consent, provenance, review, clinical safety and integration constraints |
| Test prototype on synthetic scenarios | Relevance, time to find evidence, ability to correct the output, perceived trust |

**Business hypothesis:** A trusted context layer could reduce time spent searching records and increase adoption of connected clinical data. Validate against baseline before claiming impact.

## 2. MVP and success criteria

**Scope:** select or enter a simulated complaint; surface source-grounded facts; expose conflicting records; open original evidence; include/exclude facts manually; inspect all source records; export review state. Medication and allergy information stays visible. No diagnosis, advice, treatment generation, clinical triage, live EHR connection or real patient data.

| User story | Acceptance criteria |
|---|---|
| As a clinician, I want to build context for a complaint. | A supported synthetic scenario returns mapped facts; unsupported input shows no match instead of invented results. |
| As a clinician, I want to inspect evidence. | Every surfaced fact links to an identified source record, date and exact line; the original line is highlighted. |
| As a clinician, I want to distinguish conflicting information. | The two synthetic medication entries are shown side by side, with dates and source links; no resolution is asserted. |
| As a clinician, I want to control relevance. | Include and exclude choices are reversible; excluded facts remain available; the review state is exported. |
| As a clinician, I want access to the full patient record. | All ten source documents remain accessible and searchable independent of context selection. |

## 3. Implementation and scope decisions

The initial v0.1 prototype used deterministic relevance mappings. The current outpatient MVP integrates a live model through a local Node.js server and the OpenAI Responses API.

1. The browser sends a synthetic complaint.
2. The server submits the bounded ten-document synthetic corpus and extraction-only instructions.
3. The model returns structured JSON containing record ID, line number and exact quote.
4. The server validates record ID, line number and exact quote, rejecting unsupported and duplicate entries.
5. The UI displays known source text, highlights original evidence, and supports reversible human review and JSON export.

The known Metformin conflict is presented through a fixed source comparison. It is not AI-detected, automatically reconciled or resolved.

The outpatient workflow was prioritized over inpatient monitoring, production integrations and clinical recommendations to keep the MVP small and evaluable. API keys stay on the server; no real patient information enters the prototype.

## 4. Evaluation plan

| Metric | How to measure |
|---|---|
| Median time to locate relevant evidence | Compare manual baseline against prototype tasks |
| Evidence attribution accuracy | Percentage of generated facts whose source ID, line and quote exactly match the record |
| Relevant-fact recall | Percentage of clinician-adjudicated relevant facts retrieved |
| Unsupported statement rate | Percentage of statements lacking source support |
| Conflict preservation | Percentage of annotated contradictions surfaced without an inferred resolution |
| Clinician correction rate | Percentage of surfaced items changed or excluded by reviewers |

The live synthetic evaluation measured exact-source fidelity and predefined baseline coverage. See [AI-EVALUATION.md](AI-EVALUATION.md). These are not clinical accuracy or impact measurements. Establish clinician-reviewed reference labels before broader evaluation.

### Synthetic test cases

- Dizziness: expected demo mapping includes the current visit, blood pressure, hemoglobin, fasting glucose, ECG and prior ED symptom note.
- Chest tightness: expected demo mapping includes blood pressure, hemoglobin, ECG, prior ED symptom note and troponin I records.
- Numb feet: expected demo mapping includes fasting glucose, HbA1c and the foot sensation record.
- Unsupported complaint: no mapped facts, with all records remaining available.
- Conflicting medication: both metformin dose entries displayed; neither described as current confirmed dose.
- Human review: include, exclude, undo, inspect source, export review; no underlying document is deleted.

These expected mappings exercise UI and evidence behavior; they are not medically validated relevance labels.

## 5. Roadmap

| Milestone | Status |
|---|---|
| Interactive deterministic evidence-first workflow | Implemented |
| Live model integration, strict structured output and exact-source validation | Implemented |
| Synthetic scenario evaluation and prompt iteration | Completed for 14 observed runs |
| Clinician discovery and clinician-adjudicated reference labels | Proposed |
| Repeated evaluation, broader failure scenarios and workflow time study | Proposed |
| Production integration, clinical governance, privacy and security review | Out of scope for this prototype |

## Portfolio narrative

I identified a healthcare workflow hypothesis relevant to the role, scoped an evidence-first MVP, used AI-assisted development to create and iterate a functional prototype, and defined the next steps for safe model integration and evaluation. This is an independent portfolio project, not a client product or evidence of proven clinical outcomes.
