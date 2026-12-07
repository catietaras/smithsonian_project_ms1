# AI use in this project

This project used generative AI as a research-programming and editorial assistant. The researcher chose the questions, supplied the historical material, reviewed the code and outputs, checked selected source pages, and decided what to publish. AI output was not treated as historical evidence.

## Where AI was used

- Drafting and revising Python, JavaScript, Ruby, HTML, and CSS.
- Suggesting data-cleaning rules for OCR-derived names, dates, amounts, ranks, and service durations.
- Producing consistency checks, summary tables, chart code, and workbook exports.
- Revising labels and explanatory text after researcher and instructor review.
- Identifying duplicated material, ambiguous claims, and places where the site needed a clearer evidence boundary.

## Where AI was not the authority

- AI did not determine whether a pension claim was historically valid.
- AI did not verify every extracted name, date, amount, or relationship.
- AI did not establish that a certificate date was a payment date.
- AI did not establish how an individual widow supported herself while a claim was pending.
- Statistical flags remain research leads, not findings of error, fraud, or causation.

## Instruction record

The work was iterative rather than produced from one prompt. The researcher’s recurring instructions asked the assistant to:

1. Preserve original OCR values while adding separate cleaned or candidate fields.
2. Keep missing values, zeroes, extremes, and uncertain records visible.
3. Recompute plotted statistics from the saved checkpoint rather than typing chart values by hand.
4. Distinguish page records, files, provisional widow groups, awards, certificates, and payments.
5. Avoid causal language when the analysis only supports description.
6. Retain source passages, identifiers, and archive links so claims can be checked.
7. Rewrite the public site around the measured administrative interval and state that it is not a confirmed wait for payment.

These are summaries of the working instructions, not complete chat transcripts. Full transcripts are not included because they contain repetitive debugging exchanges and local environment metadata. The versioned scripts, validation tables, workbook inspection files, README, and changelog provide the more useful audit trail for what was actually run and retained.

## Human review and verification

Researcher review included:

- checking row and file counts across stages;
- inspecting sample name transformations and preserving original fields;
- comparing calculated chart totals with source checkpoints;
- checking selected NARA file pages and statutory sources;
- revising labels that implied verified payments or rates;
- reviewing selected application dates and using likely same-award matches for the application-to-certificate chart; and
- revising the site after instructor feedback about narrative focus, speculative text, and over-designed interface elements.

The scripts under `analysis/` and `sites/pension-delay-story/scripts/` show the implemented transformations. Validation outputs are stored under `outputs/` and `validation/`. Known limitations and unresolved questions are documented in `README.md`.

## Models and interfaces

Work was completed through OpenAI conversational coding tools, including Codex/ChatGPT interfaces. Different sessions may have used different model versions. Model-generated code was saved only after researcher review and revision; model names alone do not describe or reproduce the analysis.

## Reproducibility note

The static site is under `sites/pension-delay-story/dist/`. Its benefit-start-to-certificate scatter plot contains **8,368 files** that passed an automated date screen. The application-to-certificate chart contains **1,427 files** from that cohort with a recorded filing date and a likely matching certificate, including 44 pairs checked against the scans. The matches are provisional, and the date of a sworn declaration can differ from the date the Pension Office received the claim.

An earlier prototype plotted 4,921 files. The earlier extraction of 40,058 candidate pages was used for separate research on pension rates and military service. The current charts count files.
