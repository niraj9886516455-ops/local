"""
Optional interactive setup you can run on your laptop:   py setup.py
(The app also sets itself up automatically - see ADMIN_EMAIL / ADMIN_PASSWORD in .env.example.)
It writes into your MongoDB Atlas database, so the data is available to the online site too.
"""
import getpass
import os

from dotenv import load_dotenv
from pymongo import MongoClient

import seed

load_dotenv()
client = MongoClient(os.getenv("MONGO_URI"), serverSelectionTimeoutMS=8000)
db = client[os.getenv("DB_NAME", "marketplace")]

try:
    client.admin.command("ping")
except Exception:
    raise SystemExit("\nCannot reach the database.\n"
                     "1) Check MONGO_URI in backend/.env\n"
                     "2) In MongoDB Atlas > Network Access, add your current IP address.\n")


def ask_password(prompt):
    while True:
        pw = getpass.getpass(prompt)
        if len(pw) >= 8:
            return pw
        print("Too short (minimum 8 characters).")


print(f"Removed {seed.tidy(db)} old test products")
ids = seed.seed_catalog(db)
print(f"Catalog ready: {len(ids)} items")

print("\n--- Admin account ---")
admin = db.users.find_one({"role": "admin"})
if admin:
    print(f"An admin already exists: {admin['email']}")
    if input("Reset its password? (y/n) [n]: ").strip().lower() == "y":
        seed.create_admin(db, admin["email"], ask_password("New admin password (min 8 characters): "))
        print("Password updated.")
else:
    email = input("Admin email [admin@marketplace.com]: ").strip().lower() or "admin@marketplace.com"
    seed.create_admin(db, email, ask_password("Admin password (min 8 characters): "))
    print(f"Admin created: {email}")

print("\n--- Demo data ---")
if input("Add demo shops and products so the site is not empty? (y/n) [y]: ").strip().lower() != "n":
    print("Demo shops are placed around a centre point so you can test the 5 km search.")
    print(f"Press Enter to use {seed.DEFAULT_DEMO_LABEL}, or type your own city centre.")
    lat, lng = seed.DEFAULT_DEMO_LAT, seed.DEFAULT_DEMO_LNG
    try:
        raw_lat = input(f"Latitude  [{lat}]: ").strip()
        raw_lng = input(f"Longitude [{lng}]: ").strip() if raw_lat else ""
        if raw_lat and raw_lng:
            lat, lng = float(raw_lat), float(raw_lng)
    except ValueError:
        print("Not a number, using the default centre.")
    print(f"Added {seed.seed_demo_shops(db, ids, (lat, lng))} demo shops.")
    if (lat, lng) != (seed.DEFAULT_DEMO_LAT, seed.DEFAULT_DEMO_LNG):
        print(f"Add these to backend/.env so the 'demo area' button uses your city:\n"
              f"DEMO_LAT={lat}\nDEMO_LNG={lng}\nDEMO_LABEL=Demo area")

print("\nSetup finished. Start the app with:  py app.py   then open http://127.0.0.1:5000")
