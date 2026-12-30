# ZIP Password Finder

A browser-based local ZIP password record search and verification dashboard.

## Features
- Select multiple ZIP archives from your computer or drag and drop them.
- Import password records from TXT, CSV, or JSON.
- Search imported records and copy an entry.
- Verify a manually supplied password and/or imported records against an encrypted ZIP.
- Session-only scan history and counters.
- Files and password records are processed in the browser; this project has no upload server.

## Important scope and limitations
This tool verifies only passwords that you explicitly provide or import. It does **not** crack passwords, generate guesses, run brute-force attacks, or build wordlists. Use it only with archives you own or are authorized to access.

ZIP encryption formats vary. The included `zip.js` browser library supports common encrypted ZIP workflows, but some archive formats or unusual compression/encryption combinations may not be supported. A "no match" result means none of the supplied candidates verified; it does not prove that the password cannot be recovered.

## Run locally
Because the app uses JavaScript ES modules, run it through a local web server rather than opening `index.html` directly.

### Option A: Python
1. Extract the ZIP project.
2. Open Command Prompt in the extracted `zip_password_finder` folder.
3. Run:
   ```bash
   py -m http.server 8000
   ```
4. Open `http://localhost:8000` in Chrome or Edge.

### Option B: VS Code
1. Open the project folder in VS Code.
2. Install the Live Server extension.
3. Right-click `index.html` and choose **Open with Live Server**.

## Import formats

### TXT
One password per line:
```text
MyArchivePassword
AnotherPassword123
```

### CSV
Two columns: label, password. Keep the first row optional (it will be treated as a record if present).
```csv
Archive,Password
Family backup,MyArchivePassword
Laptop files,AnotherPassword123
```

### JSON
An array of strings or objects:
```json
[
  "MyArchivePassword",
  {"label": "Laptop files", "password": "AnotherPassword123"}
]
```

## Privacy and security notes
- The ZIP files and password records are not sent to an application backend.
- The app loads the `zip.js` library from jsDelivr and Google Fonts from Google Fonts, so an internet connection is required for those resources in this version.
- Do not import passwords on a shared or public computer.
- Password records and scan history remain in page memory only and are cleared when the page is closed or refreshed.
- Avoid storing valuable passwords in an ordinary TXT file. Prefer a reputable password manager for long-term storage.

## Project files
- `index.html` — dashboard structure
- `styles.css` — responsive cyber dashboard styling
- `app.js` — local file handling, record parsing, searching, and password verification
