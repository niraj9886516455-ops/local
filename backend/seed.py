"""
Shared setup logic. Used by:
  * app.py    -> sets itself up automatically on first start (needed when hosted online)
  * setup.py  -> the interactive version you can run on your own laptop
Everything here is safe to run many times: it never creates duplicates.
"""
import math
import secrets
from datetime import datetime, timedelta, timezone

from werkzeug.security import generate_password_hash

# (name, category, emoji)
CATALOG = [
    ("Handmade Clay Pot", "Handicrafts", "🏺"), ("Bamboo Basket", "Handicrafts", "🧺"),
    ("Terracotta Planter", "Handicrafts", "🪴"), ("Hand-painted Wall Plate", "Handicrafts", "🍽️"),
    ("Cotton Kurta", "Apparel", "👕"), ("Handloom Saree", "Apparel", "🥻"),
    ("Silk Scarf", "Apparel", "🧣"), ("Woollen Cap", "Apparel", "🧢"),
    ("Organic Honey 500g", "Groceries", "🍯"), ("Cold-Pressed Coconut Oil", "Groceries", "🥥"),
    ("Mango Pickle", "Groceries", "🥭"), ("Basmati Rice 5kg", "Groceries", "🌾"),
    ("Bluetooth Speaker", "Electronics", "🔊"), ("Power Bank 10000mAh", "Electronics", "🔋"),
    ("Wired Earphones", "Electronics", "🎧"), ("Phone Stand", "Electronics", "📱"),
    ("Wooden Wall Clock", "Home & Decor", "🕰️"), ("Brass Table Lamp", "Home & Decor", "💡"),
    ("Cushion Cover Set", "Home & Decor", "🛋️"), ("Wooden Photo Frame", "Home & Decor", "🖼️"),
    ("Bike Repair Service", "Services", "🚲"), ("Tailoring Service", "Services", "🧵"),
    ("Laptop Repair", "Services", "💻"), ("Home Cleaning", "Services", "🧹"),
]

# Short descriptions for the demo products (real shops write their own caption for their own photo).
CAPTIONS = {
    "Handmade Clay Pot": "Hand-thrown clay pot with a natural finish, about 8 inches tall.",
    "Bamboo Basket": "Woven bamboo basket, sturdy and light, for storage or gifting.",
    "Terracotta Planter": "Classic terracotta planter with a drainage hole, ideal for herbs.",
    "Hand-painted Wall Plate": "Decorative wall plate painted by hand in traditional colours.",
    "Cotton Kurta": "Soft breathable cotton kurta, relaxed fit for everyday wear.",
    "Handloom Saree": "Handloom-woven saree with a classic border and a soft drape.",
    "Silk Scarf": "Lightweight scarf with a smooth finish in bright colours.",
    "Woollen Cap": "Warm woollen cap with a snug fit for cool mornings.",
    "Organic Honey 500g": "Raw organic honey in a 500 g jar, collected by local beekeepers.",
    "Cold-Pressed Coconut Oil": "Cold-pressed coconut oil for cooking and daily care.",
    "Mango Pickle": "Home-style mango pickle with traditional spices.",
    "Basmati Rice 5kg": "Long-grain aged basmati rice in a 5 kg bag.",
    "Bluetooth Speaker": "Portable Bluetooth speaker with clear sound and a long battery life.",
    "Power Bank 10000mAh": "10000 mAh power bank, charges a phone about three times.",
    "Wired Earphones": "Wired earphones with a built-in mic and a tangle-free cable.",
    "Phone Stand": "Foldable phone stand for desks and video calls.",
    "Wooden Wall Clock": "Quiet wooden wall clock with a clean, simple face.",
    "Brass Table Lamp": "Polished brass table lamp that gives a warm, soft light.",
    "Cushion Cover Set": "Set of cushion covers in a colourful woven fabric.",
    "Wooden Photo Frame": "Solid wood photo frame, ready to hang or stand.",
    "Bike Repair Service": "Cycle and scooter repair: punctures, brakes, chain and general service.",
    "Tailoring Service": "Stitching, alterations and repairs done by an experienced tailor.",
    "Laptop Repair": "Laptop repair, screen and battery replacement and clean-up.",
    "Home Cleaning": "Careful home cleaning by a trained team, at a time that suits you.",
}

# Demo shops are placed around a centre point (your city). Offsets are in km east (dx) and north (dy).
# Some are inside 5 km and some outside, so the radius filter has something to show.
DEFAULT_DEMO_LAT = 17.3850
DEFAULT_DEMO_LNG = 78.4867
DEFAULT_DEMO_LABEL = "Demo area (Hyderabad)"
DEFAULT_DEMO_CITY = "Hyderabad"
DEFAULT_DEMO_STATE = "Telangana"
DEFAULT_DEMO_PINCODE = "500001"

# building, street, landmark for each demo shop (city, state and pincode come from the demo place)
DEMO_ADDRESS = {
    "ravi.pottery@demo.local": ("Shop 14", "Market Road", "Old Clock Tower"),
    "meena.textiles@demo.local": ("Shop 7", "Station Road", "Railway Gate"),
    "green.farm@demo.local": ("Plot 22", "Lake View Road", "Community Park"),
    "tech.corner@demo.local": ("Shop 3, Ground Floor", "Commercial Complex Road", "City Mall"),
    "wood.works@demo.local": ("Unit 9", "Industrial Estate Road", "Water Tank"),
    "quick.fix@demo.local": ("Shop 1", "Highway Junction", "Petrol Pump"),
}

# shop name, owner name, email, area, dx km, dy km, {item: price}
DEMO_SHOPS = [
    ("Ravi Pottery", "Ravi Kumar", "ravi.pottery@demo.local", "Market Road", 0.8, 0.5,
     {"Handmade Clay Pot": (250, 320), "Terracotta Planter": (180, 240), "Hand-painted Wall Plate": 420,
      "Bamboo Basket": 310}),
    ("Meena Textiles", "Meena Devi", "meena.textiles@demo.local", "Station Road", -1.5, 1.0,
     {"Cotton Kurta": (799, 1099), "Handloom Saree": (2450, 3200), "Silk Scarf": (560, 799),
      "Woollen Cap": 199, "Cushion Cover Set": 650}),
    ("Green Farm Store", "Suresh Reddy", "green.farm@demo.local", "Lake View Colony", 2.5, -2.0,
     {"Organic Honey 500g": (320, 399), "Cold-Pressed Coconut Oil": 275, "Mango Pickle": (150, 180),
      "Basmati Rice 5kg": 540}),
    ("Tech Corner", "Anil Sharma", "tech.corner@demo.local", "Commercial Complex", -3.0, -3.5,
     {"Bluetooth Speaker": (1499, 1999), "Power Bank 10000mAh": (899, 1299), "Wired Earphones": (349, 499),
      "Phone Stand": 199, "Laptop Repair": 500}),
    ("Wood Works", "Lakshmi Rao", "wood.works@demo.local", "Industrial Estate", 4.5, 3.5,
     {"Wooden Wall Clock": (899, 1199), "Brass Table Lamp": 1150, "Wooden Photo Frame": 260,
      "Handmade Clay Pot": 275}),
    ("Quick Fix Garage", "Imran Khan", "quick.fix@demo.local", "Highway Junction", -6.0, 4.0,
     {"Bike Repair Service": 300, "Tailoring Service": 250, "Home Cleaning": 600}),
]


def tidy(db):
    """Unique email index, and remove products from the very first test seed (they have no owner)."""
    try:
        db.users.create_index("email", unique=True)
    except Exception:
        pass
    return db.products.delete_many({"vendor_email": {"$exists": False}}).deleted_count


def seed_catalog(db):
    """Fill the catalog. Returns {item name: catalog id}."""
    ids = {}
    for name, category, emoji in CATALOG:
        db.catalog.update_one({"name": name},
                              {"$set": {"category": category, "emoji": emoji}, "$unset": {"image": ""}},
                              upsert=True)
        item = db.catalog.find_one({"name": name})
        ids[name] = str(item["_id"])
        # keep products that already use this item in sync
        db.products.update_many({"catalog_id": ids[name]},
                                {"$set": {"category": category, "emoji": emoji}, "$unset": {"image": ""}})
    return ids


def create_admin(db, email, password):
    db.users.update_one(
        {"email": email.strip().lower()},
        {"$set": {"name": "Admin", "shop_name": "Admin", "role": "admin", "status": "approved",
                  "password_hash": generate_password_hash(password)},
         "$setOnInsert": {"created": datetime.now(timezone.utc)}},
        upsert=True)


def seed_demo_shops(db, catalog_ids, center=None, place=None):
    """Add the demo shops around `center` = (lat, lng). Re-running only refreshes their details."""
    lat0, lng0 = center or (DEFAULT_DEMO_LAT, DEFAULT_DEMO_LNG)
    city, state, pincode = place or (DEFAULT_DEMO_CITY, DEFAULT_DEMO_STATE, DEFAULT_DEMO_PINCODE)
    now = datetime.now(timezone.utc)
    for i, (shop, owner, email, area, dx, dy, items) in enumerate(DEMO_SHOPS):
        lat = lat0 + dy / 111.0
        lng = lng0 + dx / (111.0 * math.cos(math.radians(lat0)))
        db.users.update_one(
            {"email": email},
            {"$set": {"name": owner, "shop_name": shop, "role": "vendor", "status": "approved",
                      "area": area, "city": city, "state": state, "pincode": pincode,
                      "building": DEMO_ADDRESS[email][0], "street": DEMO_ADDRESS[email][1],
                      "landmark": DEMO_ADDRESS[email][2], "loc_source": "pin",
                      "lat": round(lat, 6), "lng": round(lng, 6)},
             # demo shops get a random password nobody knows, so they cannot be logged into
             "$setOnInsert": {"password_hash": generate_password_hash(secrets.token_urlsafe(24)),
                              "created": now}},
            upsert=True)
        for j, (item_name, value) in enumerate(items.items()):
            price, mrp = value if isinstance(value, tuple) else (value, None)
            cat = next(c for c in CATALOG if c[0] == item_name)
            fields = {"name": item_name, "category": cat[1], "emoji": cat[2], "vendor": shop, "active": True,
                      # spread the 'added' dates so only some items carry the NEW badge
                      "created": now - timedelta(days=(i * 5 + j * 4) % 30),
                      "caption": CAPTIONS.get(item_name, "")}
            if mrp:
                fields["mrp"] = mrp
            db.products.update_one(
                {"vendor_email": email, "catalog_id": catalog_ids[item_name]},
                {"$set": fields, "$setOnInsert": {"price": price, "in_stock": True}},
                upsert=True)
    return len(DEMO_SHOPS)


def bootstrap(db, admin_email=None, admin_password=None, demo=False, center=None, place=None):
    """Automatic first-start setup. Does nothing if everything already exists. Returns what it did."""
    did = []
    tidy(db)
    if db.catalog.count_documents({}) == 0:
        ids = seed_catalog(db)
        did.append("catalog filled")
    else:
        ids = {i["name"]: str(i["_id"]) for i in db.catalog.find()}
    if admin_email and admin_password and len(admin_password) >= 8 \
            and db.users.count_documents({"role": "admin"}) == 0:
        create_admin(db, admin_email, admin_password)
        did.append("admin created")
    # (also upgrades demo shops that were created before shops had a location)
    if demo and db.users.count_documents({"email": DEMO_SHOPS[0][2], "building": {"$exists": True}}) == 0:
        seed_demo_shops(db, ids, center, place)
        did.append("demo shops added")
    return did
