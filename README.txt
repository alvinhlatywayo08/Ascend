ASCEND — deploy in 30 seconds
=============================

This folder is a complete, self-contained web app. Your data is stored
ON YOUR DEVICE (IndexedDB) and persists between visits. No accounts, no server.

------------------------------------------------------------------
OPTION A — Netlify Drop (easiest, free, no login needed to try)
------------------------------------------------------------------
1. Go to:  https://app.netlify.com/drop
2. Drag this ENTIRE folder onto the page.
3. Wait ~20 seconds. You'll get a live URL like  https://your-name.netlify.app
4. Open that URL on your phone.
5. In Safari: tap Share → "Add to Home Screen". Now it's an app icon.
   (In Chrome/Android: menu → "Install app" / "Add to Home screen".)

That's it. It works offline after the first load, and remembers your data.

Tip: to keep the same URL and update later, make a free Netlify account
and the drop becomes a permanent site you can re-drag to update.

------------------------------------------------------------------
OPTION B — GitHub Pages (if you prefer git)
------------------------------------------------------------------
1. Create a new GitHub repo.
2. Upload all files in this folder to the repo root.
3. Repo Settings → Pages → Source: deploy from branch → main → /root.
4. Your site appears at  https://<username>.github.io/<repo>/

------------------------------------------------------------------
IMPORTANT NOTES
------------------------------------------------------------------
• Data is per-device and per-browser. It lives in this site's storage on
  the phone you use. Clearing browser data / "website data" erases it.
• Includes: daily habits + streaks, the adaptive Coach, and a Finance tracker
  (income/expenses, per-category budgets, a savings goal, and a cash-flow flag).
• This is a great daily driver. When you outgrow it (real cloud sync across
  devices, a true home-screen streak widget, finance tracking), the next
  step is the native app — but this covers the core loop + coach today.

Files (don't rename): index.html, app.js, icons.js, manifest.json,
sw.js, icon-192.png, icon-512.png
