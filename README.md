# Drift Atlas

**Find the drift before it finds you.** Drift Atlas compares CSV snapshots and makes meaningful changes easier to review. It is a local-first browser app: source files are parsed in a Web Worker and are never uploaded.

## Try it

Open the deployed GitHub Pages site, click **Load sample data**, then **Map the drift**. The sample shows changed values, a newly blank field, added and removed records, an added column, and an unusually large numeric change. Downloadable copies are included as `accounts_before.csv` and `accounts_after.csv`.

To compare your own files, choose two CSVs with a shared unique identifier named `id`, `*_id`, `uuid`, `key`, or `record_id`. The app needs a secure browser context for Web Workers, so use GitHub Pages or a local web server rather than opening `index.html` directly as a file.

## Features

- Chunked CSV file reading and comparison in a Web Worker, keeping the interface responsive during larger imports.
- Quoted values, escaped quotes, commas inside cells, CRLF line endings, and UTF-8 BOM handling.
- Added and removed records, field-by-field changes, blanked values, schema changes, and numeric outlier hints.
- Searchable and filterable change ledger, plus CSV export with spreadsheet formula-injection protection.
- Optional browser-local history. Saved history contains file names, dates, and counts only; it does not store source rows or changed values.
- Responsive layout, sample data, helpful validation errors, and a dependency-free browser test suite.

## Run the checks

Open `tests.html` on the deployed site. It runs the parser and comparison checks in the browser and shows passed or failed cases. No test framework or package install is required.

## Large-file behavior and limits

Files are read in chunks in a Web Worker, and comparison also runs in that worker so the UI remains responsive. To keep imports bounded, each file is limited to 100 MB and each snapshot to 250,000 rows. The worker retains parsed rows while comparing, so memory use still grows with file size. For especially large datasets, a future version could compare in batches or use IndexedDB-backed storage.

CSV headers must be unique, and both snapshots need the same recognized ID column with unique, non-empty values. Numeric outlier hints are review prompts, not automatic judgments. Text comparisons are exact and case-sensitive.

## Project structure

```text
drift-atlas/
├── index.html       # App interface
├── styles.css       # Responsive visual system
├── app.js           # UI, history, ledger, and export
├── engine.js        # Pure CSV parsing and comparison logic
├── csv-worker.js    # Chunked file reader and background comparison
├── tests.html       # Browser test runner page
├── tests.js         # Dependency-free parser/comparison checks
├── accounts_before.csv # Downloadable earlier example snapshot
└── accounts_after.csv  # Downloadable later example snapshot
```

## License

MIT. See [LICENSE](LICENSE).
