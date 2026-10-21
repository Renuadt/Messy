/**
 * AURA MESS // SRM OCTOBER 2026 CHRONO-CULINARY OS
 * Zero-Build Vanilla ES6+ SPA with IndexedDB, Cron Time Engine, GSAP 3D & Web Notification API
 */

// 1. OFFICIAL SRM OCTOBER 2026 MESS SCHEDULE (Extracted from SRM MENU for oct 26.xlsx)
// Includes all 34 Yellow-Highlighted Student Feedback Special Dishes (`highlighted: true`)
const DEFAULT_SRM_MENU = {
  Monday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Pongal", highlighted: false },
      { category: "Hot Breakfast -2", dish: "Medu Wada", highlighted: false },
      { category: "Accompaniment", dish: "Coconut Chutney(SI) , Sambar", highlighted: false },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Cut Watermelon", highlighted: false },
      { category: "Egg Preparation", dish: "Masala Omlette", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Garden Green Salad", highlighted: false },
      { category: "Dry - veg", dish: "Dondakaya peanut Fry", highlighted: false },
      { category: "Main", dish: "Lauki chanadal ki Subzi", highlighted: false },
      { category: "Dal", dish: "Dal Tadka", highlighted: false },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Rosted jeera Chapathi, Chapati", highlighted: false },
      { category: "Curd", dish: "Curd", highlighted: false },
      { category: "Rasam / Samabr", dish: "Palak kura Pappu", highlighted: true },
      { category: "Pickle", dish: "Fresh Chutney", highlighted: false },
      { category: "Dessert", dish: "Fryums", highlighted: false }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Cooffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Bhel Puri", highlighted: false }
    ],
    dinner: [
      { category: "Main 1", dish: "Kadhai Paneer (for Veg)", highlighted: false },
      { category: "Sambhar", dish: "Ginger Rasam", highlighted: true },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Mint Pulao (NI)", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Pickle", dish: "Mix veg pickle", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Ice Cream", highlighted: false },
      { category: "(Non veg) North", dish: "Murgh Rogonjosh", highlighted: true },
      { category: "(Non veg) south", dish: "Rayalseema Kodi Curry", highlighted: true }
    ]
  },
  Tuesday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Malabari paratha", highlighted: true },
      { category: "Hot Breakfast -2", dish: "Carrot Idli / Idli", highlighted: true },
      { category: "Accompaniment", dish: "Potato green peas korma, Sambar, Peanut Chutney", highlighted: true },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Cut Pappya", highlighted: true },
      { category: "Egg Preparation", dish: "Egg Bhurji (NI)", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Tossed Salad (NI)", highlighted: false },
      { category: "Dry - veg", dish: "Chikkudukaya Vepudu (Beans Fry)", highlighted: true },
      { category: "Main", dish: "Mix veg curry", highlighted: false },
      { category: "Dal", dish: "Toor Dal Fry", highlighted: false },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Curd", dish: "Curd", highlighted: false },
      { category: "Rasam / Samabr", dish: "Mint Rasam", highlighted: false },
      { category: "Pickle", dish: "Fresh Chutney", highlighted: false },
      { category: "Dessert", dish: "Gulab Jamun", highlighted: true }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Coffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Punugulu & Chutney", highlighted: true }
    ],
    dinner: [
      { category: "Main 1", dish: "Aloo Gobi Matar", highlighted: false },
      { category: "Main 2", dish: "Tomato Drumstick", highlighted: true },
      { category: "Sambhar", dish: "Vegetable Sambhar", highlighted: false },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Tamarind Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Accompaniment / Crisp", dish: "Fryums", highlighted: false },
      { category: "Pickle", dish: "Pickle", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Sweetlime", highlighted: true }
    ]
  },
  Wednesday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Semiyan Upma", highlighted: false },
      { category: "Hot Breakfast -2", dish: "Chole, bhature/ Puri", highlighted: true },
      { category: "Accompaniment", dish: "Tomato Chutney", highlighted: false },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Water Melon Juice", highlighted: false },
      { category: "Egg Preparation", dish: "Boiled Egg", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Green Salad with beetroot (NI)", highlighted: false },
      { category: "Dry - veg", dish: "Mixed Veg Poriyal", highlighted: false },
      { category: "Main", dish: "Soya chunk Masala", highlighted: false },
      { category: "Dal", dish: "Whole Musoor dal Fry", highlighted: true },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Kasoori Methi Chapathi, Chapati", highlighted: false },
      { category: "Curd", dish: "Curd rice", highlighted: false },
      { category: "Rasam / Samabr", dish: "Pumpkin Sambar (SI)", highlighted: true },
      { category: "Pickle", dish: "Fresh chutney", highlighted: false },
      { category: "Dessert", dish: "Fryums", highlighted: false }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Coffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Herb Toseed Steamed Corn", highlighted: false }
    ],
    dinner: [
      { category: "Main 1", dish: "Paneer Afgani (for Veg)", highlighted: true },
      { category: "Sambhar", dish: "Tomato Rasam", highlighted: false },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Coriander Pulao", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Pickle", dish: "Mango pickel", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Ice Cream", highlighted: false },
      { category: "(Non veg) North", dish: "Chicken Korma", highlighted: true },
      { category: "(Non veg) south", dish: "Guntur Chicken Curry", highlighted: false }
    ]
  },
  Thursday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Pesarattu", highlighted: true },
      { category: "Hot Breakfast -2", dish: "Rawa Veg Upma", highlighted: false },
      { category: "Accompaniment", dish: "Sambhar, Ginger Chutney", highlighted: false },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Cut Papaya", highlighted: false },
      { category: "Egg Preparation", dish: "Egg Bhurji (NI)", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Kachumber Salad (NI)", highlighted: false },
      { category: "Dry - veg", dish: "Dumpa Vepudu", highlighted: false },
      { category: "Main", dish: "Sprouts Masala", highlighted: false },
      { category: "Dal", dish: "Dal Makhni", highlighted: false },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Curd", dish: "Curd", highlighted: false },
      { category: "Rasam / Samabr", dish: "Thotakura Pappu", highlighted: true },
      { category: "Pickle", dish: "Fresh chutney", highlighted: false },
      { category: "Dessert", dish: "Yellow Mysore pak", highlighted: true }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Coffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Aloo Bonda", highlighted: false }
    ],
    dinner: [
      { category: "Main 1", dish: "Yam Vepudu", highlighted: true },
      { category: "Main 2", dish: "Bhindi Masala", highlighted: true },
      { category: "Sambhar", dish: "Sambar", highlighted: false },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Mix Veg Pulao", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Accompaniment / Crisp", dish: "Papad", highlighted: false },
      { category: "Pickle", dish: "Fresh chutney", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Guava", highlighted: false }
    ]
  },
  Friday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Veg Burger", highlighted: true },
      { category: "Hot Breakfast -2", dish: "Plain idli", highlighted: false },
      { category: "Accompaniment", dish: "Coconut Chutney,Tiffin Sambar , Tomato Ketchup", highlighted: true },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Banana", highlighted: false },
      { category: "Egg Preparation", dish: "Boiled Egg", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Green Salad (NI)", highlighted: false },
      { category: "Dry - veg", dish: "White Pumpkin Perugu", highlighted: true },
      { category: "Main", dish: "Nabaratana Korma", highlighted: true },
      { category: "Dal", dish: "Dhaba Dal tadka", highlighted: true },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Masala Chapati, Chapati", highlighted: false },
      { category: "Curd", dish: "Curd", highlighted: false },
      { category: "Rasam / Samabr", dish: "Drumstick Sambar", highlighted: false },
      { category: "Pickle", dish: "Fresh chutney", highlighted: false },
      { category: "Dessert", dish: "Fryums", highlighted: false }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Coffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Samosa/Chocolate Swiss roll", highlighted: true }
    ],
    dinner: [
      { category: "Main 1", dish: "Amritsari Paneer (for Veg)", highlighted: true },
      { category: "Sambhar", dish: "Pepper Rasam", highlighted: false },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Jeera Pulao (NI)", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Pickle", dish: "Mango /Gongura pickle", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Ice Cream", highlighted: false },
      { category: "(Non veg) North", dish: "Dhania Murgh", highlighted: true },
      { category: "(Non veg) south", dish: "Gongura kodi curry/ Andhra Chicken curry (SI)", highlighted: false }
    ]
  },
  Saturday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Aloo Paratha (NI)", highlighted: false },
      { category: "Hot Breakfast -2", dish: "Semiyan Kichadi", highlighted: false },
      { category: "Accompaniment", dish: "Curd, Peanut Chutney", highlighted: true },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Cut Watermelon", highlighted: false },
      { category: "Egg Preparation", dish: "Boiled Egg", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Green Salad (NI)", highlighted: false },
      { category: "Dry - veg", dish: "Rajma masala", highlighted: false },
      { category: "Main", dish: "Bendakayee Vepudu", highlighted: false },
      { category: "Dal", dish: "Mudda Pappu, Ghee", highlighted: false },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Curd", dish: "Curd", highlighted: false },
      { category: "Rasam / Samabr", dish: "Pachi Pulusu", highlighted: false },
      { category: "Pickle", dish: "Mango Pikcle", highlighted: false },
      { category: "Dessert", dish: "Rawa Pineapple Kesari with dryfruits &nuts", highlighted: true }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Coffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Paani Puri", highlighted: false }
    ],
    dinner: [
      { category: "Main 1", dish: "Methi Chaman (for Veg)", highlighted: false },
      { category: "Main 2", dish: "Egg Curry (SI)", highlighted: false },
      { category: "Sambhar", dish: "Veg Sambhar", highlighted: false },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Curry Leaf Rice (SI)", highlighted: true },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Accompaniment / Crisp", dish: "Rice papad", highlighted: false },
      { category: "Pickle", dish: "Fresh chutney", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Banana", highlighted: false }
    ]
  },
  Sunday: {
    breakfast: [
      { category: "Hot Breakfast -1", dish: "Onion Utthapam", highlighted: false },
      { category: "Hot Breakfast -2", dish: "Mysore Bonda", highlighted: false },
      { category: "Accompaniment", dish: "Sambar, Ground nut chutney", highlighted: false },
      { category: "Breads", dish: "Whole wheat bread", highlighted: false },
      { category: "Accompaniment", dish: "Butter/ Jam", highlighted: false },
      { category: "Fruits/Juice", dish: "Banana", highlighted: false },
      { category: "Egg Preparation", dish: "Boiled Egg", highlighted: false },
      { category: "Beverage", dish: "Tea/Coffee/Milk", highlighted: false }
    ],
    lunch: [
      { category: "Salad", dish: "Onion &Lemon Salad", highlighted: false },
      { category: "Dry - veg", dish: "Lemonade", highlighted: false },
      { category: "Main", dish: "Beetroot Poriyal", highlighted: false },
      { category: "Dal", dish: "Mix Dal Fry (SI)", highlighted: false },
      { category: "Steam Rice", dish: "Steam Rice", highlighted: false },
      { category: "Chapati Preparation", dish: "Veg. Paneer Biryani", highlighted: false },
      { category: "Curd", dish: "Hyderabadi Murgh dum Biryani", highlighted: false },
      { category: "Rasam / Samabr", dish: "Mirchi Ka Salan", highlighted: false },
      { category: "Pickle", dish: "Veg Raitha + Pickle", highlighted: false },
      { category: "Dessert", dish: "Ice Cream", highlighted: false }
    ],
    snack: [
      { category: "Beverage", dish: "Tea/Coffee/ Milk", highlighted: false },
      { category: "Snack", dish: "Muffin(Eggless)", highlighted: false }
    ],
    dinner: [
      { category: "Main 1", dish: "Gobi Matar", highlighted: false },
      { category: "Main 2", dish: "Potato 65", highlighted: false },
      { category: "Sambhar", dish: "Yellow dal", highlighted: false },
      { category: "Rice", dish: "Steam Rice", highlighted: false },
      { category: "Flavoured rice", dish: "Bisibelabath (SI)", highlighted: false },
      { category: "Chapati Preparation", dish: "Phulka", highlighted: false },
      { category: "Accompanities", dish: "Curd", highlighted: false },
      { category: "Accompaniment / Crisp", dish: "Appalam", highlighted: false },
      { category: "Pickle", dish: "Mix veg pickle", highlighted: false },
      { category: "Buttermilk", dish: "Buttermilk", highlighted: false },
      { category: "Desert/ Fruit", dish: "Sweetlime", highlighted: false }
    ]
  }
};

// 2. MEAL WINDOWS & 15-MINUTE NOTIFICATION TARGETS (Down to the second)
const MEAL_BLOCKS = [
  {
    key: "breakfast",
    title: "Breakfast",
    icon: "🌅",
    timeLabel: "07:00 AM – 09:00 AM",
    startSec: 7 * 3600,           // 07:00:00 (25,200s)
    endSec: 9 * 3600,             // 09:00:00 (32,400s)
    alarmSec: (6 * 60 + 45) * 60, // 06:45:00 (24,300s)
    accent: "from-amber-400 to-rose-500"
  },
  {
    key: "lunch",
    title: "Lunch",
    icon: "☀️",
    timeLabel: "12:00 PM – 02:00 PM",
    startSec: 12 * 3600,           // 12:00:00 (43,200s)
    endSec: 14 * 3600,             // 14:00:00 (50,400s)
    alarmSec: (11 * 60 + 45) * 60, // 11:45:00 (42,300s)
    accent: "from-cyan-400 to-emerald-400"
  },
  {
    key: "snack",
    title: "Evening Snack",
    icon: "⚡",
    timeLabel: "04:30 PM – 05:30 PM",
    startSec: (16 * 60 + 30) * 60, // 16:30:00 (59,400s)
    endSec: (17 * 60 + 30) * 60,   // 17:30:00 (63,000s)
    alarmSec: (16 * 60 + 15) * 60, // 16:15:00 (58,500s)
    accent: "from-orange-400 to-pink-500"
  },
  {
    key: "dinner",
    title: "Dinner",
    icon: "🌙",
    timeLabel: "07:15 PM – 09:15 PM",
    startSec: (19 * 60 + 15) * 60, // 19:15:00 (69,300s)
    endSec: (21 * 60 + 15) * 60,   // 21:15:00 (76,500s)
    alarmSec: 19 * 3600,           // 19:00:00 (68,400s)
    accent: "from-fuchsia-500 to-indigo-500"
  }
];

const DAYS_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// 3. ROBUST OFFLINE-FIRST INDEXEDDB ENGINE (With localStorage Fallback)
class MessDatabase {
  constructor() {
    this.dbName = "AuraMessSRM_DB";
    this.dbVersion = 1;
    this.db = null;
  }

  async init() {
    return new Promise((resolve) => {
      if (!("indexedDB" in window)) {
        resolve(false);
        return;
      }
      const req = indexedDB.open(this.dbName, this.dbVersion);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("state")) {
          db.createObjectStore("state", { keyPath: "id" });
        }
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(true);
      };
      req.onerror = () => resolve(false);
    });
  }

  async get(key, fallbackVal) {
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db.transaction("state", "readonly");
        const store = tx.objectStore("state");
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result ? req.result.value : fallbackVal);
        req.onerror = () => resolve(fallbackVal);
      });
    }
    const raw = localStorage.getItem(`auramess_${key}`);
    return raw ? JSON.parse(raw) : fallbackVal;
  }

  async set(key, value) {
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db.transaction("state", "readwrite");
        const store = tx.objectStore("state");
        store.put({ id: key, value });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    }
    localStorage.setItem(`auramess_${key}`, JSON.stringify(value));
    return true;
  }
}

// 4. APPLICATION STATE
const State = {
  db: new MessDatabase(),
  menu: structuredClone(DEFAULT_SRM_MENU),
  favorites: {},
  selectedDayIndex: 0,
  todayIndex: 0,
  activeFilter: "all",
  searchQuery: "",
  simActive: false,
  simSecondsOfDay: 13 * 3600, // 1:00 PM default when simulator is toggled
  lastLiveMealKey: null,
  firedAlarms: {},
  notificationsEnabled: false
};

// Helper: Determine dietary type of a dish
function classifyDishDiet(category, dishName) {
  const text = `${category} ${dishName}`.toLowerCase();
  if (text.includes("eggless")) return "veg";
  if (
    text.includes("non veg") ||
    text.includes("murgh") ||
    text.includes("chicken") ||
    text.includes("kodi")
  ) {
    return "nonveg";
  }
  if (text.includes("egg") || text.includes("omlette") || text.includes("bhurji")) {
    return "egg";
  }
  return "veg";
}

// 5. WEB AUDIO SYNTHESIZER & NOTIFICATION ENGINE
class NotificationEngine {
  static playCrystalChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notes = [587.33, 880, 1174.66, 1760]; // D5, A5, D6, A6 chord
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.08 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.08 + 0.75);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.08);
        osc.stop(ctx.currentTime + i * 0.08 + 0.8);
      });
    } catch (_) {}
  }

  static async requestPermission(userInitiated = false) {
    if (!("Notification" in window)) {
      if (userInitiated) {
        NotificationEngine.showToast("iOS Safari Note", "Add AuraMess to Home Screen first to unlock native iOS Web Push notifications.", "amber");
      }
      return false;
    }
    if (Notification.permission === "granted") {
      State.notificationsEnabled = true;
      NotificationEngine.updateBellUI();
      if (userInitiated) {
        NotificationEngine.showToast("Alerts Armed ⚡", "15-minute pre-meal drop alarms are active.", "emerald");
      }
      return true;
    }
    const perm = await Notification.requestPermission();
    State.notificationsEnabled = perm === "granted";
    NotificationEngine.updateBellUI();
    if (State.notificationsEnabled) {
      NotificationEngine.playCrystalChime();
      NotificationEngine.showToast("Notifications Enabled 🔔", "You'll get notified 15 mins before every meal block!", "emerald");
    }
    return State.notificationsEnabled;
  }

  static updateBellUI() {
    const badge = document.getElementById("notify-badge");
    if (!badge) return;
    if (State.notificationsEnabled || (window.Notification && Notification.permission === "granted")) {
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  static async triggerMealAlert(title, body) {
    NotificationEngine.playCrystalChime();
    NotificationEngine.showToast(title, body, "pink");

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && reg.showNotification) {
            await reg.showNotification(title, {
              body,
              tag: `auramess-${Date.now()}`,
              vibrate: [150, 70, 150]
            });
            return;
          }
        }
        new Notification(title, { body });
      } catch (_) {}
    }
  }

  static showToast(title, message, color = "pink") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    const borderColors = {
      pink: "border-pink-500/50",
      emerald: "border-emerald-500/50",
      amber: "border-amber-400/50"
    };
    el.className = `pointer-events-auto glass-island rounded-2xl p-3.5 border ${borderColors[color] || borderColors.pink} shadow-2xl transform transition-all duration-300 translate-y-2 opacity-0`;
    el.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-xs font-bold uppercase tracking-wider text-white">${title}</div>
          <div class="text-xs text-slate-300 mt-0.5">${message}</div>
        </div>
        <button class="text-slate-400 hover:text-white text-xs">✕</button>
      </div>
    `;
    el.querySelector("button").onclick = () => el.remove();
    container.appendChild(el);
    requestAnimationFrame(() => {
      el.classList.remove("translate-y-2", "opacity-0");
    });
    setTimeout(() => {
      el.classList.add("opacity-0", "translate-x-4");
      setTimeout(() => el.remove(), 300);
    }, 5200);
  }
}

// 6. CANVAS PARTICLE & CONFETTI BURST ENGINE
class ParticleEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.particles = [];
    this.confetti = [];
    this.palette = ["#38bdf8", "#ec4899", "#f59e0b", "#a855f7"];
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.initAmbientParticles();
    this.animate();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  initAmbientParticles() {
    const count = Math.min(48, Math.floor(window.innerWidth / 28));
    this.particles = Array.from({ length: count }, () => ({
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -Math.random() * 0.45 - 0.1,
      alpha: Math.random() * 0.55 + 0.15,
      color: this.palette[Math.floor(Math.random() * this.palette.length)]
    }));
  }

  burstConfetti(originX = window.innerWidth / 2, originY = window.innerHeight / 3) {
    for (let i = 0; i < 85; i++) {
      const angle = (Math.PI * 2 * i) / 85 + (Math.random() - 0.5) * 0.3;
      const speed = Math.random() * 9 + 3;
      this.confetti.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: Math.random() * 7 + 4,
        color: this.palette[i % this.palette.length],
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.25,
        alpha: 1
      });
    }
  }

  animate() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ambient floating orbs
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) p.y = canvas.height + 10;
      if (p.x < -10) p.x = canvas.width + 10;
      if (p.x > canvas.width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.fill();
    }

    // Confetti physics
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.22; // gravity
      c.vx *= 0.985;
      c.rot += c.vRot;
      c.alpha -= 0.013;

      if (c.alpha <= 0) {
        this.confetti.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, c.alpha);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(() => this.animate());
  }
}

let fxEngine = null;

// 7. TIME-AWARE CRON LOGIC & DYNAMIC SKY GRADIENT ENGINE
function getNowSecondsOfDay() {
  if (State.simActive) {
    return State.simSecondsOfDay;
  }
  const now = new Date();
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
}

function formatDurationHMS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatClock12Hr(secondsOfDay) {
  const hrs24 = Math.floor(secondsOfDay / 3600) % 24;
  const mins = Math.floor((secondsOfDay % 3600) / 60);
  const secs = Math.floor(secondsOfDay % 60);
  const period = hrs24 >= 12 ? "PM" : "AM";
  const hrs12 = hrs24 % 12 || 12;
  return `${String(hrs12).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")} ${period}`;
}

function evaluateMealCronState(secondsOfDay) {
  let liveMeal = null;
  let nextMeal = null;
  let secondsUntilNext = 0;

  for (const block of MEAL_BLOCKS) {
    if (secondsOfDay >= block.startSec && secondsOfDay < block.endSec) {
      liveMeal = block;
      break;
    }
    if (!nextMeal && secondsOfDay < block.startSec) {
      nextMeal = block;
      secondsUntilNext = block.startSec - secondsOfDay;
    }
  }

  // If past Dinner (21:15), next meal is Tomorrow's Breakfast (07:00)
  if (!liveMeal && !nextMeal) {
    nextMeal = MEAL_BLOCKS[0];
    secondsUntilNext = 24 * 3600 - secondsOfDay + MEAL_BLOCKS[0].startSec;
  }

  return { liveMeal, nextMeal, secondsUntilNext };
}

function updateAtmosphericPalette(secondsOfDay) {
  const root = document.documentElement;
  const phaseLabel = document.getElementById("theme-phase-label");
  const hrs = secondsOfDay / 3600;

  if (hrs >= 5.5 && hrs < 10.5) {
    // Sunrise Gold / Coral for Breakfast
    root.style.setProperty("--orb-1", "#fb7185");
    root.style.setProperty("--orb-2", "#f59e0b");
    root.style.setProperty("--orb-3", "#ec4899");
    root.style.setProperty("--glow-primary", "rgba(251, 146, 60, 0.6)");
    root.style.setProperty("--glow-secondary", "rgba(244, 63, 94, 0.45)");
    root.style.setProperty("--card-border-active", "rgba(251, 191, 36, 0.85)");
    if (phaseLabel) phaseLabel.textContent = "SUNRISE DAWN PHASE";
  } else if (hrs >= 10.5 && hrs < 15.5) {
    // Solar Cyan / Emerald for Lunch
    root.style.setProperty("--orb-1", "#06b6d4");
    root.style.setProperty("--orb-2", "#10b981");
    root.style.setProperty("--orb-3", "#3b82f6");
    root.style.setProperty("--glow-primary", "rgba(6, 182, 212, 0.62)");
    root.style.setProperty("--glow-secondary", "rgba(16, 185, 129, 0.48)");
    root.style.setProperty("--card-border-active", "rgba(56, 189, 248, 0.88)");
    if (phaseLabel) phaseLabel.textContent = "SOLAR ZENITH PHASE";
  } else if (hrs >= 15.5 && hrs < 18.5) {
    // Sunset Amber / Magenta for Snack
    root.style.setProperty("--orb-1", "#f97316");
    root.style.setProperty("--orb-2", "#ec4899");
    root.style.setProperty("--orb-3", "#8b5cf6");
    root.style.setProperty("--glow-primary", "rgba(249, 115, 22, 0.58)");
    root.style.setProperty("--glow-secondary", "rgba(236, 72, 153, 0.5)");
    root.style.setProperty("--card-border-active", "rgba(249, 115, 22, 0.85)");
    if (phaseLabel) phaseLabel.textContent = "GOLDEN DUSK PHASE";
  } else {
    // Deep Neon Synthwave for Dinner & Night
    root.style.setProperty("--orb-1", "#ec4899");
    root.style.setProperty("--orb-2", "#6366f1");
    root.style.setProperty("--orb-3", "#a855f7");
    root.style.setProperty("--glow-primary", "rgba(236, 72, 153, 0.65)");
    root.style.setProperty("--glow-secondary", "rgba(139, 92, 246, 0.55)");
    root.style.setProperty("--card-border-active", "rgba(236, 72, 153, 0.9)");
    if (phaseLabel) phaseLabel.textContent = "NEON SYNTHWAVE PHASE";
  }
}

// 8. RENDERING ENGINE & GSAP 3D FLIP / LIQUID TRANSITIONS
function renderDayDock() {
  const dock = document.getElementById("day-dock");
  if (!dock) return;

  dock.innerHTML = DAYS_ORDER.map((day, idx) => {
    const isSelected = idx === State.selectedDayIndex;
    const isToday = idx === State.todayIndex;
    return `
      <button
        data-day-idx="${idx}"
        class="day-btn relative py-2.5 px-1 rounded-xl text-center transition-all duration-300 ${
          isSelected
            ? "bg-gradient-to-br from-pink-500 via-purple-500 to-cyan-500 text-white shadow-lg scale-[1.03] font-bold"
            : "hover:bg-white/10 text-slate-300"
        }"
      >
        <div class="text-[10px] font-mono uppercase opacity-75">${day.slice(0, 3)}</div>
        <div class="text-xs sm:text-sm font-display mt-0.5">${day.slice(0, 1)}</div>
        ${
          isToday
            ? `<span class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                isSelected ? "bg-white" : "bg-emerald-400"
              }"></span>`
            : ""
        }
      </button>
    `;
  }).join("");

  dock.querySelectorAll(".day-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetIdx = Number(btn.dataset.dayIdx);
      if (targetIdx !== State.selectedDayIndex) {
        const direction = targetIdx > State.selectedDayIndex ? 1 : -1;
        transitionToDay(targetIdx, direction);
      }
    });
  });
}

function transitionToDay(newDayIdx, direction = 1) {
  const grid = document.getElementById("meal-grid");
  State.selectedDayIndex = (newDayIdx + 7) % 7;
  renderDayDock();

  if (window.gsap && grid) {
    gsap.to(grid, {
      duration: 0.24,
      rotationY: direction * 22,
      rotationX: 4,
      scale: 0.94,
      opacity: 0,
      ease: "power2.in",
      onComplete: () => {
        renderMealCards();
        gsap.fromTo(
          grid,
          { rotationY: -direction * 22, rotationX: -4, scale: 0.94, opacity: 0 },
          {
            duration: 0.48,
            rotationY: 0,
            rotationX: 0,
            scale: 1,
            opacity: 1,
            ease: "back.out(1.4)"
          }
        );
        gsap.fromTo(
          ".meal-card",
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.4, stagger: 0.06, ease: "power3.out" }
        );
      }
    });
  } else {
    renderMealCards();
  }
}

function renderMealCards() {
  const dayName = DAYS_ORDER[State.selectedDayIndex];
  const dayData = State.menu[dayName] || {};
  const isViewingToday = State.selectedDayIndex === State.todayIndex;

  document.getElementById("active-day-title").textContent = dayName;
  const badge = document.getElementById("active-day-badge");
  if (isViewingToday) {
    badge.textContent = "TODAY • LIVE SCHEDULE";
    badge.className = "px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
  } else {
    badge.textContent = "PREVIEW MODE";
    badge.className = "px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase font-semibold bg-white/10 text-slate-300 border border-white/15";
  }

  const secondsOfDay = getNowSecondsOfDay();
  const { liveMeal, nextMeal } = evaluateMealCronState(secondsOfDay);

  const grid = document.getElementById("meal-grid");
  grid.innerHTML = MEAL_BLOCKS.map((block) => {
    const items = dayData[block.key] || [];
    const isLive = isViewingToday && liveMeal && liveMeal.key === block.key;
    const isNext = isViewingToday && !liveMeal && nextMeal && nextMeal.key === block.key;
    const isPast = isViewingToday && secondsOfDay >= block.endSec;

    // Apply dietary filter and search query
    const filteredItems = items.filter((item) => {
      const diet = classifyDishDiet(item.category, item.dish);
      if (State.activeFilter === "veg" && diet !== "veg") return false;
      if (State.activeFilter === "nonveg" && diet === "veg") return false;
      if (State.activeFilter === "highlighted" && !item.highlighted) return false;
      if (State.searchQuery) {
        const q = State.searchQuery.toLowerCase();
        return (
          item.dish.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });

    let statusPillHTML = "";
    if (isLive) {
      statusPillHTML = `
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-pink-500/25 text-pink-200 border border-pink-400/50 shadow-lg">
          <span class="w-2 h-2 rounded-full bg-pink-400 animate-ping"></span>
          LIVE NOW • SERVING
        </span>
      `;
    } else if (isNext) {
      statusPillHTML = `
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40">
          UP NEXT • <span data-countdown-target="${block.key}">--:--:--</span>
        </span>
      `;
    } else if (isPast) {
      statusPillHTML = `
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono text-slate-400 bg-white/5 border border-white/10">
          ✓ COMPLETED
        </span>
      `;
    } else {
      statusPillHTML = `
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono text-slate-300 bg-white/5 border border-white/10">
          SCHEDULED
        </span>
      `;
    }

    const dishesHTML = filteredItems.length
      ? filteredItems
          .map((item) => {
            const diet = classifyDishDiet(item.category, item.dish);
            const dotColor =
              diet === "nonveg"
                ? "bg-rose-500"
                : diet === "egg"
                ? "bg-amber-400"
                : "bg-emerald-400";
            const favKey = `${dayName}_${block.key}_${item.dish}`;
            const isFav = Boolean(State.favorites[favKey]);

            return `
              <button
                type="button"
                data-fav-key="${favKey.replace(/"/g, "&quot;")}"
                class="dish-item text-left p-3 rounded-2xl border ${
                  item.highlighted
                    ? "dish-highlighted"
                    : "bg-white/[0.04] border-white/10"
                } flex items-start justify-between gap-2 group"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span>
                    <span class="truncate">${item.category}</span>
                    ${
                      item.highlighted
                        ? `<span class="px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 font-bold">★ SPECIAL</span>`
                        : ""
                    }
                  </div>
                  <div class="font-medium text-sm sm:text-base text-white mt-0.5 break-words">
                    ${item.dish}
                  </div>
                </div>
                <span class="text-sm transition transform group-hover:scale-125 ${
                  isFav ? "text-amber-400" : "text-white/20 group-hover:text-white/50"
                }">
                  ${isFav ? "★" : "☆"}
                </span>
              </button>
            `;
          })
          .join("")
      : `<div class="col-span-full text-center py-6 text-xs font-mono text-slate-400">No dishes match current filter.</div>`;

    return `
      <article
        data-meal-card="${block.key}"
        class="meal-card glass-panel rounded-3xl p-5 sm:p-6 border border-white/15 flex flex-col justify-between ${
          isLive ? "is-live-meal" : isNext ? "is-next-meal" : ""
        }"
      >
        <div>
          <!-- Card Header -->
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-2xl bg-gradient-to-br ${block.accent} flex items-center justify-center text-2xl shadow-lg">
                ${block.icon}
              </div>
              <div>
                <h3 class="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                  ${block.title}
                </h3>
                <p class="font-mono text-xs text-slate-300">${block.timeLabel}</p>
              </div>
            </div>
            ${statusPillHTML}
          </div>

          <!-- Live Progress Bar (Only visible when Meal is LIVE) -->
          ${
            isLive
              ? `
            <div class="mb-5 p-3 rounded-2xl bg-black/40 border border-white/10">
              <div class="flex items-center justify-between text-xs font-mono mb-1.5">
                <span class="text-pink-300 font-semibold">🔥 MESS COUNTER OPEN</span>
                <span id="live-meal-remaining" class="text-cyan-300 font-bold">--:--:-- left</span>
              </div>
              <div class="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div id="live-meal-progress" class="h-full bg-gradient-to-r from-cyan-400 via-pink-500 to-amber-400 transition-all duration-500" style="width: 50%"></div>
              </div>
            </div>
          `
              : ""
          }

          <!-- Dishes Grid -->
          <div class="grid grid-cols-1 ${
            isLive ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"
          } gap-2.5">
            ${dishesHTML}
          </div>
        </div>
      </article>
    `;
  }).join("");

  // Attach favorite toggle listeners
  grid.querySelectorAll("[data-fav-key]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.getAttribute("data-fav-key");
      if (State.favorites[key]) {
        delete State.favorites[key];
      } else {
        State.favorites[key] = true;
      }
      await State.db.set("favorites", State.favorites);
      renderMealCards();
    });
  });
}

// 9. REAL-TIME SECOND-BY-SECOND CRON TICKER
function tickCronEngine() {
  if (State.simActive) {
    State.simSecondsOfDay = (State.simSecondsOfDay + 1) % 86400;
  }

  const secondsOfDay = getNowSecondsOfDay();
  updateAtmosphericPalette(secondsOfDay);

  // Update Digital Clock
  const clockEl = document.getElementById("live-clock");
  if (clockEl) {
    clockEl.textContent = formatClock12Hr(secondsOfDay);
  }

  // Evaluate Meal State
  const { liveMeal, nextMeal, secondsUntilNext } = evaluateMealCronState(secondsOfDay);

  // Check if a meal just transitioned to LIVE -> Trigger Confetti + Re-render
  const currentLiveKey = liveMeal ? liveMeal.key : null;
  if (currentLiveKey !== State.lastLiveMealKey) {
    const becameLive = currentLiveKey !== null && State.lastLiveMealKey !== currentLiveKey;
    State.lastLiveMealKey = currentLiveKey;
    renderMealCards();
    if (becameLive && fxEngine) {
      fxEngine.burstConfetti();
      NotificationEngine.triggerMealAlert(
        `🍽️ ${liveMeal.title} is NOW LIVE!`,
        `SRM Mess doors are open (${liveMeal.timeLabel}). Tap to view today's specials.`
      );
    }
  }

  // Check 15-Minute Pre-Meal Notification Alarms
  for (const block of MEAL_BLOCKS) {
    const diff = secondsOfDay - block.alarmSec;
    const todayKey = `${State.todayIndex}_${block.key}`;
    if (diff >= 0 && diff < 5 && !State.firedAlarms[todayKey]) {
      State.firedAlarms[todayKey] = true;
      NotificationEngine.triggerMealAlert(
        `🔥 ${block.title} drops in 15 mins!`,
        `Get ready! ${block.title} starts at ${block.timeLabel.split("–")[0].trim()}.`
      );
    }
  }

  // Update Dynamic Island & Live Progress Telemetry
  const islandTitle = document.getElementById("island-status-title");
  const islandSub = document.getElementById("island-status-sub");

  if (liveMeal) {
    const remainingSec = liveMeal.endSec - secondsOfDay;
    const totalWindow = liveMeal.endSec - liveMeal.startSec;
    const pct = Math.min(100, Math.max(0, ((secondsOfDay - liveMeal.startSec) / totalWindow) * 100));

    if (islandTitle) islandTitle.textContent = `${liveMeal.icon} ${liveMeal.title.toUpperCase()} LIVE NOW`;
    if (islandSub) islandSub.textContent = `Closes in ${formatDurationHMS(remainingSec)}`;

    const remEl = document.getElementById("live-meal-remaining");
    const progEl = document.getElementById("live-meal-progress");
    if (remEl) remEl.textContent = `${formatDurationHMS(remainingSec)} remaining`;
    if (progEl) progEl.style.width = `${pct.toFixed(1)}%`;
  } else if (nextMeal) {
    if (islandTitle) islandTitle.textContent = `NEXT: ${nextMeal.icon} ${nextMeal.title.toUpperCase()}`;
    if (islandSub) islandSub.textContent = `Drops in ${formatDurationHMS(secondsUntilNext)}`;

    const cdEl = document.querySelector(`[data-countdown-target="${nextMeal.key}"]`);
    if (cdEl) cdEl.textContent = formatDurationHMS(secondsUntilNext);
  }
}

// 10. INITIALIZATION, SWIPE GESTURES & PWA SERVICE WORKER REGISTRATION
async function bootstrapApp() {
  fxEngine = new ParticleEngine("fx-canvas");

  // Determine current day of week (Monday = 0 ... Sunday = 6)
  const jsDay = new Date().getDay(); // 0 is Sunday
  State.todayIndex = (jsDay + 6) % 7;
  State.selectedDayIndex = State.todayIndex;

  // Initialize Offline IndexedDB
  await State.db.init();
  const savedMenu = await State.db.get("menu_oct26", null);
  if (savedMenu) {
    State.menu = savedMenu;
  } else {
    await State.db.set("menu_oct26", State.menu);
  }
  State.favorites = await State.db.get("favorites", {});

  NotificationEngine.updateBellUI();
  renderDayDock();
  renderMealCards();
  tickCronEngine();
  setInterval(tickCronEngine, 1000);

  // First-tap graceful notification permission request
  window.addEventListener(
    "pointerdown",
    () => {
      if ("Notification" in window && Notification.permission === "default") {
        NotificationEngine.requestPermission(false);
      }
    },
    { once: true }
  );

  // Bell button
  document.getElementById("btn-notify").addEventListener("click", () => {
    NotificationEngine.requestPermission(true);
  });

  // Time-Travel Simulator Controls
  const simDrawer = document.getElementById("sim-drawer");
  const simBadge = document.getElementById("sim-active-badge");
  const simSlider = document.getElementById("sim-time-slider");

  document.getElementById("btn-sim-toggle").addEventListener("click", () => {
    simDrawer.classList.toggle("hidden");
  });

  simSlider.addEventListener("input", (e) => {
    State.simActive = true;
    State.simSecondsOfDay = Number(e.target.value) * 60;
    simBadge.classList.remove("hidden");
    State.lastLiveMealKey = "__force_refresh__";
    tickCronEngine();
  });

  document.querySelectorAll(".sim-jump-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mins = Number(btn.dataset.jump);
      simSlider.value = String(mins);
      State.simActive = true;
      State.simSecondsOfDay = mins * 60;
      State.selectedDayIndex = State.todayIndex;
      simBadge.classList.remove("hidden");
      State.firedAlarms = {};
      State.lastLiveMealKey = "__force_refresh__";
      renderDayDock();
      tickCronEngine();
    });
  });

  document.getElementById("btn-sim-reset").addEventListener("click", () => {
    State.simActive = false;
    simBadge.classList.add("hidden");
    State.lastLiveMealKey = "__force_refresh__";
    tickCronEngine();
  });

  document.getElementById("btn-test-confetti").addEventListener("click", () => {
    fxEngine.burstConfetti();
    NotificationEngine.triggerMealAlert(
      "🔥 Lunch drops in 15 mins!",
      "Simulated 15-minute pre-meal alarm & confetti shockwave burst!"
    );
  });

  // Filter Pills
  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      State.activeFilter = pill.dataset.filter;
      renderMealCards();
    });
  });

  // Search Input
  document.getElementById("dish-search").addEventListener("input", (e) => {
    State.searchQuery = e.target.value.trim();
    renderMealCards();
  });

  // Day Prev/Next & Jump to Today
  document.getElementById("btn-prev-day").addEventListener("click", () => {
    transitionToDay(State.selectedDayIndex - 1, -1);
  });
  document.getElementById("btn-next-day").addEventListener("click", () => {
    transitionToDay(State.selectedDayIndex + 1, 1);
  });
  document.getElementById("btn-today").addEventListener("click", () => {
    transitionToDay(State.todayIndex, 1);
  });

  // Touch Swipe 3D Gesture on Meal Deck
  let touchStartX = 0;
  let touchStartY = 0;
  const stage = document.getElementById("meal-stage-perspective");
  stage.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });

  stage.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    const dy = e.changedTouches[0].screenY - touchStartY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) transitionToDay(State.selectedDayIndex + 1, 1);
      else transitionToDay(State.selectedDayIndex - 1, -1);
    }
  }, { passive: true });

  // Custom Dish Modal & IndexedDB Persistence
  const modal = document.getElementById("custom-modal");
  document.getElementById("btn-add-custom").addEventListener("click", () => {
    document.getElementById("form-day").value = DAYS_ORDER[State.selectedDayIndex];
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  });
  document.getElementById("btn-close-modal").addEventListener("click", () => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  });
  document.getElementById("custom-dish-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const day = document.getElementById("form-day").value;
    const meal = document.getElementById("form-meal").value;
    const category = document.getElementById("form-category").value.trim();
    const dish = document.getElementById("form-dish").value.trim();
    if (!category || !dish) return;

    State.menu[day][meal].unshift({ category, dish, highlighted: true });
    await State.db.set("menu_oct26", State.menu);
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    e.target.reset();
    renderMealCards();
    NotificationEngine.showToast("Saved to IndexedDB ⚡", `Added "${dish}" to ${day} ${meal}.`, "emerald");
  });

  document.getElementById("btn-reset-db").addEventListener("click", async () => {
    State.menu = structuredClone(DEFAULT_SRM_MENU);
    await State.db.set("menu_oct26", State.menu);
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    renderMealCards();
    NotificationEngine.showToast("Factory Reset Complete", "Restored official SRM October 2026 Mess Menu.", "amber");
  });

  // iOS Add-to-Home-Screen Detection
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  if (isIOS && !isStandalone && !localStorage.getItem("auramess_ios_dismissed")) {
    document.getElementById("ios-install-banner").classList.remove("hidden");
  }
  document.getElementById("btn-dismiss-ios").addEventListener("click", () => {
    localStorage.setItem("auramess_ios_dismissed", "1");
    document.getElementById("ios-install-banner").classList.add("hidden");
  });

  // Register Offline-First Service Worker
  if ("serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch (_) {}
  }
}

document.addEventListener("DOMContentLoaded", bootstrapApp);
