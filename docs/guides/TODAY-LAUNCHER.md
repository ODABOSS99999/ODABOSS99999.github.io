# Private daily launcher

`https://mcgowen.works/today/` is a standalone static page, separate from the portfolio. It automatically opens the current Chicago day's Google Doc. Private document IDs are passed in the URL fragment by the local helper, never published in the repository or sent to the website host. The page keeps up to 21 date-specific links in this browser's local storage, allowing a plain `/today/` revisit after that day's first launch. Referrer transmission is disabled, and only canonical Google Docs edit links or Google Docs home are allowed.

The configured Windows shortcuts run `scripts/today-launcher.py --open` and pass today's Doc directly to Chrome at launch. The legacy login watcher is disabled so it cannot open a second tab several seconds later.

Document lookup uses the personal assistant's read-only `.assistant/state.sqlite3` handoff maps, with `.assistant/today-documents.json` as a private verified fallback. Future dates rely on new document IDs reaching the assistant's handoff state through the existing planning workflow. The shortcuts use Google Docs home when they cannot resolve today. A launch lock and receipt prevent repeated requests from opening the same day's document while Chrome is visible or starting. Shortcut backups are stored in the personal assistant's `.assistant/shortcut-backups/`.

Configure the shortcuts (no administrator access required):

```powershell
& .\scripts\install-today-launcher.ps1
```

The installer removes any legacy `McGowenTodayLauncher` Windows `Run` entry and stops the matching watcher. Use `-Uninstall` to perform only that cleanup. The helper's rotating logs are in the personal assistant's `.assistant/today-launcher.log`.

Verification:

```powershell
node --test scripts/today-launcher.test.mjs
python -m unittest discover -s scripts -p test_today_launcher.py
python scripts/today-launcher.py --open --dry-run
```

The launcher's two files in `public/today/` are copied unchanged by Vite. A narrow release can copy only those files into `gh-pages/today/`, preserving all portfolio assets. Verify both live files and the automatic Docs navigation after Pages deployment. No new service, credential, or paid resource is needed.
