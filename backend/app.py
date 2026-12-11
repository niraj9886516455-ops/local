"""
Local Business Digital Marketplace - backend
Flask (web server + API)  +  MongoDB Atlas (database)  +  JWT (login tokens)

Flow of every feature:
    browser page  ->  fetch("/api/...")  ->  Flask route  ->  MongoDB  ->  JSON  ->  page

Near-me search: every approved shop has a latitude/longitude. A customer sends their own
position and a radius (default 5 km); the server measures the distance to each shop
(haversine formula) and only returns shops and products inside that circle.
"""
import json
import math
import os
import re
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

import jwt
from bson import Binary, ObjectId
from dotenv import load_dotenv
from flask import Flask, Response, jsonify, request
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError, ServerSelectionTimeoutError
from werkzeug.security import check_password_hash, generate_password_hash

import seed

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise SystemExit("SECRET_KEY is missing. Add it to backend/.env (see .env.example).")

# The frontend folder is served by Flask itself, so pages and API share one address.
app = Flask(__name__, static_folder="../frontend", static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024      # no request may be bigger than 2 MB
MAX_PHOTO_BYTES = 1_500_000

client = MongoClient(os.getenv("MONGO_URI"), serverSelectionTimeoutMS=8000)
db = client[os.getenv("DB_NAME", "marketplace")]


def _float_env(name, default):
    try:
        return float(os.getenv(name, default))
    except (TypeError, ValueError):
        return default


# The area where the demo shops are placed (change in .env to your own city).
DEMO_LAT = _float_env("DEMO_LAT", seed.DEFAULT_DEMO_LAT)
DEMO_LNG = _float_env("DEMO_LNG", seed.DEFAULT_DEMO_LNG)
DEMO_LABEL = os.getenv("DEMO_LABEL", seed.DEFAULT_DEMO_LABEL)
DEMO_PLACE = (os.getenv("DEMO_CITY", seed.DEFAULT_DEMO_CITY), os.getenv("DEMO_STATE", seed.DEFAULT_DEMO_STATE),
              os.getenv("DEMO_PINCODE", seed.DEFAULT_DEMO_PINCODE))

# ---- automatic first-start setup (so nothing has to be run by hand when hosted online) ----
# Set ADMIN_EMAIL + ADMIN_PASSWORD (and optionally SEED_DEMO=true) in the environment.
# It fills the catalog, creates the admin and adds demo shops only if they do not exist yet.
try:
    _did = seed.bootstrap(db,
                          admin_email=os.getenv("ADMIN_EMAIL"),
                          admin_password=os.getenv("ADMIN_PASSWORD"),
                          demo=os.getenv("SEED_DEMO", "").lower() in ("1", "true", "yes"),
                          center=(DEMO_LAT, DEMO_LNG), place=DEMO_PLACE)
    if _did:
        print("Auto-setup:", ", ".join(_did))
except Exception as _e:        # never stop the website just because setup could not run
    print("Auto-setup skipped:", _e)

# The six categories from the project deck. Colours are used by the frontend.
CATEGORIES = [
    {"name": "Handicrafts",  "emoji": "🏺", "color": "#f2b9a0"},
    {"name": "Apparel",      "emoji": "👕", "color": "#b9d3f2"},
    {"name": "Groceries",    "emoji": "🍯", "color": "#f6dd8f"},
    {"name": "Electronics",  "emoji": "🔊", "color": "#c9c3f0"},
    {"name": "Home & Decor", "emoji": "🛋️", "color": "#bfe3cf"},
    {"name": "Services",     "emoji": "🔧", "color": "#f0c4d8"},
]
CATEGORY_NAMES = [c["name"] for c in CATEGORIES]
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"]
STATE_ALIASES = {"nct of delhi": "Delhi", "national capital territory of delhi": "Delhi", "jammu & kashmir": "Jammu and Kashmir",
                 "orissa": "Odisha", "pondicherry": "Puducherry", "andaman & nicobar islands": "Andaman and Nicobar Islands"}
PINCODE_RE = re.compile(r"^[1-9][0-9]{5}$")
LOC_SOURCES = ("gps", "search", "pin")
DEFAULT_RADIUS_KM = 5.0
MAX_RADIUS_KM = 50.0
IN_STOCK = {"$ne": False}          # products without the field count as available
ACTIVE = {"$ne": False}            # products of rejected vendors are hidden


# ---------------------------------------------------------------- helpers
def body():
    """The JSON the browser sent, or an empty dict if it was missing/invalid."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def text(data, key, max_len=100):
    """A cleaned-up string field from the request (never crashes on bad input)."""
    value = data.get(key, "")
    return value.strip()[:max_len] if isinstance(value, str) else ""


def get_current_user():
    """Read the token from the 'Authorization: Bearer ...' header and find its owner."""
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    try:
        payload = jwt.decode(header.split(" ", 1)[1], SECRET_KEY, algorithms=["HS256"])
    except jwt.InvalidTokenError:          # fake, damaged or expired token
        return None
    return db.users.find_one({"email": payload.get("email")})


def current(role):
    """The logged-in user, but only if they have the given role and are approved."""
    user = get_current_user()
    if user and user.get("role") == role and user.get("status") == "approved":
        return user
    return None


def parse_price(value):
    """Return a valid price or None."""
    if isinstance(value, bool):
        return None
    try:
        price = round(float(value), 2)
    except (TypeError, ValueError):
        return None
    return price if 0 < price <= 1_000_000 else None


def parse_coords(lat, lng):
    """Return (lat, lng) as floats, or None if they are not a real position."""
    if isinstance(lat, bool) or isinstance(lng, bool):
        return None
    try:
        lat, lng = float(lat), float(lng)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(lat) and math.isfinite(lng)) or abs(lat) > 90 or abs(lng) > 180:
        return None
    return lat, lng


def clean_phone(value):
    """Indian mobile number: returns the 10 digits or None."""
    if not isinstance(value, str):
        return None
    digits = re.sub(r"\D", "", value)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits if re.fullmatch(r"[6-9]\d{9}", digits) else None


def in_india(lat, lng):
    """A rough box around India. Catches swapped numbers and pins placed in the wrong country."""
    return 6.0 <= lat <= 37.6 and 68.0 <= lng <= 97.6


def normalise_state(value):
    value = (value or "").strip()
    low = value.lower()
    for state in INDIAN_STATES:
        if state.lower() == low:
            return state
    return STATE_ALIASES.get(low, "")


def format_address(shop):
    """One readable line: 'Shop 12, MG Road, near Bus Stand, Kukatpally, Hyderabad, Telangana 500072'."""
    landmark = (shop.get("landmark") or "").strip()
    # add "Near" only when the landmark does not already say where it is ("Opposite the bus stand", "Next to ...")
    if landmark and not re.match(r"(?i)^(near|opposite|opp\.?|next to|beside|behind|above|below|in front of|adjacent|across|inside|back of|front of)\b", landmark):
        landmark = "Near " + landmark
    landmark = landmark[:1].upper() + landmark[1:]
    parts = [shop.get("building"), shop.get("street"), landmark or None, shop.get("area"), shop.get("city")]
    tail = " ".join(x for x in (shop.get("state"), shop.get("pincode")) if x)
    parts.append(tail or None)
    return ", ".join(p for p in parts if p)


def shop_fields(data):
    """Validate the shop's contact, full address and map pin. Returns (fields, error)."""
    phone = clean_phone(data.get("phone"))
    building = text(data, "building", 80)
    street = text(data, "street", 100)
    landmark = text(data, "landmark", 80)
    area = text(data, "area", 80)
    city = text(data, "city", 60)
    state = normalise_state(data.get("state") if isinstance(data.get("state"), str) else "")
    pincode = re.sub(r"\s", "", data.get("pincode")) if isinstance(data.get("pincode"), str) else ""
    where = parse_coords(data.get("lat"), data.get("lng"))

    if not phone:
        return None, "Enter a valid 10-digit mobile number"
    if not building:
        return None, "Enter your shop or building number (for example: Shop 12)"
    if len(street) < 2:
        return None, "Enter the street or road name"
    if len(area) < 2:
        return None, "Enter your area or locality"
    if len(city) < 2:
        return None, "Enter your city or town"
    if not state:
        return None, "Choose your state"
    if not PINCODE_RE.match(pincode):
        return None, "Enter a valid 6-digit pincode"
    if not where:
        return None, "Place your shop on the map: use your current location, search, or tap the map"
    if not in_india(*where):
        return None, "The map pin is outside India. Please move it to your shop"

    accuracy = None
    try:
        raw = data.get("accuracy")
        if raw not in (None, "") and not isinstance(raw, bool):
            accuracy = float(raw)
            if not (math.isfinite(accuracy) and 0 <= accuracy <= 100000):
                accuracy = None
    except (TypeError, ValueError):
        accuracy = None
    source = data.get("loc_source") if data.get("loc_source") in LOC_SOURCES else "pin"
    return {"phone": phone, "building": building, "street": street, "landmark": landmark, "area": area,
            "city": city, "state": state, "pincode": pincode, "lat": round(where[0], 6), "lng": round(where[1], 6),
            "accuracy_m": round(accuracy) if accuracy is not None else None, "loc_source": source}, None


def distance_km(lat1, lng1, lat2, lng2):
    """Straight-line distance over the Earth's surface (haversine formula)."""
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = (math.sin((p2 - p1) / 2) ** 2
         + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2)
    return 2 * r * math.asin(math.sqrt(a))


def location_args():
    """(lat, lng, radius_km) from the query string, or None if the customer sent no location."""
    where = parse_coords(request.args.get("lat"), request.args.get("lng"))
    if not where:
        return None
    try:
        radius = float(request.args.get("radius", DEFAULT_RADIUS_KM))
    except ValueError:
        radius = DEFAULT_RADIUS_KM
    if not math.isfinite(radius):
        radius = DEFAULT_RADIUS_KM
    return where[0], where[1], min(max(radius, 0.5), MAX_RADIUS_KM)


def nearby_shops(lat, lng, radius_km):
    """Approved shops inside the circle, nearest first: a list of (shop document, km).

    A cheap 'bounding box' query narrows the shops in the database first, then the exact
    distance is measured. (For thousands of shops, a MongoDB 2dsphere index would be the next step.)
    """
    dlat = radius_km / 111.0
    dlng = radius_km / (111.0 * max(math.cos(math.radians(lat)), 0.01))
    found = []
    for shop in db.users.find({"role": "vendor", "status": "approved",
                               "lat": {"$gte": lat - dlat, "$lte": lat + dlat},
                               "lng": {"$gte": lng - dlng, "$lte": lng + dlng}},
                              {"password_hash": 0}):
        km = distance_km(lat, lng, shop["lat"], shop["lng"])
        if km <= radius_km:
            found.append((shop, round(km, 1)))
    found.sort(key=lambda pair: pair[1])
    return found


def public_shop(shop):
    """What customers may see about a shop (never the owner's email)."""
    return {"shop_name": shop["shop_name"], "area": shop.get("area", ""), "city": shop.get("city", ""),
            "address": format_address(shop), "phone": shop.get("phone", ""),
            "lat": shop.get("lat"), "lng": shop.get("lng")}


def decorate(p):
    """Add the fields the storefront shows: % off (from the vendor's own original price) and a 'new' flag."""
    if "_id" in p:
        p["id"] = str(p.pop("_id"))                      # the listing's public id (for the product page)
    photo = p.pop("photo_id", None)
    if photo:
        p["image"] = "/api/photos/" + photo              # an uploaded photo beats an old photo link
    mrp, price = p.get("mrp"), p.get("price", 0)
    if isinstance(mrp, (int, float)) and mrp > price > 0:
        p["discount"] = int(round((mrp - price) * 100 / mrp))
    else:
        p.pop("mrp", None)
    p.pop("views", None)
    created = p.pop("created", None)
    if isinstance(created, datetime):
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        p["is_new"] = (datetime.now(timezone.utc) - created).days < 14
    return p


def available_count(email):
    return db.products.count_documents({"vendor_email": email, "active": ACTIVE, "in_stock": IN_STOCK})


def image_type(data):
    """Recognise real JPEG / PNG / WebP files by their first bytes (SVG and others are refused)."""
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


@app.errorhandler(413)
def too_large(_error):
    return jsonify({"error": "That file is too large. Please choose a smaller photo."}), 413


@app.errorhandler(ServerSelectionTimeoutError)
def database_unreachable(_error):
    # Most common cause: the current network's IP is not in Atlas > Network Access.
    return jsonify({"error": "Cannot reach the database. In MongoDB Atlas open "
                             "Network Access and add your current IP address."}), 503


# ---------------------------------------------------------------- pages + health + config
@app.route("/")
def home():
    return app.send_static_file("index.html")


@app.route("/api/health")
def health():
    client.admin.command("ping")
    return jsonify({"status": "connected", "database": db.name})


@app.route("/api/config")
def config():
    return jsonify({"demo": {"lat": DEMO_LAT, "lng": DEMO_LNG, "label": DEMO_LABEL},
                    "default_radius": DEFAULT_RADIUS_KM, "states": INDIAN_STATES})


# ---- place search (turns "Banjara Hills" or a pincode into coordinates) ----
# Uses the free OpenStreetMap Nominatim service. Its policy: at most 1 request per second,
# identify the app, show attribution, no autocomplete. So the server does it: one at a time,
# with a User-Agent, and remembers answers.
_geo_lock = threading.Lock()
_geo_last = [0.0]
_geo_cache = {}


def _nominatim(path, params):
    """One polite call to OpenStreetMap's Nominatim: one at a time, 1 request/second, with a User-Agent."""
    url = "https://nominatim.openstreetmap.org/" + path + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        "User-Agent": "LocalMarketplace/1.0 (college project)", "Accept-Language": "en"})
    with _geo_lock:
        wait = 1.1 - (time.time() - _geo_last[0])
        if wait > 0:
            time.sleep(wait)
        try:
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.load(resp)
        except Exception:
            data = None
        _geo_last[0] = time.time()
    return data


def _remember(key, value):
    if len(_geo_cache) > 500:
        _geo_cache.clear()
    _geo_cache[key] = value


@app.route("/api/geocode")
def geocode():
    query = request.args.get("q", "").strip()[:120]
    if len(query) < 3:
        return jsonify({"error": "Type at least 3 characters"}), 400
    key = "s:" + query.lower()
    if key in _geo_cache:
        return jsonify(_geo_cache[key])
    data = _nominatim("search", {"q": query, "format": "jsonv2", "limit": 5, "countrycodes": "in"})
    if data is None:
        return jsonify({"error": "Place search is not available right now. "
                                 "Use 'Use my current location' or tap the map instead."}), 502
    results = []
    for item in data if isinstance(data, list) else []:
        where = parse_coords(item.get("lat"), item.get("lon"))
        if where:
            results.append({"label": str(item.get("display_name", ""))[:140], "lat": where[0], "lng": where[1]})
    _remember(key, results)
    return jsonify(results)


@app.route("/api/reverse-geocode")
def reverse_geocode():
    """The address at a map pin, used to pre-fill the registration form (the vendor can edit it)."""
    where = parse_coords(request.args.get("lat"), request.args.get("lng"))
    if not where or not in_india(*where):
        return jsonify({"error": "That position is not in India"}), 400
    key = "r:%.5f,%.5f" % where
    if key in _geo_cache:
        return jsonify(_geo_cache[key])
    data = _nominatim("reverse", {"lat": where[0], "lon": where[1], "format": "jsonv2", "addressdetails": 1,
                                  "zoom": 18})
    if data is None:
        return jsonify({"error": "Could not look up the address for this pin. Please type it in."}), 502
    addr = data.get("address") if isinstance(data, dict) else None
    addr = addr if isinstance(addr, dict) else {}
    pick = lambda *names: next((str(addr[n]) for n in names if addr.get(n)), "")
    postcode = re.sub(r"\s", "", str(addr.get("postcode", "")))
    result = {
        "building": pick("house_number")[:80], "street": pick("road", "pedestrian", "footway")[:100],
        "area": pick("suburb", "neighbourhood", "city_district", "quarter", "hamlet")[:80],
        "city": pick("city", "town", "village", "municipality", "county", "state_district")[:60],
        "state": normalise_state(addr.get("state")), "pincode": postcode if PINCODE_RE.match(postcode) else "",
        "label": str(data.get("display_name", ""))[:140] if isinstance(data, dict) else ""}
    _remember(key, result)
    return jsonify(result)


# ---------------------------------------------------------------- public API (customers)
@app.route("/api/categories")
def categories():
    return jsonify(CATEGORIES)


@app.route("/api/stats")
def public_stats():
    """Real numbers for the home page trust strip."""
    shops = db.users.count_documents({"role": "vendor", "status": "approved", "lat": {"$exists": True}})
    items = db.products.count_documents({"active": ACTIVE, "in_stock": IN_STOCK})
    offers = sum(1 for p in db.products.find({"active": ACTIVE, "in_stock": IN_STOCK, "mrp": {"$gt": 0}},
                                            {"price": 1, "mrp": 1}) if p["mrp"] > p["price"])
    return jsonify({"shops": shops, "items": items, "offers": offers, "categories": len(CATEGORIES)})


@app.route("/api/nearby-shops")
def nearby_shops_api():
    where = location_args()
    if not where:
        return jsonify({"error": "lat and lng are required"}), 400
    shops = []
    for shop, km in nearby_shops(*where):
        count = available_count(shop["email"])
        if count:                                   # only shops with something to buy
            shops.append(dict(public_shop(shop), distance_km=km, item_count=count))
    return jsonify(shops)


@app.route("/api/products")
def products():
    """Products from approved shops. With lat/lng: only shops inside the radius, with distance."""
    query = {"active": ACTIVE, "in_stock": IN_STOCK}
    category = request.args.get("category", "")
    search = request.args.get("search", "").strip()[:60]
    if category in CATEGORY_NAMES:
        query["category"] = category
    if search:
        rx = {"$regex": re.escape(search), "$options": "i"}
        query["$or"] = [{"name": rx}, {"caption": rx}]

    price = {}
    for arg, op in (("min_price", "$gte"), ("max_price", "$lte")):
        try:
            value = float(request.args.get(arg, ""))
            if math.isfinite(value):
                price[op] = value
        except ValueError:
            pass
    if price:
        query["price"] = price

    distances = None
    where = location_args()
    if where:
        distances = {shop["email"]: km for shop, km in nearby_shops(*where)}
        if not distances:
            return jsonify({"items": [], "total": 0})
        query["vendor_email"] = {"$in": list(distances)}

    sort = request.args.get("sort", "new")
    order = {"price_asc": [("price", 1)], "price_desc": [("price", -1)]}.get(sort, [("created", -1)])
    items = list(db.products.find(query, {"catalog_id": 0, "active": 0}).sort(order))
    for p in items:
        email = p.pop("vendor_email", None)          # customers never see vendor emails
        if distances is not None:
            p["distance_km"] = distances.get(email)
        decorate(p)
    if request.args.get("deals") in ("1", "true"):
        items = [p for p in items if p.get("discount")]
    if sort == "nearest" and distances is not None:
        items.sort(key=lambda p: (p["distance_km"], p["price"]))
    elif sort == "discount":
        items.sort(key=lambda p: -p.get("discount", 0))

    try:
        offset = max(int(request.args.get("offset", 0)), 0)
        limit = min(max(int(request.args.get("limit", 24)), 1), 60)
    except ValueError:
        offset, limit = 0, 24
    return jsonify({"items": items[offset:offset + limit], "total": len(items)})


@app.route("/api/shop")
def shop():
    """Public shop page data: contact, location, distance (if the customer sent theirs) and items."""
    name = request.args.get("name", "")
    vendor = db.users.find_one({"role": "vendor", "status": "approved", "shop_name": name})
    if not vendor:
        return jsonify({"error": "Shop not found"}), 404
    items = list(db.products.find(
        {"vendor_email": vendor["email"], "active": ACTIVE, "in_stock": IN_STOCK},
        {"vendor_email": 0, "catalog_id": 0, "active": 0}).sort("created", -1))
    items = [decorate(p) for p in items]
    data = dict(public_shop(vendor), items=items)
    where = parse_coords(request.args.get("lat"), request.args.get("lng"))
    if where and vendor.get("lat") is not None:
        data["distance_km"] = round(distance_km(where[0], where[1], vendor["lat"], vendor["lng"]), 1)
    return jsonify(data)


@app.route("/api/product/<product_id>")
def product_detail(product_id):
    """One product with its photo, caption, shop and related items (the product page)."""
    try:
        oid = ObjectId(product_id)
    except Exception:
        return jsonify({"error": "Product not found"}), 404
    doc = db.products.find_one({"_id": oid, "active": ACTIVE, "in_stock": IN_STOCK})
    vendor = db.users.find_one({"email": doc["vendor_email"], "role": "vendor", "status": "approved"}) if doc else None
    if not doc or not vendor:
        return jsonify({"error": "This item is not available right now"}), 404
    db.products.update_one({"_id": oid}, {"$inc": {"views": 1}})      # used to recommend popular items

    hidden = {"vendor_email": 0, "catalog_id": 0, "active": 0}
    where = parse_coords(request.args.get("lat"), request.args.get("lng"))
    shop_info = public_shop(vendor)
    if where and vendor.get("lat") is not None:
        shop_info["distance_km"] = round(distance_km(where[0], where[1], vendor["lat"], vendor["lng"]), 1)

    item = decorate({k: v for k, v in doc.items() if k not in hidden})
    live = {"active": ACTIVE, "in_stock": IN_STOCK}
    more = [decorate(p) for p in db.products.find(
        dict(live, vendor_email=doc["vendor_email"], _id={"$ne": oid}), hidden).sort("created", -1).limit(8)]

    # similar items from other shops: nearest first when the customer's place is known
    similar = []
    near = {s["email"]: km for s, km in nearby_shops(where[0], where[1], 25)} if where else None
    for p in db.products.find(dict(live, category=doc["category"], vendor_email={"$ne": doc["vendor_email"]}),
                              {"catalog_id": 0, "active": 0}).sort("created", -1).limit(60):
        email = p.pop("vendor_email", None)
        if near is not None:
            if email not in near:
                continue
            p["distance_km"] = near[email]
        similar.append(decorate(p))
    if near is not None:
        similar.sort(key=lambda p: p["distance_km"])
    return jsonify({"item": item, "shop": shop_info, "more_from_shop": more, "similar": similar[:8]})


@app.route("/api/photos/<photo_id>")
def get_photo(photo_id):
    try:
        doc = db.photos.find_one({"_id": ObjectId(photo_id)})
    except Exception:
        doc = None
    if not doc:
        return jsonify({"error": "Photo not found"}), 404
    resp = Response(bytes(doc["data"]), mimetype=doc["type"])
    resp.headers["Cache-Control"] = "public, max-age=86400"       # each upload gets a new id, so caching is safe
    resp.headers["X-Content-Type-Options"] = "nosniff"
    return resp


# ---------------------------------------------------------------- accounts
@app.route("/api/register", methods=["POST"])
def register():
    data = body()
    name = text(data, "name", 60)
    shop_name = text(data, "shop_name", 60)
    email = text(data, "email", 120).lower()
    password = data.get("password") if isinstance(data.get("password"), str) else ""

    if not name or not shop_name or not email or not password:
        return jsonify({"error": "All fields are required"}), 400
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Please enter a valid email address"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400
    fields, error = shop_fields(data)
    if error:
        return jsonify({"error": error}), 400
    if db.users.find_one({"email": email}):
        return jsonify({"error": "This email is already registered"}), 409
    if db.users.find_one({"shop_name": shop_name}):
        return jsonify({"error": "This shop name is already taken"}), 409

    try:
        db.users.insert_one(dict(fields, **{
            "name": name,
            "email": email,
            "password_hash": generate_password_hash(password),   # never store the password itself
            "shop_name": shop_name,
            "role": "vendor",
            "status": "pending",                                  # waits for admin approval
            "created": datetime.now(timezone.utc),
        }))
    except DuplicateKeyError:
        return jsonify({"error": "This email is already registered"}), 409
    return jsonify({"message": "Registered! You can log in once an admin approves your shop."}), 201


@app.route("/api/login", methods=["POST"])
def login():
    data = body()
    email = text(data, "email", 120).lower()
    password = data.get("password") if isinstance(data.get("password"), str) else ""

    user = db.users.find_one({"email": email})
    # one message for both mistakes, so nobody can find out which emails exist
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Wrong email or password"}), 401
    if user.get("status") == "pending":
        return jsonify({"error": "Your shop is waiting for admin approval"}), 403
    if user.get("status") != "approved":
        return jsonify({"error": "Your shop was not approved. Please contact the admin"}), 403

    token = jwt.encode(
        {"email": user["email"], "role": user["role"],
         "exp": datetime.now(timezone.utc) + timedelta(hours=8)},
        SECRET_KEY, algorithm="HS256")
    return jsonify({"token": token, "name": user["name"],
                    "shop_name": user["shop_name"], "role": user["role"]})


# ---------------------------------------------------------------- vendor API
@app.route("/api/vendor/profile")
def get_profile():
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    keys = ("phone", "building", "street", "landmark", "area", "city", "state", "pincode",
            "lat", "lng", "accuracy_m", "loc_source")
    out = {k: user.get(k, "" if k not in ("lat", "lng", "accuracy_m") else None) for k in keys}
    out.update({"shop_name": user["shop_name"], "has_location": user.get("lat") is not None,
                "address": format_address(user), "complete": bool(user.get("building") and user.get("city")
                                                                  and user.get("pincode"))})
    return jsonify(out)


@app.route("/api/vendor/profile", methods=["PUT"])
def update_profile():
    """The shop's phone, area and map location. (The shop name stays fixed: products refer to it.)"""
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    fields, error = shop_fields(body())
    if error:
        return jsonify({"error": error}), 400
    db.users.update_one({"_id": user["_id"]}, {"$set": fields})
    return jsonify({"message": "Shop details saved"})


@app.route("/api/catalog")
def catalog():
    """The master list of items a vendor can choose to sell."""
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    mine = {p["catalog_id"] for p in db.products.find({"vendor_email": user["email"]},
                                                       {"catalog_id": 1}) if "catalog_id" in p}
    items = []
    for item in db.catalog.find().sort([("category", 1), ("name", 1)]):
        item["id"] = str(item.pop("_id"))
        item.pop("image", None)
        item["listed"] = item["id"] in mine
        items.append(item)
    return jsonify(items)


@app.route("/api/vendor/listings")
def my_listings():
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    items = list(db.products.find({"vendor_email": user["email"]},
                                  {"_id": 0, "vendor_email": 0, "active": 0}).sort("created", -1))
    for p in items:
        p["in_stock"] = p.get("in_stock") is not False
        photo = p.pop("photo_id", None)
        p["has_photo"] = bool(photo)
        if photo:
            p["image"] = "/api/photos/" + photo
    return jsonify(items)


@app.route("/api/vendor/listings", methods=["POST"])
def add_listing():
    """The vendor picks a catalog item and sets their own price."""
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    data = body()

    price = parse_price(data.get("price"))
    if price is None:
        return jsonify({"error": "Enter a price above 0"}), 400
    try:
        item = db.catalog.find_one({"_id": ObjectId(data.get("catalog_id"))})
    except Exception:
        item = None
    if not item:
        return jsonify({"error": "Item not found"}), 404

    catalog_id = str(item["_id"])
    if db.products.find_one({"vendor_email": user["email"], "catalog_id": catalog_id}):
        return jsonify({"error": "You already sell this item"}), 409

    doc = {
        "name": item["name"], "category": item["category"], "emoji": item.get("emoji", "🛍️"),
        "price": price,
        "vendor": user["shop_name"],            # taken from the token, never from the form
        "vendor_email": user["email"], "catalog_id": catalog_id,
        "in_stock": True, "active": True, "created": datetime.now(timezone.utc),
    }
    if data.get("mrp") not in (None, ""):
        mrp = parse_price(data.get("mrp"))
        if mrp is None or mrp <= price:
            return jsonify({"error": "The original price (MRP) must be higher than your price"}), 400
        doc["mrp"] = mrp
    caption = text(data, "caption", 140)
    if caption:
        doc["caption"] = caption
    db.products.insert_one(doc)
    return jsonify({"message": "Added to your shop"}), 201


@app.route("/api/vendor/listings/<catalog_id>", methods=["PUT"])
def update_listing(catalog_id):
    """Change the price, original price (to show an offer), availability, or photo link."""
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    # the filter includes the vendor's own email, so nobody can edit another shop's item
    item = db.products.find_one({"vendor_email": user["email"], "catalog_id": catalog_id})
    if not item:
        return jsonify({"error": "Listing not found"}), 404
    data = body()
    to_set, to_unset = {}, {}

    price = item["price"]
    if "price" in data:
        price = parse_price(data.get("price"))
        if price is None:
            return jsonify({"error": "Enter a price above 0"}), 400
        to_set["price"] = price
    if "in_stock" in data:
        if not isinstance(data["in_stock"], bool):
            return jsonify({"error": "in_stock must be true or false"}), 400
        to_set["in_stock"] = data["in_stock"]
    if "mrp" in data:                                    # empty = remove the offer
        if data["mrp"] in (None, ""):
            to_unset["mrp"] = ""
        else:
            mrp = parse_price(data.get("mrp"))
            if mrp is None or mrp <= price:
                return jsonify({"error": "The original price (MRP) must be higher than your price"}), 400
            to_set["mrp"] = mrp
    elif "price" in data and item.get("mrp") and item["mrp"] <= price:
        to_unset["mrp"] = ""                             # the old offer no longer makes sense
    if "caption" in data:
        caption = text(data, "caption", 140)
        if caption:
            to_set["caption"] = caption
        else:
            to_unset["caption"] = ""
    if "image" in data:
        image = text(data, "image", 500)
        if image and not image.startswith("https://"):
            return jsonify({"error": "The photo link must start with https://"}), 400
        if image:
            to_set["image"] = image
        else:
            to_unset["image"] = ""
    if not to_set and not to_unset:
        return jsonify({"error": "Nothing to update"}), 400

    update = {}
    if to_set:
        update["$set"] = to_set
    if to_unset:
        update["$unset"] = to_unset
    db.products.update_one({"_id": item["_id"]}, update)
    return jsonify({"message": "Saved"})


@app.route("/api/vendor/listings/<catalog_id>", methods=["DELETE"])
def delete_listing(catalog_id):
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    item = db.products.find_one({"vendor_email": user["email"], "catalog_id": catalog_id})
    if not item:
        return jsonify({"error": "Listing not found"}), 404
    db.products.delete_one({"_id": item["_id"]})
    drop_photo(item.get("photo_id"))
    return jsonify({"message": "Item removed from your shop"})


def drop_photo(photo_id):
    if photo_id:
        try:
            db.photos.delete_one({"_id": ObjectId(photo_id)})
        except Exception:
            pass


@app.route("/api/vendor/listings/<catalog_id>/photo", methods=["POST"])
def upload_photo(catalog_id):
    """The vendor's own photo of this product. The browser sends the image bytes (already shrunk)."""
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    item = db.products.find_one({"vendor_email": user["email"], "catalog_id": catalog_id})
    if not item:
        return jsonify({"error": "Listing not found"}), 404
    data = request.get_data(cache=False)
    if not data:
        return jsonify({"error": "No photo received"}), 400
    kind = image_type(data)
    if not kind:
        return jsonify({"error": "Please choose a JPG, PNG or WebP photo"}), 400
    if len(data) > MAX_PHOTO_BYTES:
        return jsonify({"error": "That photo is too large. Please choose a smaller one."}), 413
    new_id = str(db.photos.insert_one({"data": Binary(data), "type": kind, "vendor_email": user["email"],
                                       "created": datetime.now(timezone.utc)}).inserted_id)
    db.products.update_one({"_id": item["_id"]}, {"$set": {"photo_id": new_id}})
    drop_photo(item.get("photo_id"))                    # the old photo is replaced
    return jsonify({"message": "Photo saved", "image": "/api/photos/" + new_id})


@app.route("/api/vendor/listings/<catalog_id>/photo", methods=["DELETE"])
def delete_photo(catalog_id):
    user = current("vendor")
    if not user:
        return jsonify({"error": "Please log in as an approved vendor"}), 401
    item = db.products.find_one({"vendor_email": user["email"], "catalog_id": catalog_id})
    if not item:
        return jsonify({"error": "Listing not found"}), 404
    db.products.update_one({"_id": item["_id"]}, {"$unset": {"photo_id": ""}})
    drop_photo(item.get("photo_id"))
    return jsonify({"message": "Photo removed"})


# ---------------------------------------------------------------- admin API
@app.route("/api/admin/stats")
def admin_stats():
    if not current("admin"):
        return jsonify({"error": "Admins only"}), 403
    return jsonify({
        "vendors": db.users.count_documents({"role": "vendor"}),
        "pending": db.users.count_documents({"role": "vendor", "status": "pending"}),
        "products": db.products.count_documents({}),
        "catalog": db.catalog.count_documents({}),
    })


@app.route("/api/admin/vendors")
def admin_vendors():
    if not current("admin"):
        return jsonify({"error": "Admins only"}), 403
    vendors = list(db.users.find({"role": "vendor"}, {"_id": 0, "password_hash": 0})
                   .sort("created", -1))
    for v in vendors:
        v["has_location"] = v.get("lat") is not None
        v["address"] = format_address(v)
    return jsonify(vendors)


@app.route("/api/admin/vendor-status", methods=["POST"])
def admin_vendor_status():
    if not current("admin"):
        return jsonify({"error": "Admins only"}), 403
    data = body()
    email = text(data, "email", 120).lower()
    status = data.get("status")
    if status not in ("approved", "rejected", "pending"):
        return jsonify({"error": "Invalid status"}), 400

    result = db.users.update_one({"email": email, "role": "vendor"}, {"$set": {"status": status}})
    if result.matched_count == 0:
        return jsonify({"error": "Vendor not found"}), 404
    # a vendor who is not approved has their products hidden from customers
    db.products.update_many({"vendor_email": email}, {"$set": {"active": status == "approved"}})
    return jsonify({"message": "Vendor " + status})


@app.route("/api/admin/catalog", methods=["POST"])
def admin_add_catalog():
    if not current("admin"):
        return jsonify({"error": "Admins only"}), 403
    data = body()
    name = text(data, "name", 60)
    category = text(data, "category", 30)
    emoji = text(data, "emoji", 8) or "🛍️"
    if not name or category not in CATEGORY_NAMES:
        return jsonify({"error": "Enter an item name and choose a category"}), 400
    if db.catalog.find_one({"name": name}):
        return jsonify({"error": "This item already exists in the catalog"}), 409
    db.catalog.insert_one({"name": name, "category": category, "emoji": emoji})
    return jsonify({"message": "Item added to the catalog"}), 201


@app.route("/api/admin/vendor-verify", methods=["POST"])
def admin_vendor_verify():
    """The admin records that they phoned the shop and checked the details."""
    admin = current("admin")
    if not admin:
        return jsonify({"error": "Admins only"}), 403
    data = body()
    email = text(data, "email", 120).lower()
    verified = data.get("verified")
    if not isinstance(verified, bool):
        return jsonify({"error": "verified must be true or false"}), 400
    result = db.users.update_one(
        {"email": email, "role": "vendor"},
        {"$set": {"phone_verified": verified, "verify_note": text(data, "note", 300),
                  "verified_by": admin["email"], "verified_at": datetime.now(timezone.utc)}})
    if result.matched_count == 0:
        return jsonify({"error": "Vendor not found"}), 404
    return jsonify({"message": "Marked as verified" if verified else "Verification removed"})


@app.route("/api/recommended")
def recommended():
    """Items worth showing first: with photos, offers, popular, near you, and in categories the visitor looked at."""
    query = {"active": ACTIVE, "in_stock": IN_STOCK}
    distances, radius = None, None
    where = location_args()
    if where:
        radius = where[2]
        distances = {s["email"]: km for s, km in nearby_shops(*where)}
        if not distances:
            return jsonify({"items": []})
        query["vendor_email"] = {"$in": list(distances)}
    likes = [c for c in request.args.get("likes", "").split(",") if c in CATEGORY_NAMES][:3]
    try:
        limit = min(max(int(request.args.get("limit", 12)), 1), 24)
    except ValueError:
        limit = 12

    scored = []
    for p in db.products.find(query, {"catalog_id": 0, "active": 0}):
        email = p.pop("vendor_email", None)
        views = int(p.get("views") or 0)
        if distances is not None:
            p["distance_km"] = distances.get(email)
        decorate(p)
        score = 2.0 if p.get("image") else 0.0                       # a real photo
        score += min(p.get("discount", 0), 40) / 10                  # a good offer
        score += min(views, 50) / 10                                 # popular with other visitors
        score += 3.0 if p["category"] in likes else 0.0              # matches what this visitor looked at
        score += 1.0 if p.get("is_new") else 0.0
        if distances is not None and radius:
            score += max(0.0, 2.0 * (1 - p["distance_km"] / radius))  # closer is better
        scored.append((score, p, email))
    scored.sort(key=lambda t: -t[0])

    picked, per_shop = [], {}
    for _score, p, email in scored:
        if per_shop.get(email, 0) >= 2:                              # one shop cannot fill the whole row
            continue
        per_shop[email] = per_shop.get(email, 0) + 1
        picked.append(p)
        if len(picked) >= limit:
            break
    return jsonify({"items": picked})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
