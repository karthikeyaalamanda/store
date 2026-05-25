import fs from 'fs';
import path from 'path';

// Define Interface schemas
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // in INR
  category: string;
  imageColor: string; // Tailind gradient / color classes
  iconName: string; // For rendering custom shoe shapes / icons
  stock: number;
  sizes: number[]; // Indian sizes e.g., [6, 7, 8, 9, 10, 11]
  rating: number;
  reviewsCount: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  size: number;
}

export interface Order {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  items: OrderItem[];
  totalAmount: number;
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
  };
  paymentMethod: string; // e.g., 'UPI', 'NetBanking', 'Card'
  status: 'Order Placed' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  trackingLogs: {
    timestamp: string;
    status: string;
    description: string;
    location: string;
  }[];
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'User' | 'Admin';
  createdAt: string;
}

interface DatabaseSchema {
  products: Product[];
  orders: Order[];
  users: User[];
  seeded: boolean;
}

const DB_DIR = path.join(process.cwd(), 'src/backend/data');
const DB_FILE = path.join(DB_DIR, 'db.json');

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Rajputana Heritage Juttis',
    description: 'Exquisite handcrafted pure leather mojari with intricate golden zari zardozi embroidery. Perfect for festivals, weddings, and traditional celebrations.',
    price: 1899,
    category: 'Ethnic / Juttis',
    imageColor: 'from-amber-600 to-amber-900',
    iconName: 'Sparkles',
    stock: 12,
    sizes: [7, 8, 9, 10],
    rating: 4.8,
    reviewsCount: 38
  },
  {
    id: 'prod-2',
    name: 'Himalayan Trail Blazers',
    description: 'Rugged terrain trekking boots with dual-density waterproof mesh and heavy combat grip-soles, engineered for high-altitude climbs and monsoon wilderness.',
    price: 4500,
    category: 'Adventure / Sports',
    imageColor: 'from-emerald-700 to-teal-950',
    iconName: 'Mountain',
    stock: 8,
    sizes: [8, 9, 10, 11],
    rating: 4.7,
    reviewsCount: 52
  },
  {
    id: 'prod-3',
    name: 'Mumbai Torrent Sliders',
    description: 'Water-resistant, non-skid flexible slide-ons designed with high-density EVA foam specifically to navigate Mumbai monsoon street walks with comfort.',
    price: 599,
    category: 'Casuals',
    imageColor: 'from-sky-500 to-indigo-800',
    iconName: 'CloudRain',
    stock: 35,
    sizes: [6, 7, 8, 9, 10],
    rating: 4.4,
    reviewsCount: 114
  },
  {
    id: 'prod-4',
    name: 'Deccan Gold Kolhapuris',
    description: 'Traditional handcrafted tan-leather Kolhapuri chappals stitched with strong cords and gold braided pom-pom trim. Durable, classy, and naturally cooling.',
    price: 999,
    category: 'Ethnic / Sandals',
    imageColor: 'from-yellow-600 to-orange-800',
    iconName: 'Crown',
    stock: 18,
    sizes: [6, 7, 8, 9, 10, 11],
    rating: 4.6,
    reviewsCount: 29
  },
  {
    id: 'prod-5',
    name: 'Bengaluru Tech-Knit Walkers',
    description: 'Ultra-lightweight mesh knit shoes with memory gel-soles, perfect for campus pacing, morning fitness runs, or endless desk-to-cafeteria corporate pacing.',
    price: 2499,
    category: 'Tech-Wear / Active',
    imageColor: 'from-pink-500 to-rose-700',
    iconName: 'Cpu',
    stock: 22,
    sizes: [7, 8, 9, 10, 11],
    rating: 4.9,
    reviewsCount: 167
  },
  {
    id: 'prod-6',
    name: 'Goa Riviera Slip-Ons',
    description: 'Eco-friendly breathable organic cotton canvas loafers in coastal sea blue, featuring a vulcanized natural rubber sole for supreme sandy board walks.',
    price: 1299,
    category: 'Casuals',
    imageColor: 'from-cyan-400 to-teal-600',
    iconName: 'Palmtree',
    stock: 15,
    sizes: [6, 7, 8, 9, 10],
    rating: 4.5,
    reviewsCount: 41
  },
  {
    id: 'prod-7',
    name: 'Delhi Metro Air-Soles',
    description: 'Superior impact cushioning walking sneakers optimal for concrete strides, busy escalators, and crowded urban rail daily transitions. Maximum underfoot relief.',
    price: 1999,
    category: 'Daily Urban',
    imageColor: 'from-violet-600 to-purple-900',
    iconName: 'Zap',
    stock: 20,
    sizes: [6, 7, 8, 9, 10, 11],
    rating: 4.7,
    reviewsCount: 89
  },
  {
    id: 'prod-8',
    name: 'Punjab Swag Streetwear',
    description: 'Bold colorway high-top skate sneakers featuring a shock-resistant cupsole and double-layered ankle straps to maximize heavy urban strutting and statements.',
    price: 3199,
    category: 'Lifestyle / Street',
    imageColor: 'from-red-500 to-rose-950',
    iconName: 'Flame',
    stock: 10,
    sizes: [7, 8, 9, 10, 11],
    rating: 4.8,
    reviewsCount: 63
  },
  {
    id: 'prod-9',
    name: 'Kolkata Regent Oxfords',
    description: 'Elite full-grain burnished mahogany leather dress shoes with standard goodyear welts and subtle lace-up finish, embodying old-school imperial elegance.',
    price: 2999,
    category: 'Formals / Dress',
    imageColor: 'from-slate-700 to-zinc-950',
    iconName: 'Award',
    stock: 14,
    sizes: [7, 8, 9, 10, 11],
    rating: 4.9,
    reviewsCount: 33
  },
  {
    id: 'prod-10',
    name: 'Chennai Coastal Sandals',
    description: 'Hybrid beach-to-street dual-strap sandals constructed with sweat-wicking synthetic leather and non-skid wave grooves for humid humid breeze strides.',
    price: 1499,
    category: 'Outdoor / Daily',
    imageColor: 'from-blue-600 to-slate-900',
    iconName: 'Waves',
    stock: 25,
    sizes: [6, 7, 8, 9, 10, 11],
    rating: 4.5,
    reviewsCount: 47
  }
];

export function getDatabase(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    if (!fs.existsSync(DB_FILE)) {
      const initialDb: DatabaseSchema = {
        products: INITIAL_PRODUCTS,
        orders: [],
        users: [
          {
            id: 'u-1',
            email: 'admin@shoe.in',
            fullName: 'SoleIndia Admin',
            role: 'Admin',
            createdAt: new Date().toISOString()
          },
          {
            id: 'u-2',
            email: 'user@shoe.in',
            fullName: 'Sushant Gunisetti',
            role: 'User',
            createdAt: new Date().toISOString()
          }
        ],
        seeded: true
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
      return initialDb;
    }

    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error("Database reading error, returning memory database fallback", err);
    return {
      products: INITIAL_PRODUCTS,
      orders: [],
      users: [
        { id: 'u-1', email: 'admin@shoe.in', fullName: 'SoleIndia Admin', role: 'Admin', createdAt: new Date().toISOString() },
        { id: 'u-2', email: 'user@shoe.in', fullName: 'Sushant Gunisetti', role: 'User', createdAt: new Date().toISOString() }
      ],
      seeded: true
    };
  }
}

export function saveDatabase(db: DatabaseSchema): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error("Failed to save database", err);
  }
}
