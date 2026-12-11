# Local Business Digital Marketplace

A web portal where local vendors register their shop **with a map location**, pick products from a shared catalog,
set their own prices and mark items available or not. Customers see **only the shops and items within 5 km of them**
(distance adjustable), can call a shop or get directions. An admin approves vendors.

**Stack:** HTML/CSS/JavaScript (frontend) · Python Flask (backend API) · MongoDB Atlas (database) · JWT (login tokens)

## Run it (Windows)

```
cd local-marketplace\backend
py -m venv venv                      (first time only)
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `backend\.env` (copy `.env.example`) with your MongoDB Atlas connection string and a secret key:

```
MONGO_URI=mongodb+srv://USER:PASSWORD@YOUR-CLUSTER.mongodb.net/?appName=Cluster0
DB_NAME=marketplace
SECRET_KEY=<run: py -c "import secrets; print(secrets.token_hex(32))">
```

First time only: either run the setup script (asks for an admin email and password, fills the catalog,
adds demo shops)

```
py setup.py
```

or skip it: add `ADMIN_EMAIL`, `ADMIN_PASSWORD` (8+ characters) and `SEED_DEMO=true` to `backend\.env`
and the app does the same by itself on its first start (see `.env.example`).

Start the app, then open http://127.0.0.1:5000

```
py app.py
```

If login or the products fail with a database error: in MongoDB Atlas open **Network Access** and add
your **current IP address** (it changes between home, college and mobile networks).

To put it online for free, follow **DEPLOY.md** (GitHub + Render).

## Pages

| Page | Who | What it does |
|---|---|---|
| `/` | everyone | Promotional home page: hero carousel, categories, offers, new arrivals, shops near you |
| `/products.html` | customers | Browse items within 1 / 2 / 5 / 10 / 25 km or anywhere, with category, price, offers-only and sort filters |
| `/product.html?id=...` | customers | Big photo with the shop's caption, price and offer, Call / WhatsApp / Directions, more from the shop, similar items |
| `/shop.html?name=...` | customers | A shop's page: full address, the exact pin on a map, Call / WhatsApp / Directions, items available now |
| `/register.html` | new vendor | Register a shop with mobile number, **full address** and an **exact map pin** (waits for admin approval) |
| `/login.html` | vendor, admin | Log in; goes to the right dashboard |
| `/add-product.html` | vendor | Pick catalog items, set your own price and old price (offer), add your own photo and caption |
| `/my-listings.html` | vendor | Change price, offer, photo and caption; switch items **Available now** on/off; remove items |
| `/shop-settings.html` | vendor | Update phone, full address and the map pin (older shops are asked to complete the address) |
| `/admin.html` | admin | Approve/reject vendors after checking their full address and how the pin was set (GPS accuracy / placed by hand, with a map link); stats; add catalog items |

## Shop address and exact location

A shop registers with:

* **Full address:** shop / building number, street, landmark (optional), area, city, state (36 states and UTs), 6-digit pincode.
* **Mobile number** (10 digits, shown publicly so customers can call).
* **A map pin** that the vendor places in one of three ways: *Use my current location (GPS)*, *search an area / landmark / pincode*, or *tap the map*. The pin can always be **dragged** onto the shop's entrance.

How accuracy is protected:

* GPS keeps improving for a few seconds and the **best reading** is kept. The accuracy circle and a message ("Accurate GPS location, about ±18 m") are shown. Above about 100 m a warning asks the vendor to move the pin by hand.
* Moving the pin fills the address fields from the map (reverse lookup), but **never overwrites what the vendor typed**; a button replaces it on request.
* The server checks every field, the pincode format, the state, and that the pin is **inside India**. Swapped latitude/longitude and pins in other countries are refused.
* The server stores how the pin was set (`loc_source`: gps / search / pin) and the GPS accuracy (`accuracy_m`), so the **admin can judge the location before approving** and open it on a map.

Honest notes: a phone outdoors is usually accurate to 5 to 20 m, but a laptop has no GPS and can be off by hundreds of metres or more. Vendors should register from their phone at the shop, or drag the pin to the exact spot. Map tiles and place search come from OpenStreetMap (internet needed; the map library Leaflet is bundled in `frontend/vendor/leaflet`).

## Admin verification and recommendations

* The admin panel shows each shop's **phone number** (with Call and WhatsApp links), full address and map pin, and a tick box **"I called and confirmed"** with a note. Approving a shop that has not been confirmed asks for a second confirmation.
* The home page is short: hero, categories, **Recommended for you**, Offers / New arrivals tabs, shops near you.
* Recommendations rank items by: a real photo, a good offer, how many visitors opened it, how close the shop is, and the categories this visitor looked at (kept in the browser, not on the server).

## Photos and captions

* A vendor adds **their own photo and caption for each product** (so two shops selling the same item show different photos).
* The browser shrinks the photo to about 1000 px (usually 20 to 100 KB), then uploads it; the server accepts only real JPG, PNG or WebP files.
* Photos are stored **in MongoDB** (collection `photos`), so they survive restarts and redeploys on hosting with temporary disks.
* Until a shop uploads a photo, a hand-drawn illustration of the product is shown (see `frontend/art.js`).

## Design

* One design system in `frontend/style.css` (navy and orange on warm sand). Change the colours in `:root`.
* Fonts are bundled in `frontend/fonts/` (Inter and Plus Jakarta Sans, open licence), so every computer shows the same type.
* Icons are inline SVG line icons (`ICONS` in `frontend/common.js`); there are no emoji in the interface.
* Product illustrations and the shop-front artwork are in `frontend/art.js`.

## Near-me search (5 km)

1. The customer picks a place: **Use my current location** (browser GPS) or **search an area / pincode**.
2. The browser sends `lat`, `lng` and `radius` to `/api/products` and `/api/nearby-shops`.
3. The server finds approved shops in a small box around the customer, measures the exact distance
   (haversine formula) and keeps the shops within the radius.
4. Only products that are **available** (`in_stock`) from those shops are returned, with `distance_km`.
5. A vendor who is rejected, has no location, or has nothing available is never shown.

Notes: the browser only allows GPS on `http://127.0.0.1` / `localhost` or on an `https://` site.
Place search uses the free OpenStreetMap Nominatim service through the server (one request per second, cached).
The demo shops are placed around `DEMO_LAT` / `DEMO_LNG` in `.env` (default: Hyderabad). Set your own city there.

## How a request flows (for the viva)

```
Browser page --fetch("/api/...")--> Flask route --> MongoDB --> JSON --> Browser draws the page
```

1. **Register**: password is hashed (never stored as text). Status starts as `pending`.
2. **Admin approves**: status becomes `approved`; only then can the vendor log in.
3. **Login**: server checks the hash and returns a **JWT token** (valid 8 hours).
4. **Protected routes**: the browser sends the token in the `Authorization` header; Flask checks the
   signature and the role (`vendor` / `admin`) before doing anything.
5. **Selling**: the vendor chooses a catalog item and a price. Name, category and shop name come from the
   server (catalog + token), so vendors cannot fake another shop.

## Database collections

| Collection | Fields |
|---|---|
| `users` | name, email, password_hash, shop_name, phone, building, street, landmark, area, city, state, pincode, lat, lng, accuracy_m, loc_source, role (vendor/admin), status (pending/approved/rejected), created |
| `catalog` | name, category, emoji  (the master list of sellable items) |
| `products` | name, category, emoji, caption, photo_id, price, mrp (old price), in_stock, vendor, vendor_email, catalog_id, active, created |
| `photos` | data (the image bytes), type, vendor_email, created |

## API

| Method + path | Access | Purpose |
|---|---|---|
| GET `/api/products?lat=&lng=&radius=&category=&search=&min_price=&max_price=&sort=&offset=&limit=` | public | Products (with `lat`/`lng`: only shops within `radius` km, with `distance_km`). `sort`: nearest, new, price_asc, price_desc |
| GET `/api/product/<id>?lat=&lng=` | public | One product with shop, distance, more from the shop and similar items |
| GET `/api/photos/<id>` | public | A product photo |
| GET `/api/stats` | public | Real numbers for the home page |
| GET `/api/nearby-shops?lat=&lng=&radius=` | public | Shops within the radius, nearest first, with item counts |
| GET `/api/shop?name=&lat=&lng=` | public | One shop: contact, location, distance, available items |
| GET `/api/geocode?q=` | public | Area / landmark / pincode to coordinates (OpenStreetMap) |
| GET `/api/reverse-geocode?lat=&lng=` | public | The address at a map pin (used to pre-fill the form) |
| GET `/api/categories`, `/api/config` | public | Categories; demo area and default radius |
| POST `/api/register` | public | Create a vendor (pending) with phone, full address and map pin |
| POST `/api/login` | public | Returns a token |
| GET/PUT `/api/vendor/profile` | vendor | Read / update phone, full address and the map pin |
| GET `/api/catalog` | vendor | Items available to sell |
| GET/POST `/api/vendor/listings` | vendor | My items / add an item with my price |
| PUT/DELETE `/api/vendor/listings/<catalog_id>` | vendor | Change price, old price, caption, availability / remove |
| POST/DELETE `/api/vendor/listings/<catalog_id>/photo` | vendor | Upload (image bytes) or remove the product photo |
| GET `/api/admin/stats`, `/api/admin/vendors` | admin | Dashboard data |
| POST `/api/admin/vendor-status` | admin | Approve / reject a vendor |
| POST `/api/admin/catalog` | admin | Add a catalog item |

## Security built in

Hashed passwords · JWT with expiry · role checks on every protected route · vendors can only change their own
listings · search text is regex-escaped · all text is shown with `textContent` (no script injection) ·
request fields are type-checked (NoSQL injection) · secrets live in `.env`, which is git-ignored.

## Known limits (be honest in the viva)

* No shopping cart, payments or orders: customers find a nearby shop, then call it, message it or walk in to buy.
* The pin is only as good as the device's GPS and the vendor's care; the admin should check the address and open the map link before approving.
* Distance is a straight line ("as the crow flies"), not road distance.
* Demo products show illustrations, not photographs. Real product photos (taken by you or the shops) make the biggest difference to how professional the site looks.
* Captions are written by the vendor. Writing them automatically from the photo would need an AI image service with an API key and cost.
* Photos live in the database; Atlas's free plan has 512 MB, which holds thousands of shrunk photos.
* Place search depends on the free OpenStreetMap service; "Use my current location" works without it.
* Phone numbers are shown publicly on shop pages (so customers can call); vendors are told this when registering.
* Runs on Flask's development server; a live deployment would use a production server (gunicorn) and HTTPS.
* Login attempts are not rate-limited yet.
