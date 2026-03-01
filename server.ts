import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import * as admin from "firebase-admin";

const upload = multer({ storage: multer.memoryStorage() });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// Initialize Firebase Admin if config is available
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET
    });
  } catch (e) {
    console.error("Firebase Admin initialization failed", e);
  }
}

const db = new Database("routerunner.db");

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    role TEXT CHECK(role IN ('driver', 'customer', 'merchant')),
    full_name TEXT,
    phone TEXT,
    address TEXT,
    banking_details TEXT,
    accepted_tc INTEGER DEFAULT 0,
    vehicle_type TEXT CHECK(vehicle_type IN ('car', 'motorbike', 'bicycle')),
    vehicle_plate TEXT,
    work_lat REAL,
    work_lng REAL,
    home_lat REAL,
    home_lng REAL,
    is_online INTEGER DEFAULT 0,
    wallet_balance REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS merchants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    suburb TEXT,
    lat REAL,
    lng REAL,
    logo_url TEXT,
    is_online INTEGER DEFAULT 1,
    loadshedding_stage INTEGER DEFAULT 0,
    auto_offline_stage INTEGER DEFAULT 4,
    gate_code_required INTEGER DEFAULT 1,
    wallet_balance REAL DEFAULT 0,
    is_verified INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant_id INTEGER,
    name TEXT,
    description TEXT,
    price REAL,
    category TEXT,
    is_out_of_stock INTEGER DEFAULT 0,
    image_url TEXT,
    FOREIGN KEY(merchant_id) REFERENCES merchants(id)
  );

  CREATE TABLE IF NOT EXISTS platform_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    wallet_balance REAL DEFAULT 0
  );
  INSERT OR IGNORE INTO platform_settings (id, wallet_balance) VALUES (1, 0);

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant_id INTEGER,
    customer_id INTEGER,
    driver_id INTEGER,
    status TEXT DEFAULT 'pending',
    total_amount REAL,
    platform_fee REAL,
    driver_fee REAL,
    merchant_amount REAL,
    delivery_lat REAL,
    delivery_lng REAL,
    gate_code TEXT,
    tracking_lat REAL,
    tracking_lng REAL,
    FOREIGN KEY(merchant_id) REFERENCES merchants(id),
    FOREIGN KEY(customer_id) REFERENCES users(id),
    FOREIGN KEY(driver_id) REFERENCES users(id)
  );
`);

// Seed Initial Data
const seed = () => {
  const merchantCount = db.prepare("SELECT COUNT(*) as count FROM merchants").get() as any;
  if (merchantCount.count === 0) {
    // Hatfield
    const hatfieldId = db.prepare("INSERT INTO merchants (name, suburb, lat, lng, is_online, loadshedding_stage) VALUES (?, ?, ?, ?, ?, ?)")
      .run("Gatsby King Hatfield", "Hatfield", -25.7483, 28.2385, 1, 0).lastInsertRowid;
    
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(hatfieldId, "Full House Gatsby", "Steak, egg, cheese, chips, and salad", 120.00, "Gatsbys");
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(hatfieldId, "Masala Chips", "Spicy large portion of chips", 45.00, "Sides");
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(hatfieldId, "Polony Gatsby", "Classic polony and chips gatsby", 65.00, "Gatsbys");

    // Arcadia
    const arcadiaId = db.prepare("INSERT INTO merchants (name, suburb, lat, lng, is_online, loadshedding_stage) VALUES (?, ?, ?, ?, ?, ?)")
      .run("Arcadia Grill & Shisa Nyama", "Arcadia", -25.7461, 28.2014, 1, 0).lastInsertRowid;
    
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(arcadiaId, "Chuck & Pap", "Grilled chuck steak with pap and chakalaka", 85.00, "Grill");
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(arcadiaId, "Wors Roll", "Traditional boerewors on a fresh roll", 40.00, "Quick Bites");
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(arcadiaId, "Beef Stew", "Slow cooked beef with veggies and pap", 95.00, "Main");

    // Sunnyside
    const sunnysideId = db.prepare("INSERT INTO merchants (name, suburb, lat, lng, is_online, loadshedding_stage) VALUES (?, ?, ?, ?, ?, ?)")
      .run("Sunnyside Bunny Chow", "Sunnyside", -25.7533, 28.2185, 1, 0).lastInsertRowid;
    
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(sunnysideId, "Quarter Mutton Bunny", "Spicy mutton curry in a quarter loaf", 75.00, "Bunny Chow");
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(sunnysideId, "Quarter Beans Bunny", "Vegetarian friendly bean curry bunny", 55.00, "Bunny Chow");

    // New Favorites
    const tuksId = db.prepare("INSERT INTO merchants (name, suburb, lat, lng, is_online, loadshedding_stage) VALUES (?, ?, ?, ?, ?, ?)")
      .run("Tuks Student Fuel", "Hatfield", -25.7512, 28.2350, 1, 0).lastInsertRowid;
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(tuksId, "Budget Burger", "Standard beef burger with small chips", 35.00, "Student Deals");
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(tuksId, "Chicken Mayo Toastie", "Classic toasted sandwich", 30.00, "Quick Bites");

    const loftusId = db.prepare("INSERT INTO merchants (name, suburb, lat, lng, is_online, loadshedding_stage) VALUES (?, ?, ?, ?, ?, ?)")
      .run("Loftus Braai Master", "Arcadia", -25.7522, 28.2236, 1, 0).lastInsertRowid;
    db.prepare("INSERT INTO menu_items (merchant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)")
      .run(loftusId, "T-Bone Special", "500g T-Bone with chips and salad", 145.00, "Grill");

    db.prepare("INSERT INTO safety_zones (name, lat, lng, radius, type) VALUES (?, ?, ?, ?, ?)")
      .run("Sunnyside Caution Area", -25.7533, 28.2185, 500, "caution");

    // Seed a customer for orders
    db.prepare("INSERT INTO users (email, role, full_name) VALUES (?, ?, ?)")
      .run("customer@test.com", "customer", "Thandi Zulu");

    // Seed some orders for Merchant View
    db.prepare("INSERT INTO orders (merchant_id, customer_id, status, total_amount) VALUES (?, ?, ?, ?)")
      .run(1, 1, 'pending', 165.00);
    db.prepare("INSERT INTO orders (merchant_id, customer_id, status, total_amount) VALUES (?, ?, ?, ?)")
      .run(1, 1, 'preparing', 210.00);
    db.prepare("INSERT INTO orders (merchant_id, customer_id, status, total_amount) VALUES (?, ?, ?, ?)")
      .run(1, 1, 'collected', 85.00);
    db.prepare("INSERT INTO orders (merchant_id, customer_id, status, total_amount) VALUES (?, ?, ?, ?)")
      .run(1, 1, 'completed', 120.00);
  }
};
seed();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Get all merchants with menus
  app.get("/api/merchants", (req, res) => {
    const merchants = db.prepare("SELECT * FROM merchants").all() as any[];
    const merchantsWithMenus = merchants.map(m => {
      const menu = db.prepare("SELECT * FROM menu_items WHERE merchant_id = ?").all(m.id);
      return { ...m, menu };
    });
    res.json(merchantsWithMenus);
  });
  
  // Eskom-Ready Merchant Logic
  app.get("/api/merchants/:id/status", (req, res) => {
    const merchant = db.prepare("SELECT * FROM merchants WHERE id = ?").get(req.params.id) as any;
    if (!merchant) return res.status(404).json({ error: "Merchant not found" });

    // Logic: If current loadshedding stage >= auto_offline_stage, merchant is forced offline
    const isForcedOffline = merchant.loadshedding_stage >= merchant.auto_offline_stage;
    const effectiveStatus = isForcedOffline ? 0 : merchant.is_online;

    res.json({ 
      ...merchant, 
      effective_status: effectiveStatus,
      is_forced_offline: isForcedOffline 
    });
  });

  app.post("/api/merchants/:id/toggle", (req, res) => {
    const { is_online } = req.body;
    db.prepare("UPDATE merchants SET is_online = ? WHERE id = ?").run(is_online ? 1 : 0, req.params.id);
    res.json({ success: true });
  });

  app.post("/api/merchants/:id/loadshedding", (req, res) => {
    const { stage } = req.body;
    db.prepare("UPDATE merchants SET loadshedding_stage = ? WHERE id = ?").run(stage, req.params.id);
    res.json({ success: true });
  });

  // Safety Zones
  app.get("/api/safety-zones", (req, res) => {
    const zones = db.prepare("SELECT * FROM safety_zones").all();
    res.json(zones);
  });

  app.post("/api/safety-zones", (req, res) => {
    const { name, lat, lng, radius, type, reported_by } = req.body;
    db.prepare("INSERT INTO safety_zones (name, lat, lng, radius, type, reported_by) VALUES (?, ?, ?, ?, ?, ?)")
      .run(name, lat, lng, radius, type, reported_by);
    res.json({ success: true });
  });

  // Driver Commute Logic
  app.post("/api/drivers/:id/commute", (req, res) => {
    const { work_lat, work_lng, home_lat, home_lng } = req.body;
    db.prepare("UPDATE users SET work_lat = ?, work_lng = ?, home_lat = ?, home_lng = ? WHERE id = ?")
      .run(work_lat, work_lng, home_lat, home_lng, req.params.id);
    res.json({ success: true });
  });

  // Merchant Registration
  app.post("/api/merchants/register", upload.single('logo'), async (req: any, res) => {
    const { name, suburb, lat, lng } = req.body;
    let logo_url = null;

    if (req.file && admin.apps.length > 0) {
      try {
        const bucket = admin.storage().bucket();
        const file = bucket.file(`logos/${Date.now()}_${req.file.originalname}`);
        await file.save(req.file.buffer);
        logo_url = `https://storage.googleapis.com/${bucket.name}/${file.name}`;
      } catch (e) {
        console.error("Logo upload failed", e);
      }
    }

    try {
      const result = db.prepare(`
        INSERT INTO merchants (name, suburb, lat, lng, logo_url, is_verified)
        VALUES (?, ?, ?, ?, ?, 0)
      `).run(name, suburb, lat, lng, logo_url);
      res.json({ success: true, id: result.lastInsertRowid });
    } catch (err) {
      res.status(500).json({ error: "Merchant registration failed" });
    }
  });

  // Menu Management
  app.post("/api/merchants/:id/menu", upload.single('image'), async (req: any, res) => {
    const { name, description, price, category } = req.body;
    let image_url = null;

    if (req.file && admin.apps.length > 0) {
      try {
        const bucket = admin.storage().bucket();
        const file = bucket.file(`menu/${Date.now()}_${req.file.originalname}`);
        await file.save(req.file.buffer);
        image_url = `https://storage.googleapis.com/${bucket.name}/${file.name}`;
      } catch (e) {
        console.error("Image upload failed", e);
      }
    }

    db.prepare(`
      INSERT INTO menu_items (merchant_id, name, description, price, category, image_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(req.params.id, name, description, price, category, image_url);
    res.json({ success: true });
  });

  app.post("/api/menu-items/:id/toggle-stock", (req, res) => {
    const { is_out_of_stock } = req.body;
    db.prepare("UPDATE menu_items SET is_out_of_stock = ? WHERE id = ?").run(is_out_of_stock ? 1 : 0, req.params.id);
    res.json({ success: true });
  });

  // Gemini Menu Parsing
  app.post("/api/merchants/:id/menu/parse", upload.single('menu_photo'), async (req: any, res) => {
    if (!req.file) return res.status(400).json({ error: "No photo uploaded" });

    try {
      const model = "gemini-3-flash-preview";
      const prompt = "Extract menu items from this image. For each item, provide: name, description, price (number only), and category. Format as JSON array of objects.";
      
      const result = await ai.models.generateContent({
        model,
        contents: {
          parts: [
            { text: prompt },
            { inlineData: { mimeType: req.file.mimetype, data: req.file.buffer.toString('base64') } }
          ]
        },
        config: { responseMimeType: "application/json" }
      });

      const menuItems = JSON.parse(result.text || "[]");
      
      const insert = db.prepare(`
        INSERT INTO menu_items (merchant_id, name, description, price, category)
        VALUES (?, ?, ?, ?, ?)
      `);

      const transaction = db.transaction((items) => {
        for (const item of items) {
          insert.run(req.params.id, item.name, item.description, item.price, item.category);
        }
      });

      transaction(menuItems);
      res.json({ success: true, itemsAdded: menuItems.length });
    } catch (err) {
      console.error("Gemini parsing failed", err);
      res.status(500).json({ error: "Failed to parse menu" });
    }
  });

  // Payment Processing & Fund Splitting
  app.post("/api/payments/process", (req, res) => {
    const { order_id, amount, merchant_id, driver_id } = req.body;

    // Splits: 80% Merchant, 15% Driver, 5% Platform
    const merchantShare = amount * 0.80;
    const driverShare = amount * 0.15;
    const platformShare = amount * 0.05;

    try {
      const transaction = db.transaction(() => {
        // Update Merchant Wallet
        db.prepare("UPDATE merchants SET wallet_balance = wallet_balance + ? WHERE id = ?").run(merchantShare, merchant_id);
        
        // Update Driver Wallet
        if (driver_id) {
          db.prepare("UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?").run(driverShare, driver_id);
        } else {
          // If no driver assigned yet, platform holds the share temporarily or it's adjusted
          db.prepare("UPDATE platform_settings SET wallet_balance = wallet_balance + ? WHERE id = 1").run(driverShare);
        }

        // Update Platform Wallet
        db.prepare("UPDATE platform_settings SET wallet_balance = wallet_balance + ? WHERE id = 1").run(platformShare);

        // Mark Order as Paid
        db.prepare("UPDATE orders SET status = 'paid' WHERE id = ?").run(order_id);
      });

      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Payment processing failed" });
    }
  });

  // Customer Registration
  app.post("/api/customers/register", (req, res) => {
    const { email, full_name, phone, address } = req.body;
    try {
      const result = db.prepare(`
        INSERT INTO users (email, role, full_name, phone, address)
        VALUES (?, 'customer', ?, ?, ?)
        ON CONFLICT(email) DO UPDATE SET
          full_name = excluded.full_name,
          phone = excluded.phone,
          address = excluded.address
      `).run(email, full_name, phone, address);
      res.json({ success: true, id: result.lastInsertRowid });
    } catch (err) {
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Driver Registration (Updated)
  app.post("/api/drivers/register", (req, res) => {
    const { email, full_name, phone, vehicle_type, vehicle_plate, banking_details, accepted_tc } = req.body;
    try {
      const result = db.prepare(`
        INSERT INTO users (email, role, full_name, phone, vehicle_type, vehicle_plate, banking_details, accepted_tc)
        VALUES (?, 'driver', ?, ?, ?, ?, ?, ?)
        ON CONFLICT(email) DO UPDATE SET
          full_name = excluded.full_name,
          phone = excluded.phone,
          vehicle_type = excluded.vehicle_type,
          vehicle_plate = excluded.vehicle_plate,
          banking_details = excluded.banking_details,
          accepted_tc = excluded.accepted_tc
      `).run(email, full_name, phone, vehicle_type, vehicle_plate, banking_details, accepted_tc ? 1 : 0);
      res.json({ success: true, id: result.lastInsertRowid });
    } catch (err) {
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Merchant Orders
  app.get("/api/merchants/:id/orders", (req, res) => {
    const orders = db.prepare(`
      SELECT o.*, u.full_name as customer_name
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.id
      WHERE o.merchant_id = ?
      ORDER BY o.id DESC
    `).all(req.params.id);
    res.json(orders);
  });

  app.post("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
