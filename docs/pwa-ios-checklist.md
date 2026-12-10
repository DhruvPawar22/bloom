# Bloom PWA: iPhone test checklist (#28)

iOS only installs and runs a PWA over **HTTPS**, so the phone can't just open `http://<laptop-ip>:4173`.
Use a tunnel for both the API and the built frontend.

## 1. Start the API and tunnel it
```powershell
# terminal 1 (from backend/): listen on all interfaces
poetry run uvicorn server.main:app --host 0.0.0.0 --port 8000
# terminal 2: HTTPS tunnel to the API (cloudflared: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)
cloudflared tunnel --url http://localhost:8000
```
Copy the `https://....trycloudflare.com` URL it prints. Call it `API_URL`.

## 2. Build the frontend against that API and tunnel it
```powershell
# terminal 3 (from frontend/)
$env:VITE_API_URL = "API_URL"      # paste the URL from step 1
npm run build
npx vite preview --host --port 4173
# terminal 4: HTTPS tunnel to the built app
cloudflared tunnel --url http://localhost:4173
```
Copy that second URL. Call it `APP_URL`.

## 3. Install on the iPhone
1. Open `APP_URL` in **Safari** (not Chrome; only Safari can add to the home screen on iOS).
2. Log in (email + password). Google sign-in won't work on a tunnel URL unless you add it to the OAuth client.
3. Tap **Share**, then **Add to Home Screen**, then **Add**.
   (The in-app banner should also say "Install Bloom: tap Share, then Add to Home Screen" until you tap "Not now".)

## 4. Check each item
- [ ] The home-screen icon shows the rose circle with the pale dot (no black corners).
- [ ] The name under the icon is "Bloom".
- [ ] Launching from the icon opens **full screen**, with no Safari address bar or toolbar.
- [ ] The status bar at the top looks right (not overlapping the header; the page extends under it cleanly).
- [ ] You're still logged in after closing and reopening the app.
- [ ] The bottom nav sits above the home indicator and isn't cut off.
- [ ] Calendar, a daily log save, and the profile page all work.
- [ ] The install banner is **not** shown inside the installed app.
- [ ] Offline: turn on airplane mode, force-quit and reopen the app. The app shell loads (data won't load, which is expected: API responses aren't cached on purpose).

## 5. Report back
Note anything that fails and which iOS version you used, then close #28 if everything passes.
