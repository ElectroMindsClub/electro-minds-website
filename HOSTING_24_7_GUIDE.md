# 24/7 Cloud Hosting Guide — Electro Minds Club

Because your project is stored on an external drive (`D:`) and your `C:` drive has limited space, running `node server.js` locally will stop whenever you unplug `D:` or shut down your laptop.

The permanent, zero-local-storage solution is to host this Node.js + Express server in the cloud so it runs **24/7 online** with a public `https://` address — even when your laptop is powered off and `D:` is disconnected.

---

## Recommended Option (Free 24/7 Cloud): GitHub + Render.com

This repository already includes `render.yaml` and a cloud-ready `package.json` (`start: node server.js`, dynamic `process.env.PORT`).

### Step 1 — Push Your Project Once to GitHub
Plug in `D:` one time, open PowerShell in `d:\electro minds club server`, and push to your club GitHub account (`@ElectroMindsClub`):

```powershell
cd "d:\electro minds club server"
git init
git add .
git commit -m "Electro Minds Club Official Web Portal"
git branch -M main
git remote add origin https://github.com/ElectroMindsClub/electro-minds-website.git
git push -u origin main
```

*(Make sure `.env` is NOT committed — `.gitignore` already protects it.)*

### Step 2 — Deploy 24/7 on Render.com (Free)
1. Go to [https://render.com](https://render.com) and sign in with your **GitHub** account.
2. Click **New +** -> **Web Service** (or **Blueprint** to auto-read `render.yaml`).
3. Select the repository `ElectroMindsClub/electro-minds-website`.
4. Confirm settings:
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** `Free` (or Starter for always-warm zero-sleep + Persistent Disk)
5. Click **Create Web Service**.
6. Within ~2 minutes, Render gives you a live 24/7 URL such as:
   `https://electro-minds-club.onrender.com`

Once deployed, you can **unplug your external `D:` drive and turn off your laptop** — the website remains live 24/7 for every student!

---

## Keeping Registrations Persistent 24/7
On Render's **Free** tier, the server filesystem resets after inactivity/redeploy. To make sure student registrations and Admin edits are never lost across cloud restarts:
- **Option A (Easiest):** Download the organized CSV sheet (`Admin -> Registrations CSV -> Download Organized CSV Sheet`) regularly, OR
- **Option B (Always-On Persistent Disk):** Attach a 1 GB Render Persistent Disk mounted at `/opt/render/project/src/data` (available on Render Starter plan), OR
- **Option C (Free External Keep-Alive + Database):** Deploy on **Koyeb** / **Railway** / **Fly.io** with a free PostgreSQL/Supabase volume, and use [UptimeRobot](https://uptimerobot.com) (free 5-minute ping to `/api/health`) so the free instance stays awake 24/7.

---

## Alternative Cloud Hosts (Same GitHub Repo, Zero `C:` Space Needed)
- **Railway** ([railway.app](https://railway.app)): Connect GitHub repo -> auto-detects Node.js -> supports persistent volumes directly.
- **Koyeb** ([koyeb.com](https://www.koyeb.com)): Free always-on nano web service from GitHub.
- **Fly.io** ([fly.io](https://fly.io)): Global edge Node.js hosting with persistent volumes (`fly launch`).
