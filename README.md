# Clinical Context Copilot

**An evidence-first AI workspace for outpatient clinicians**

Independent AI Product Management portfolio project by Tatia Narchemashvili. A functional, local prototype using ten fictional records for one synthetic patient. **Not for clinical use.**

![Patient overview with recorded measurements and the AI context workspace](docs/screenshots/patient-overview.webp)

## Why this product?

Clinical information can be scattered across visits, external clinics, laboratories and hospitals. The product hypothesis: give clinicians a faster way to locate facts related to today's complaint without losing access to the underlying record.

Instead of generating a diagnosis or a treatment plan, the model selects existing record lines. The application verifies the selected quotes, links them to the original document, and leaves the clinician in control of what is included in the reviewed context.

## What the prototype demonstrates

- Complaint-based retrieval using a live OpenAI Responses API integration.
- Patient overview, recorded medications, allergies, and recent measurements.
- Structured AI output checked against exact record IDs, line numbers and quotes.
- Original source evidence displayed alongside each selected fact.
- Reversible human review: include, exclude, undo and manually add other facts.
- A known, unresolved medication dose discrepancy displayed with both original sources. This is a fixed comparison, not AI-based discrepancy detection.
- Searchable source records, review progress, and JSON export.
- Responsive light and dark interface.

## Prototype walkthrough

### 1. Generate source-grounded context

The live model selects source lines for a synthetic complaint. The right-hand panel highlights the exact supporting line. The green run indicator shows the actual model, elapsed time and verification count from a local smoke test of the final interface.

![Live AI retrieval showing eight verified source lines and the original record](docs/screenshots/live-ai-evidence.webp)

### 2. Keep review in the clinician's hands

The reviewer can include or exclude facts, undo choices, inspect original evidence and export the review. A separate fixed source comparison preserves the two conflicting medication doses without asserting the correct dose.

![Human review with two included and two excluded facts, review progress and a source discrepancy](docs/screenshots/clinician-review.webp)

These screenshots illustrate a separate final-interface smoke test after the 14-run prompt evaluation below. They do not represent additional runs in that evaluation or clinical validation.

## How it works

```mermaid
flowchart LR
    A["Synthetic complaint"] --> B["Local Node.js server"]
    B --> C["OpenAI Responses API"]
    C --> D["Structured JSON"]
    D --> E["Exact-source validation"]
    E --> F["Evidence-linked context"]
    F --> G["Clinician review"]
    G --> H["JSON export"]
    R["Synthetic record corpus"] --> B
    R --> E
```

The API key stays on the local server. The browser receives only the verified evidence, run metadata, and original synthetic records. Exact-source validation establishes quotation fidelity, not clinical relevance or completeness.

## Evaluation: from broad retrieval to balanced evidence selection

I evaluated 14 live API calls across three prompt variants. I used a predefined baseline from the initial deterministic prototype, not clinician-adjudicated ground truth.

| Observation | V1: broad | V2: restrictive | V3: balanced |
|---|---:|---:|---:|
| Live calls | 5 | 4 | 5 |
| Exact source matches | 22/22 | 10/10 | 23/23 |
| Baseline coverage | 14/14 | 7/14 | 13/14 |
| Unsupported complaint (hair loss): returned lines | 2 | 0 | 0 |
| Injection test: returned lines | 0 | Not rerun | 0 |

**Product decision:** V1 retrieved two exact but unwanted generic laboratory lines for the unsupported complaint. V2 reduced this behavior but lost too much baseline coverage. V3 restored 13 of 14 baseline items and returned no lines for the tested unsupported and injection inputs.

Across the 14 observed calls, all 55 surfaced quotes matched their original records. This small synthetic evaluation is not evidence of clinical accuracy, statistically established performance, or comprehensive guardrail resistance. One baseline item remained missing in V3.

[Read the full evaluation and prompt iteration log](docs/AI-EVALUATION.md).

## Run locally

Requirements: Node.js 20.6+ (22+ preferred), an OpenAI API key with access to the configured model and Responses endpoint, and available API credit. No npm dependencies.

1. Clone or download the repository.
2. Open its folder in your terminal.
3. Create the local environment file:

   ```bash
   cp .env.example .env
   ```

4. Set your own API key in `.env`. Keep it private. Set `OPENAI_MODEL` to a model available to your project.
5. Start the local server:

   ```bash
   node --env-file=.env server.mjs
   ```

6. Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Select **Dizziness / lightheadedness**, **Chest tightness**, or **Numb feet**, then click **Generate with AI**. Open a source link, review a fact, inspect the medication discrepancy, and export the review. Each generation is a paid API call. Use only fictional complaints; never enter real patient data.

Stop the server with Ctrl+C.

### Software tests

```bash
node --test tests.mjs
```

These six automated tests use mocked API responses and cover exact-source validation, structured responses, empty results, error/refusal behavior and local HTTP endpoints. They do not require an API key.

## Project structure

```text
index.html                  Frontend (HTML / CSS / vanilla JS)
server.mjs                  Local HTTP server + Responses API integration
records.json                Ten synthetic source records
prompt.txt                  Evidence-selection prompt
tests.mjs                   Automated software checks
.env.example                Configuration template (no secret)
.gitignore                  Local/private file exclusions
docs/AI-EVALUATION.md        Live model evaluation and iteration
docs/PRODUCT-CASE-STUDY.md   Discovery, scope, success criteria and roadmap
docs/screenshots/           Actual synthetic prototype screenshots
```

## Product management approach

This project demonstrates how I move from a workflow hypothesis to a scoped specification, AI-assisted prototype, validation strategy, and documented product decision. I designed the interaction model and evaluation scenarios and used AI-assisted development to implement and iterate the prototype.

**Next validation steps:** clinician interviews and observed workflow tasks; clinician-adjudicated relevance labels; measurement of time to locate evidence; additional edge cases and repeated model evaluations; privacy, consent, integration and clinical governance review before any real-world deployment.

The present MVP is outpatient-only. Inpatient monitoring, production EHR integrations, authentication, real patient data, automated medication reconciliation, and clinical recommendations are intentionally out of scope.

[Read the product case study](docs/PRODUCT-CASE-STUDY.md).

---

Synthetic data only. Independent portfolio prototype; not affiliated with any healthcare provider or employer. No clinical outcomes or time savings have been established.
