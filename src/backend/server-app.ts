import express, { Request, Response, NextFunction } from 'express';
import { getDatabase, saveDatabase, Product, Order, User, OrderItem } from './db.js';

const app = express();
app.use(express.json());

// Helper to authenticate user from Bearer Token: "email-role-id"
interface AuthenticatedRequest extends Request {
  currentUser?: User;
}

function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    next();
    return;
  }

  const parts = token.split(':::');
  if (parts.length >= 3) {
    const [email, role, id, fullName] = parts;
    req.currentUser = {
      id,
      email,
      role: (role === 'Admin' ? 'Admin' : 'User'),
      fullName: decodeURIComponent(fullName || 'Valuable Customer'),
      createdAt: new Date().toISOString()
    };
  }
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  authenticateToken(req, res, () => {
    if (!req.currentUser || req.currentUser.role !== 'Admin') {
      res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
      return;
    }
    next();
  });
}

function requireUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  authenticateToken(req, res, () => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Authentication required to complete this action.' });
      return;
    }
    next();
  });
}

// Global database access closure
const db = getDatabase();

// Auth Endpoints
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  // Check database users
  const database = getDatabase();
  const foundUser = database.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  // Simple hardcoded passwords: "admin" for admin, "user123" or custom registration for others
  if (foundUser) {
    // Validate simple passwords
    const isValid = (foundUser.role === 'Admin' && password === 'admin') || 
                    (foundUser.role === 'User' && (password === 'user123' || password.length >= 4));
    
    if (isValid) {
      const token = `${foundUser.email}:::${foundUser.role}:::${foundUser.id}:::${encodeURIComponent(foundUser.fullName)}`;
      res.json({
        user: foundUser,
        token
      });
      return;
    }
  }

  // If user not found, and password satisfies condition, auto register for testing (user friendly)
  if (!foundUser && password.length >= 4) {
    const newUser: User = {
      id: `u-${Date.now()}`,
      email: email.toLowerCase(),
      fullName: email.split('@')[0].toUpperCase(),
      role: 'User',
      createdAt: new Date().toISOString()
    };
    database.users.push(newUser);
    saveDatabase(database);

    const token = `${newUser.email}:::${newUser.role}:::${newUser.id}:::${encodeURIComponent(newUser.fullName)}`;
    res.json({
      user: newUser,
      token,
      message: 'New Indian Footwear Club account created successfully!'
    });
    return;
  }

  res.status(401).json({ error: 'Invalid email or password. Use email/user123 or admin@shoe.in/admin' });
});

// Create/Register endpoint
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { email, password, fullName } = req.body;
  if (!email || !password || !fullName) {
    res.status(400).json({ error: 'All fields (email, password, full name) are required.' });
    return;
  }

  const database = getDatabase();
  const existing = database.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    res.status(400).json({ error: 'Email already registered. Please go to Login.' });
    return;
  }

  const newUser: User = {
    id: `u-${Date.now()}`,
    email: email.toLowerCase(),
    fullName,
    role: 'User',
    createdAt: new Date().toISOString()
  };
  database.users.push(newUser);
  saveDatabase(database);

  const token = `${newUser.email}:::${newUser.role}:::${newUser.id}:::${encodeURIComponent(newUser.fullName)}`;
  res.status(201).json({
    user: newUser,
    token
  });
});

// Product API endpoints
app.get('/api/products', (req: Request, res: Response) => {
  const database = getDatabase();
  res.json(database.products);
});

// Admin add product
app.post('/api/products', requireAdmin, (req: Request, res: Response) => {
  const { name, description, price, category, imageColor, iconName, stock, sizes } = req.body;
  
  if (!name || !price || !category || !stock) {
    res.status(400).json({ error: 'Name, price, category, and stock are required fields.' });
    return;
  }

  const database = getDatabase();
  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    name,
    description: description || 'Elegant premium lifestyle shoes customized for the discerning Indian walk.',
    price: Number(price),
    category,
    imageColor: imageColor || 'from-neutral-700 to-stone-900',
    iconName: iconName || 'Sparkles',
    stock: Number(stock),
    sizes: sizes || [6, 7, 8, 9, 10, 11],
    rating: 5.0,
    reviewsCount: 1
  };

  database.products.push(newProduct);
  saveDatabase(database);
  res.status(201).json(newProduct);
});

// Admin update product
app.put('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  const database = getDatabase();
  const index = database.products.findIndex(p => p.id === id);
  if (index === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const existingProduct = database.products[index];
  const updatedProduct: Product = {
    ...existingProduct,
    ...updates,
    id: existingProduct.id, // Keep the same ID
    price: updates.price !== undefined ? Number(updates.price) : existingProduct.price,
    stock: updates.stock !== undefined ? Number(updates.stock) : existingProduct.stock
  };

  database.products[index] = updatedProduct;
  saveDatabase(database);
  res.json(updatedProduct);
});

// Admin delete product
app.delete('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
  const { id } = req.params;
  const database = getDatabase();
  const index = database.products.findIndex(p => p.id === id);
  if (index === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  database.products.splice(index, 1);
  saveDatabase(database);
  res.json({ message: 'Product deleted from catalog successfully' });
});

// Helper: Determine Hub / Location in India based on Pincode division
function getIndianHubForPincode(pincode: string): { city: string, state: string, days: number } {
  const firstDigit = pincode.charAt(0);
  switch (firstDigit) {
    case '1':
      return { city: 'New Delhi National Hub', state: 'Delhi NCR', days: 2 };
    case '2':
      return { city: 'Kanpur Hub', state: 'Uttar Pradesh', days: 3 };
    case '3':
      return { city: 'Ahmedabad Fulfillment Center', state: 'Gujarat', days: 3 };
    case '4':
      return { city: 'Mumbai Central Gateway', state: 'Maharashtra', days: 2 };
    case '5':
      return { city: 'Bengaluru Tech-Spur Center', state: 'Karnataka', days: 2 };
    case '6':
      return { city: 'Chennai Hub', state: 'Tamil Nadu', days: 3 };
    case '7':
      return { city: 'Kolkata East Hub', state: 'West Bengal', days: 4 };
    case '8':
      return { city: 'Patna Sorting Facility', state: 'Bihar', days: 4 };
    case '9':
      return { city: 'Army Postal Hub', state: 'Defense Sector', days: 5 };
    default:
      return { city: 'Mumbai Central Gateway', state: 'India', days: 3 };
  }
}

// User Endpoint: Create Order
app.post('/api/orders', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const { items, shippingAddress, paymentMethod } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0 || !shippingAddress) {
    res.status(400).json({ error: 'Order items and shipping address are required.' });
    return;
  }

  const database = getDatabase();
  
  // Calculate total and verify stock
  let totalAmount = 0;
  const checkoutItems: OrderItem[] = [];

  for (const item of items) {
    const product = database.products.find(p => p.id === item.productId);
    if (!product) {
      res.status(400).json({ error: `Product with ID ${item.productId} not found.` });
      return;
    }
    if (product.stock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}` });
      return;
    }

    // Deduct stock
    product.stock -= item.quantity;
    totalAmount += product.price * item.quantity;
    checkoutItems.push({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: item.quantity,
      size: item.size || 8
    });
  }

  // Custom Hub mapping
  const hubInfo = getIndianHubForPincode(shippingAddress.pincode);

  // Generate dynamic tracking log
  const trackingLogs = [
    {
      timestamp: new Date().toISOString(),
      status: 'Order Placed',
      description: `Payment confirmed via ${paymentMethod}. Order received at central seller hub in India.`,
      location: hubInfo.city
    },
    {
      timestamp: new Date(Date.now() + 10 * 60000).toISOString(), // 10 mins later
      status: 'In Transit',
      description: 'Your premium pair of shoes is packed under sanitised conditions and assigned to Indian local logistics.',
      location: hubInfo.city
    }
  ];

  const newOrder: Order = {
    id: `ord-${Math.floor(100000 + Math.random() * 900000)}`, // Standard Indian 6 digit ID format
    userId: req.currentUser!.id,
    userEmail: req.currentUser!.email,
    userName: req.currentUser!.fullName,
    items: checkoutItems,
    totalAmount,
    shippingAddress: {
      fullName: shippingAddress.fullName,
      street: shippingAddress.street,
      city: shippingAddress.city || hubInfo.city.split(' ')[0],
      state: shippingAddress.state || hubInfo.state,
      pincode: shippingAddress.pincode,
      phone: shippingAddress.phone
    },
    paymentMethod,
    status: 'Order Placed',
    trackingLogs,
    createdAt: new Date().toISOString()
  };

  database.orders.unshift(newOrder); // Add to top
  saveDatabase(database);

  res.status(201).json(newOrder);
});

// Get User / Admin Orders
app.get('/api/orders', (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.json([]);
    return;
  }

  const token = authHeader.split(' ')[1];
  const parts = token.split(':::');
  if (parts.length < 3) {
    res.json([]);
    return;
  }

  const [email, role, id] = parts;
  const database = getDatabase();

  if (role === 'Admin') {
    // Admin gets ALL orders in the system
    res.json(database.orders);
  } else {
    // Standard User gets only their orders
    const userOrders = database.orders.filter(o => o.userId === id);
    res.json(userOrders);
  }
});

// Admin update order status with location log
app.put('/api/orders/:id/status', requireAdmin, (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, remarks, location } = req.body;

  if (!status) {
    res.status(400).json({ error: 'Status is required.' });
    return;
  }

  const database = getDatabase();
  const index = database.orders.findIndex(o => o.id === id);
  if (index === -1) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const order = database.orders[index];
  order.status = status;

  // Add tracking log
  let defaultDesc = `Order status moved to: ${status}.`;
  if (status === 'Out for Delivery') {
    defaultDesc = 'Our delivery associate has scanned the box and is navigating to your Indian pin-code location.';
  } else if (status === 'Delivered') {
    defaultDesc = 'Package delivered successfully. Thank you for walking with SoleIndia!';
  } else if (status === 'Cancelled') {
    defaultDesc = 'Order cancelled. Refunds initiated to the original Indian payment structure.';
  }

  order.trackingLogs.push({
    timestamp: new Date().toISOString(),
    status,
    description: remarks || defaultDesc,
    location: location || order.shippingAddress.city
  });

  database.orders[index] = order;
  saveDatabase(database);

  res.json(order);
});

export default app;
