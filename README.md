# Drift Atlas

**Find the drift before it finds you.** A local-first CSV snapshot auditor that turns two exports into an explainable map of what shifted, disappeared, and deserves a second look.

![Drift Atlas interface preview](assets/preview.svg)

## Why this project

Data changes often hide in routine exports: a field silently becomes blank, a price changes by an odd amount, a record vanishes, or a new column arrives without explanation. Drift Atlas makes those quiet changes visible and gives each result a row-by-row trail you can inspect.

## Try it

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Choose **Load sample data**, then **Map the drift**.
4. Search or filter the change ledger, then export the report as CSV.

No install, account, build step, or server is required. To compare your own files, choose two CSVs with a shared unique identifier column (`id`, `*_id`, `uuid`, `key`, or `record_id`).

## What it does

- Compares records by a detected shared identifier, independent of row order.
- Shows added records, removed records, and field-level changes.
- Flags values that became blank, schema additions/removals, and unusually large numeric movements.
- Offers a searchable, filterable change ledger and downloadable CSV report.
- Keeps source data in the browser; it is not uploaded or stored by the app.
- Handles quoted CSV values, escaped quotes, commas inside cells, and UTF-8 BOMs.

## Implementation

Drift Atlas uses plain HTML, CSS, and JavaScript. The CSV parser is a small state machine; the comparison engine builds maps keyed by the shared ID and compares common fields. Signals are derived from those differences, and the same result model feeds the visual summary, ledger, and exported report.

## Current boundaries

- CSV files must have a header row and unique column names.
- Both files must have a shared, unique key column with a recognized name.
- Comparison is exact and case-sensitive for text values. The app does not infer that `29` and `$29.00` mean the same thing.
- Numeric outlier hints are intentionally simple and should prompt review, not be treated as an automatic verdict.
- The ledger displays up to 100 rows at once; the exported report includes every detected change.

## Next ideas

- Let the user select the key column when names are unconventional.
- Add a downloadable HTML report and a compact summary for pull requests.
- Offer optional normalization rules for dates, whitespace, and currency.
- Add a large-file mode using a streaming parser in a Web Worker.

## Project structure

```text
drift-atlas/
├── index.html       # App structure and accessible controls
├── styles.css       # Responsive visual system
├── app.js           # CSV parsing, comparison, signals, and export
└── assets/
    └── preview.svg  # Lightweight project preview graphic
```

## License

MIT. See [LICENSE](LICENSE).
