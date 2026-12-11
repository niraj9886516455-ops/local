# Put the marketplace online (free): GitHub + MongoDB Atlas + Render

Your database is already online (MongoDB Atlas). You only need to host the Flask app.
You do **not** run `setup.py` on the server: the app sets itself up on first start from
the environment variables in Step 3 (admin account, catalog, demo shops).

## Step 1: Put the code on GitHub

1. Create a free account at github.com and click **New repository**. Name it `local-marketplace`.
   Leave "Add a README" unticked. Click **Create repository**.
2. Open a terminal **in the project folder** (the one that contains `backend` and `frontend`):

```
git init
git add .
git commit -m "Local marketplace"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/local-marketplace.git
git push -u origin main
```

3. Refresh the GitHub page and check that **`.env` is NOT in the repository** (only `.env.example`).
   The `.gitignore` file hides it. Your database password must never be on GitHub.

No git on your laptop? On the GitHub repository page click **uploading an existing file** and drag in
`backend` (without `venv` and `.env`), `frontend`, `README.md`, `DEPLOY.md` and `.gitignore`.

## Step 2: Let the host reach your database

MongoDB Atlas > **Network Access** > **Add IP Address** > **Allow Access from Anywhere** (`0.0.0.0/0`) > Confirm.

Render's free plan has no fixed IP address, so Atlas must accept connections from anywhere.
This is acceptable for a college project **only** with a strong, unique database password.

## Step 3: Create the web service on Render

1. Sign up at render.com with your GitHub account (no card needed for the free plan).
2. **New > Web Service** > choose your `local-marketplace` repository.
3. Fill in:

| Field | Value |
|---|---|
| Language | Python 3 |
| Build Command | `pip install -r backend/requirements.txt` |
| Start Command | `gunicorn --chdir backend app:app` |
| Instance Type | Free |

4. Open **Environment Variables** and add:

| Key | Value |
|---|---|
| `MONGO_URI` | your Atlas connection string (with your real password) |
| `DB_NAME` | `marketplace` |
| `SECRET_KEY` | a long random string (`py -c "import secrets; print(secrets.token_hex(32))"`) |
| `ADMIN_EMAIL` | the admin login email you want |
| `ADMIN_PASSWORD` | a strong admin password (minimum 8 characters) |
| `SEED_DEMO` | `true` (adds 6 demo shops so the site is not empty) |

5. Click **Create Web Service**. The first build takes a few minutes.
   When it says **Live**, open the URL it shows (`https://something.onrender.com`).

## Step 4: Check it

1. The home page shows products and category tiles.
2. `/login.html` > log in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` > the admin panel opens.
3. Register a test shop, approve it as admin, log in as that shop and sell an item.

Once the admin can log in, you may delete the `ADMIN_PASSWORD` variable in Render. It is only
used to create the admin the first time.

## Good to know

* **The free plan sleeps after about 15 minutes without visitors.** The next visit takes around a
  minute to wake up. Open the site a few minutes before a demo or before your teacher checks it.
* Changing code: push to GitHub (`git add .`, `git commit -m "change"`, `git push`) and Render redeploys.
* **Build failed?** Open the **Logs** tab and read the last red lines. Most common causes:
  wrong Build/Start command, or a missing environment variable.
* **Site loads but products fail with a database message?** Recheck Step 2 and the `MONGO_URI` password.
* Keep a local copy running (`py app.py`) as a backup for your demo.
* "Use my current location" needs HTTPS. Render gives you HTTPS automatically, so it works on the live site.
* The map and "Use my current location" need an internet connection and HTTPS (Render provides it).
* Optional variables for your own city: `DEMO_LAT`, `DEMO_LNG`, `DEMO_LABEL` (where the demo shops are placed).
