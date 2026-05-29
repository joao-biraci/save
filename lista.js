// ==========================================
// prisma/schema.prisma
// ==========================================
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  BUYER
  SELLER
  ADMIN
}

enum UserStatus {
  PENDING
  ACTIVE
  BANNED
}

enum ProductStatus {
  AVAILABLE
  SOLD
  RESERVED
}

enum ProductCondition {
  SEALED
  MIB
  COMPLETE
  NO_BOX
  FOR_PARTS
}

enum ProductRegion {
  NTSC
  PAL
  JAP
}

enum TransactionStatus {
  PENDING
  PAID
  SHIPPED
  DELIVERED
  DISPUTED
  CANCELLED
  COMPLETED
}

enum WantedStatus {
  OPEN
  CLOSED
}

enum DisputeStatus {
  OPEN
  RESOLVED
  REJECTED
}

model User {
  id              String        @id @default(uuid())
  email           String        @unique
  password_hash   String
  name            String
  role            UserRole      @default(BUYER)
  verified_seller Boolean       @default(false)
  status          UserStatus    @default(ACTIVE)
  created_at      DateTime      @default(now())
  updated_at      DateTime      @updatedAt

  products        Product[]
  sales           Transaction[] @relation("SellerTransactions")
  purchases       Transaction[] @relation("BuyerTransactions")
  wishlist        WishlistItem[]
  wantedItems     WantedItem[]
  reviews         Review[]

  @@index([email])
  @@index([role, status])
}

model Category {
  id          String    @id @default(uuid())
  name        String    @unique
  slug        String    @unique
  description String?
  created_at  DateTime  @default(now())

  products Product[]

  @@index([slug])
}

model Product {
  id             String           @id @default(uuid())
  title          String
  description    String
  price          Int
  status         ProductStatus    @default(AVAILABLE)
  condition      ProductCondition
  region         ProductRegion?
  serial_number  String?
  is_verified    Boolean          @default(false)
  is_featured    Boolean          @default(false)
  seller_id      String
  category_id    String
  created_at     DateTime         @default(now())
  updated_at     DateTime         @updatedAt

  seller       User            @relation(fields: [seller_id], references: [id], onDelete: Cascade)
  category     Category        @relation(fields: [category_id], references: [id])
  images       ProductImage[]
  wishlistItems WishlistItem[]
  transaction  Transaction?

  @@index([seller_id, status])
  @@index([category_id])
  @@index([status, price])
  @@index([is_verified])
}

model ProductImage {
  id         String @id @default(uuid())
  url        String
  product_id String
  order      Int    @default(0)

  product Product @relation(fields: [product_id], references: [id], onDelete: Cascade)

  @@index([product_id])
}

model WishlistItem {
  id         String   @id @default(uuid())
  user_id    String
  product_id String
  created_at DateTime @default(now())

  user    User    @relation(fields: [user_id], references: [id], onDelete: Cascade)
  product Product @relation(fields: [product_id], references: [id], onDelete: Cascade)

  @@unique([user_id, product_id])
}

model WantedItem {
  id          String       @id @default(uuid())
  user_id     String
  title       String
  description String?
  max_price   Int?
  status      WantedStatus @default(OPEN)
  created_at  DateTime     @default(now())

  user User @relation(fields: [user_id], references: [id], onDelete: Cascade)

  @@index([user_id])
  @@index([status])
}

model Transaction {
  id              String            @id @default(uuid())
  buyer_id        String
  seller_id       String
  product_id      String            @unique
  amount          Int
  platform_fee    Int
  status          TransactionStatus @default(PENDING)
  escrow_released Boolean           @default(false)
  tracking_code   String?
  created_at      DateTime          @default(now())
  updated_at      DateTime          @updatedAt

  buyer    User     @relation("BuyerTransactions", fields: [buyer_id], references: [id])
  seller   User     @relation("SellerTransactions", fields: [seller_id], references: [id])
  product  Product  @relation(fields: [product_id], references: [id])
  review   Review?
  dispute  Dispute?

  @@index([buyer_id])
  @@index([seller_id])
  @@index([status])
}

model Review {
  id             String   @id @default(uuid())
  transaction_id String   @unique
  rating         Int
  comment        String?
  image_url      String?
  created_at     DateTime @default(now())

  transaction Transaction @relation(fields: [transaction_id], references: [id], onDelete: Cascade)

  @@index([transaction_id])
}

model Dispute {
  id             String        @id @default(uuid())
  transaction_id String        @unique
  reason         String
  status         DisputeStatus @default(OPEN)
  resolution     String?
  created_at     DateTime      @default(now())

  transaction Transaction @relation(fields: [transaction_id], references: [id], onDelete: Cascade)

  @@index([transaction_id])
}

// ==========================================
// prisma/seed.js
// ==========================================
const { PrismaClient, UserRole, UserStatus, ProductStatus, ProductCondition, ProductRegion } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const hash = (pwd) => bcrypt.hashSync(pwd, 12);

  const cat1 = await prisma.category.create({
    data: { name: 'Consoles Limitados', slug: 'consoles-limited', description: 'Edições limitadas de consoles' }
  });
  const cat2 = await prisma.category.create({
    data: { name: 'Action Figures', slug: 'action-figures', description: 'Figuras colecionáveis' }
  });
  const cat3 = await prisma.category.create({
    data: { name: 'Controles Custom', slug: 'controles-custom', description: 'Controles personalizados' }
  });

  const admin = await prisma.user.create({
    data: {
      email: 'admin@marketplace.com',
      password_hash: hash('admin123'),
      name: 'Administrador',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      verified_seller: false
    }
  });

  const seller1 = await prisma.user.create({
    data: {
      email: 'vendedor@marketplace.com',
      password_hash: hash('seller123'),
      name: 'Vendedor Verificado',
      role: UserRole.SELLER,
      status: UserStatus.ACTIVE,
      verified_seller: true
    }
  });

  const seller2 = await prisma.user.create({
    data: {
      email: 'novo@marketplace.com',
      password_hash: hash('seller123'),
      name: 'Vendedor Pendente',
      role: UserRole.SELLER,
      status: UserStatus.PENDING,
      verified_seller: false
    }
  });

  const p1 = await prisma.product.create({
    data: {
      title: 'PlayStation 5 God of War Ragnarök Edition',
      description: 'Console lacrado, edição limitada do bundle.',
      price: 450000,
      status: ProductStatus.AVAILABLE,
      condition: ProductCondition.SEALED,
      region: ProductRegion.NTSC,
      is_verified: true,
      is_featured: true,
      seller_id: seller1.id,
      category_id: cat1.id,
      images: {
        create: [
          { url: 'https://cdn.example.com/ps5-gow-1.jpg', order: 0 },
          { url: 'https://cdn.example.com/ps5-gow-2.jpg', order: 1 }
        ]
      }
    }
  });

  const p2 = await prisma.product.create({
    data: {
      title: 'Action Figure Kratos 1/6',
      description: 'Figura importada, completa com caixa.',
      price: 120000,
      status: ProductStatus.AVAILABLE,
      condition: ProductCondition.MIB,
      region: ProductRegion.NTSC,
      seller_id: seller1.id,
      category_id: cat2.id,
      images: {
        create: [
          { url: 'https://cdn.example.com/kratos-1.jpg', order: 0 }
        ]
      }
    }
  });

  const p3 = await prisma.product.create({
    data: {
      title: 'Controle Xbox Elite Series 2 Halo Edition',
      description: 'Controle customizado, sem caixa original.',
      price: 85000,
      status: ProductStatus.AVAILABLE,
      condition: ProductCondition.NO_BOX,
      region: ProductRegion.NTSC,
      seller_id: seller1.id,
      category_id: cat3.id,
      images: {
        create: [
          { url: 'https://cdn.example.com/elite-halo-1.jpg', order: 0 }
        ]
      }
    }
  });

  await prisma.wishlistItem.create({
    data: {
      user_id: admin.id,
      product_id: p2.id
    }
  });

  console.log('Seed concluído com sucesso.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// ==========================================
// src/config/prisma.js
// ==========================================
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error']
});

module.exports = prisma;

// ==========================================
// src/utils/errors.js
// ==========================================
class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { AppError };

// ==========================================
// src/utils/asyncHandler.js
// ==========================================
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;

// ==========================================
// src/middlewares/error.middleware.js
// ==========================================
const { AppError } = require('../utils/errors');

const errorMiddleware = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
      statusCode: err.statusCode
    });
  }

  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '),
      statusCode: 400
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Token inválido',
      statusCode: 401
    });
  }

  console.error('Erro inesperado:', err);
  return res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Erro interno no servidor',
    statusCode: 500
  });
};

module.exports = errorMiddleware;

// ==========================================
// src/middlewares/auth.middleware.js
// ==========================================
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { AppError } = require('../utils/errors');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Token não fornecido', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) throw new AppError('Usuário não encontrado', 401, 'UNAUTHORIZED');
    if (user.status === 'BANNED') throw new AppError('Conta suspensa', 403, 'FORBIDDEN');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = authMiddleware;

// ==========================================
// src/middlewares/role.middleware.js
// ==========================================
const { AppError } = require('../utils/errors');

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError('Autenticação necessária', 401, 'UNAUTHORIZED');
    }
    if (!roles.includes(req.user.role)) {
      throw new AppError('Permissão insuficiente', 403, 'FORBIDDEN');
    }
    next();
  };
};

module.exports = { requireRole };

// ==========================================
// src/middlewares/validate.middleware.js
// ==========================================
const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = validate;

// ==========================================
// src/repositories/user.repository.js
// ==========================================
const prisma = require('../config/prisma');

const userRepo = {
  findByEmail: (email) => prisma.user.findUnique({ where: { email } }),
  findById: (id) => prisma.user.findUnique({ where: { id } }),
  create: (data) => prisma.user.create({ data }),
  update: (id, data) => prisma.user.update({ where: { id }, data }),
  findPendingSellers: () => prisma.user.findMany({
    where: { role: 'SELLER', status: 'PENDING' },
    orderBy: { created_at: 'asc' }
  }),
  countActiveProducts: (sellerId) => prisma.product.count({
    where: { seller_id: sellerId, status: { in: ['AVAILABLE', 'RESERVED'] } }
  })
};

module.exports = userRepo;

// ==========================================
// src/repositories/product.repository.js
// ==========================================
const prisma = require('../config/prisma');

const productRepo = {
  findMany: (where, skip, take) => prisma.product.findMany({
    where,
    skip,
    take,
    include: {
      seller: { select: { id: true, name: true, verified_seller: true } },
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { order: 'asc' } },
      _count: { select: { wishlistItems: true } }
    },
    orderBy: { created_at: 'desc' }
  }),

  count: (where) => prisma.product.count({ where }),

  findById: (id) => prisma.product.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, name: true, verified_seller: true, created_at: true } },
      category: true,
      images: { orderBy: { order: 'asc' } },
      _count: { select: { wishlistItems: true } }
    }
  }),

  create: (data) => prisma.product.create({
    data,
    include: { images: true, seller: { select: { id: true, name: true } } }
  }),

  update: (id, data) => prisma.product.update({
    where: { id },
    data,
    include: { images: true }
  }),

  delete: (id) => prisma.product.delete({ where: { id } })
};

module.exports = productRepo;

// ==========================================
// src/repositories/wishlist.repository.js
// ==========================================
const prisma = require('../config/prisma');

const wishlistRepo = {
  findByUser: (userId) => prisma.wishlistItem.findMany({
    where: { user_id: userId },
    include: {
      product: {
        include: {
          seller: { select: { id: true, name: true, verified_seller: true } },
          category: { select: { id: true, name: true } },
          images: { orderBy: { order: 'asc' }, take: 1 }
        }
      }
    },
    orderBy: { created_at: 'desc' }
  }),

  findOne: (userId, productId) => prisma.wishlistItem.findUnique({
    where: { user_id_product_id: { user_id: userId, product_id: productId } }
  }),

  create: (userId, productId) => prisma.wishlistItem.create({
    data: { user_id: userId, product_id: productId },
    include: { product: true }
  }),

  delete: (userId, productId) => prisma.wishlistItem.delete({
    where: { user_id_product_id: { user_id: userId, product_id: productId } }
  })
};

module.exports = wishlistRepo;

// ==========================================
// src/repositories/wanted.repository.js
// ==========================================
const prisma = require('../config/prisma');

const wantedRepo = {
  findAll: () => prisma.wantedItem.findMany({
    include: { user: { select: { id: true, name: true } } },
    orderBy: { created_at: 'desc' }
  }),
  findById: (id) => prisma.wantedItem.findUnique({ where: { id } }),
  create: (data) => prisma.wantedItem.create({ data }),
  delete: (id) => prisma.wantedItem.delete({ where: { id } })
};

module.exports = wantedRepo;

// ==========================================
// src/repositories/transaction.repository.js
// ==========================================
const prisma = require('../config/prisma');

const transactionRepo = {
  findById: (id) => prisma.transaction.findUnique({
    where: { id },
    include: { product: true, buyer: true, seller: true }
  }),

  create: (data) => prisma.transaction.create({
    data,
    include: { product: true, buyer: true, seller: true }
  }),

  updateStatus: (id, status, extra = {}) => prisma.transaction.update({
    where: { id },
    data: { status, ...extra },
    include: { product: true, buyer: true, seller: true }
  })
};

module.exports = transactionRepo;

// ==========================================
// src/services/auth.service.js
// ==========================================
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepo = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d';

const register = async ({ email, password, name, role }) => {
  const existing = await userRepo.findByEmail(email);
  if (existing) throw new AppError('E-mail já cadastrado', 409, 'CONFLICT');

  const password_hash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 12);
  const status = role === 'SELLER' ? 'PENDING' : 'ACTIVE';

  const user = await userRepo.create({
    email,
    password_hash,
    name,
    role: role || 'BUYER',
    status,
    verified_seller: false
  });

  return { user: sanitizeUser(user), token: generateToken(user) };
};

const login = async ({ email, password }) => {
  const user = await userRepo.findByEmail(email);
  if (!user) throw new AppError('Credenciais inválidas', 401, 'UNAUTHORIZED');

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new AppError('Credenciais inválidas', 401, 'UNAUTHORIZED');

  return { user: sanitizeUser(user), token: generateToken(user) };
};

const generateToken = (user) => {
  return jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
};

const sanitizeUser = (user) => {
  const { password_hash, ...rest } = user;
  return rest;
};

module.exports = { register, login };

// ==========================================
// src/services/user.service.js
// ==========================================
const userRepo = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');

const getProfile = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user) throw new AppError('Usuário não encontrado', 404, 'NOT_FOUND');
  const { password_hash, ...rest } = user;
  return rest;
};

const updateProfile = async (userId, data) => {
  const allowed = ['name'];
  const payload = {};
  allowed.forEach((k) => { if (data[k] !== undefined) payload[k] = data[k]; });

  const user = await userRepo.update(userId, payload);
  const { password_hash, ...rest } = user;
  return rest;
};

module.exports = { getProfile, updateProfile };

// ==========================================
// src/services/product.service.js
// ==========================================
const productRepo = require('../repositories/product.repository');
const userRepo = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');

const PLATFORM_FEE_PERCENT = 0.10;

const listProducts = async (filters, page = 1, limit = 20) => {
  const where = { status: 'AVAILABLE' };

  if (filters.category) where.category_id = filters.category;
  if (filters.condition) where.condition = filters.condition;
  if (filters.isVerified !== undefined) where.is_verified = filters.isVerified === 'true';
  if (filters.minPrice || filters.maxPrice) {
    where.price = {};
    if (filters.minPrice) where.price.gte = parseInt(filters.minPrice);
    if (filters.maxPrice) where.price.lte = parseInt(filters.maxPrice);
  }
  if (filters.searchQuery) {
    where.OR = [
      { title: { contains: filters.searchQuery, mode: 'insensitive' } },
      { description: { contains: filters.searchQuery, mode: 'insensitive' } }
    ];
  }

  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    productRepo.findMany(where, skip, limit),
    productRepo.count(where)
  ]);

  const enriched = products.map(p => ({
    ...p,
    requires_insurance: p.price > 50000
  }));

  return {
    data: enriched,
    meta: { page, limit, total, pages: Math.ceil(total / limit) }
  };
};

const getProduct = async (id) => {
  const product = await productRepo.findById(id);
  if (!product) throw new AppError('Produto não encontrado', 404, 'NOT_FOUND');
  return { ...product, requires_insurance: product.price > 50000 };
};

const createProduct = async (seller, data) => {
  if (seller.role !== 'SELLER' || seller.status !== 'ACTIVE') {
    throw new AppError('Apenas vendedores ativos podem criar anúncios', 403, 'FORBIDDEN');
  }

  const activeCount = await userRepo.countActiveProducts(seller.id);
  if (!seller.verified_seller && activeCount >= 3) {
    throw new AppError('Vendedores não verificados podem ter no máximo 3 produtos ativos', 403, 'FORBIDDEN');
  }

  if (!data.images || data.images.length < 6) {
    throw new AppError('Mínimo de 6 imagens obrigatórias', 400, 'VALIDATION_ERROR');
  }

  const { images, ...productData } = data;

  const product = await productRepo.create({
    ...productData,
    price: parseInt(productData.price),
    seller_id: seller.id,
    images: { create: images.map((url, idx) => ({ url, order: idx })) }
  });

  return product;
};

const updateProduct = async (sellerId, productId, data) => {
  const product = await productRepo.findById(productId);
  if (!product || product.seller_id !== sellerId) {
    throw new AppError('Produto não encontrado ou sem permissão', 403, 'FORBIDDEN');
  }

  const { images, ...rest } = data;
  const updateData = { ...rest };
  if (rest.price) updateData.price = parseInt(rest.price);

  if (images) {
    updateData.images = {
      deleteMany: {},
      create: images.map((url, idx) => ({ url, order: idx }))
    };
  }

  return productRepo.update(productId, updateData);
};

const deleteProduct = async (sellerId, productId) => {
  const product = await productRepo.findById(productId);
  if (!product || product.seller_id !== sellerId) {
    throw new AppError('Produto não encontrado ou sem permissão', 403, 'FORBIDDEN');
  }
  await productRepo.delete(productId);
  return { message: 'Produto removido' };
};

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };

// ==========================================
// src/services/admin.service.js
// ==========================================
const userRepo = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');

const listPendingSellers = () => userRepo.findPendingSellers();

const approveSeller = async (id) => {
  const user = await userRepo.findById(id);
  if (!user || user.role !== 'SELLER' || user.status !== 'PENDING') {
    throw new AppError('Vendedor pendente não encontrado', 404, 'NOT_FOUND');
  }
  const updated = await userRepo.update(id, { status: 'ACTIVE', verified_seller: true });
  const { password_hash, ...rest } = updated;
  return rest;
};

const rejectSeller = async (id) => {
  const user = await userRepo.findById(id);
  if (!user || user.role !== 'SELLER' || user.status !== 'PENDING') {
    throw new AppError('Vendedor pendente não encontrado', 404, 'NOT_FOUND');
  }
  const updated = await userRepo.update(id, { status: 'BANNED', verified_seller: false });
  const { password_hash, ...rest } = updated;
  return rest;
};

module.exports = { listPendingSellers, approveSeller, rejectSeller };

// ==========================================
// src/services/wishlist.service.js
// ==========================================
const wishlistRepo = require('../repositories/wishlist.repository');
const productRepo = require('../repositories/product.repository');
const { AppError } = require('../utils/errors');

const list = (userId) => wishlistRepo.findByUser(userId);

const add = async (userId, productId) => {
  const product = await productRepo.findById(productId);
  if (!product) throw new AppError('Produto não encontrado', 404, 'NOT_FOUND');

  const existing = await wishlistRepo.findOne(userId, productId);
  if (existing) throw new AppError('Produto já está na lista de desejos', 409, 'CONFLICT');

  return wishlistRepo.create(userId, productId);
};

const remove = async (userId, productId) => {
  const existing = await wishlistRepo.findOne(userId, productId);
  if (!existing) throw new AppError('Item não encontrado na lista de desejos', 404, 'NOT_FOUND');
  return wishlistRepo.delete(userId, productId);
};

module.exports = { list, add, remove };

// ==========================================
// src/services/wanted.service.js
// ==========================================
const wantedRepo = require('../repositories/wanted.repository');
const { AppError } = require('../utils/errors');

const list = () => wantedRepo.findAll();

const create = (userId, data) => wantedRepo.create({
  user_id: userId,
  title: data.title,
  description: data.description,
  max_price: data.max_price ? parseInt(data.max_price) : null
});

const remove = async (userId, id) => {
  const item = await wantedRepo.findById(id);
  if (!item || item.user_id !== userId) {
    throw new AppError('Item não encontrado ou sem permissão', 403, 'FORBIDDEN');
  }
  return wantedRepo.delete(id);
};

module.exports = { list, create, remove };

// ==========================================
// src/services/transaction.service.js
// ==========================================
const prisma = require('../config/prisma');
const transactionRepo = require('../repositories/transaction.repository');
const productRepo = require('../repositories/product.repository');
const { AppError } = require('../utils/errors');

const PLATFORM_FEE_PERCENT = 0.10;

const createTransaction = async (buyerId, { product_id }) => {
  const product = await productRepo.findById(product_id);
  if (!product) throw new AppError('Produto não encontrado', 404, 'NOT_FOUND');
  if (product.status !== 'AVAILABLE') throw new AppError('Produto não disponível', 400, 'BAD_REQUEST');
  if (product.seller_id === buyerId) throw new AppError('Não pode comprar seu próprio produto', 400, 'BAD_REQUEST');

  const amount = product.price;
  const platform_fee = Math.round(amount * PLATFORM_FEE_PERCENT);

  const tx = await transactionRepo.create({
    buyer_id: buyerId,
    seller_id: product.seller_id,
    product_id,
    amount,
    platform_fee,
    status: 'PENDING'
  });

  await productRepo.update(product_id, { status: 'RESERVED' });

  return tx;
};

const pay = async (userId, txId) => {
  const tx = await transactionRepo.findById(txId);
  if (!tx || tx.buyer_id !== userId) throw new AppError('Transação não encontrada', 404, 'NOT_FOUND');
  if (tx.status !== 'PENDING') throw new AppError('Status inválido para pagamento', 400, 'BAD_REQUEST');
  return transactionRepo.updateStatus(txId, 'PAID');
};

const ship = async (userId, txId, { tracking_code }) => {
  const tx = await transactionRepo.findById(txId);
  if (!tx || tx.seller_id !== userId) throw new AppError('Transação não encontrada', 404, 'NOT_FOUND');
  if (tx.status !== 'PAID') throw new AppError('Status inválido para envio', 400, 'BAD_REQUEST');
  return transactionRepo.updateStatus(txId, 'SHIPPED', { tracking_code });
};

const confirmDelivery = async (userId, txId) => {
  const tx = await transactionRepo.findById(txId);
  if (!tx || tx.buyer_id !== userId) throw new AppError('Transação não encontrada', 404, 'NOT_FOUND');
  if (tx.status !== 'SHIPPED') throw new AppError('Status inválido para confirmação', 400, 'BAD_REQUEST');
  return transactionRepo.updateStatus(txId, 'DELIVERED', { escrow_released: false });
};

const openDispute = async (userId, txId, { reason }) => {
  const tx = await transactionRepo.findById(txId);
  if (!tx || tx.buyer_id !== userId) throw new AppError('Transação não encontrada', 404, 'NOT_FOUND');
  if (!['PAID', 'SHIPPED', 'DELIVERED'].includes(tx.status)) {
    throw new AppError('Não é possível abrir disputa neste status', 400, 'BAD_REQUEST');
  }

  const updated = await transactionRepo.updateStatus(txId, 'DISPUTED');
  await prisma.dispute.create({
    data: { transaction_id: txId, reason, status: 'OPEN' }
  });
  return updated;
};

module.exports = { createTransaction, pay, ship, confirmDelivery, openDispute };

// ==========================================
// src/controllers/auth.controller.js
// ==========================================
const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
});

module.exports = { register, login };

// ==========================================
// src/controllers/user.controller.js
// ==========================================
const userService = require('../services/user.service');
const asyncHandler = require('../utils/asyncHandler');

const me = asyncHandler(async (req, res) => {
  const profile = await userService.getProfile(req.user.id);
  res.json(profile);
});

const updateMe = asyncHandler(async (req, res) => {
  const profile = await userService.updateProfile(req.user.id, req.body);
  res.json(profile);
});

module.exports = { me, updateMe };

// ==========================================
// src/controllers/product.controller.js
// ==========================================
const productService = require('../services/product.service');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, ...filters } = req.query;
  const result = await productService.listProducts(filters, parseInt(page), parseInt(limit));
  res.json(result);
});

const detail = asyncHandler(async (req, res) => {
  const product = await productService.getProduct(req.params.id);
  res.json(product);
});

const create = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.user, req.body);
  res.status(201).json(product);
});

const update = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.user.id, req.params.id, req.body);
  res.json(product);
});

const remove = asyncHandler(async (req, res) => {
  const result = await productService.deleteProduct(req.user.id, req.params.id);
  res.json(result);
});

module.exports = { list, detail, create, update, remove };

// ==========================================
// src/controllers/admin.controller.js
// ==========================================
const adminService = require('../services/admin.service');
const asyncHandler = require('../utils/asyncHandler');

const pendingSellers = asyncHandler(async (req, res) => {
  const sellers = await adminService.listPendingSellers();
  res.json(sellers);
});

const approve = asyncHandler(async (req, res) => {
  const seller = await adminService.approveSeller(req.params.id);
  res.json(seller);
});

const reject = asyncHandler(async (req, res) => {
  const seller = await adminService.rejectSeller(req.params.id);
  res.json(seller);
});

module.exports = { pendingSellers, approve, reject };

// ==========================================
// src/controllers/wishlist.controller.js
// ==========================================
const wishlistService = require('../services/wishlist.service');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const items = await wishlistService.list(req.user.id);
  res.json(items);
});

const add = asyncHandler(async (req, res) => {
  const item = await wishlistService.add(req.user.id, req.params.productId);
  res.status(201).json(item);
});

const remove = asyncHandler(async (req, res) => {
  await wishlistService.remove(req.user.id, req.params.productId);
  res.status(204).send();
});

module.exports = { list, add, remove };

// ==========================================
// src/controllers/wanted.controller.js
// ==========================================
const wantedService = require('../services/wanted.service');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const items = await wantedService.list();
  res.json(items);
});

const create = asyncHandler(async (req, res) => {
  const item = await wantedService.create(req.user.id, req.body);
  res.status(201).json(item);
});

const remove = asyncHandler(async (req, res) => {
  await wantedService.remove(req.user.id, req.params.id);
  res.status(204).send();
});

module.exports = { list, create, remove };

// ==========================================
// src/controllers/transaction.controller.js
// ==========================================
const transactionService = require('../services/transaction.service');
const asyncHandler = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const tx = await transactionService.createTransaction(req.user.id, req.body);
  res.status(201).json(tx);
});

const pay = asyncHandler(async (req, res) => {
  const tx = await transactionService.pay(req.user.id, req.params.id);
  res.json(tx);
});

const ship = asyncHandler(async (req, res) => {
  const tx = await transactionService.ship(req.user.id, req.params.id, req.body);
  res.json(tx);
});

const confirm = asyncHandler(async (req, res) => {
  const tx = await transactionService.confirmDelivery(req.user.id, req.params.id);
  res.json(tx);
});

const dispute = asyncHandler(async (req, res) => {
  const tx = await transactionService.openDispute(req.user.id, req.params.id, req.body);
  res.json(tx);
});

module.exports = { create, pay, ship, confirm, dispute };

// ==========================================
// src/routes/auth.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const { z } = require('zod');

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.enum(['BUYER', 'SELLER']).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);

module.exports = router;

// ==========================================
// src/routes/user.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const auth = require('../middlewares/auth.middleware');

router.get('/me', auth, userController.me);
router.patch('/me', auth, userController.updateMe);

module.exports = router;

// ==========================================
// src/routes/product.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const auth = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

router.get('/', productController.list);
router.get('/:id', productController.detail);
router.post('/', auth, requireRole('SELLER'), productController.create);
router.patch('/:id', auth, requireRole('SELLER'), productController.update);
router.delete('/:id', auth, requireRole('SELLER'), productController.remove);

module.exports = router;

// ==========================================
// src/routes/admin.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const auth = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

router.get('/sellers/pending', auth, requireRole('ADMIN'), adminController.pendingSellers);
router.post('/sellers/:id/approve', auth, requireRole('ADMIN'), adminController.approve);
router.post('/sellers/:id/reject', auth, requireRole('ADMIN'), adminController.reject);

module.exports = router;

// ==========================================
// src/routes/wishlist.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const wishlistController = require('../controllers/wishlist.controller');
const auth = require('../middlewares/auth.middleware');

router.get('/', auth, wishlistController.list);
router.post('/:productId', auth, wishlistController.add);
router.delete('/:productId', auth, wishlistController.remove);

module.exports = router;

// ==========================================
// src/routes/wanted.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const wantedController = require('../controllers/wanted.controller');
const auth = require('../middlewares/auth.middleware');

router.get('/', wantedController.list);
router.post('/', auth, wantedController.create);
router.delete('/:id', auth, wantedController.remove);

module.exports = router;

// ==========================================
// src/routes/transaction.routes.js
// ==========================================
const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transaction.controller');
const auth = require('../middlewares/auth.middleware');

router.post('/', auth, transactionController.create);
router.post('/:id/pay', auth, transactionController.pay);
router.post('/:id/ship', auth, transactionController.ship);
router.post('/:id/confirm', auth, transactionController.confirm);
router.post('/:id/dispute', auth, transactionController.dispute);

module.exports = router;

// ==========================================
// src/routes/index.js
// ==========================================
const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/products', require('./product.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/wishlist', require('./wishlist.routes'));
router.use('/wanted', require('./wanted.routes'));
router.use('/transactions', require('./transaction.routes'));

module.exports = router;

// ==========================================
// src/app.js
// ==========================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const errorMiddleware = require('./middlewares/error.middleware');

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api', routes);

app.use((req, res, next) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Rota não encontrada', statusCode: 404 });
});

app.use(errorMiddleware);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

// ==========================================
// package.json
// ==========================================
{
  "name": "gamer-marketplace-backend",
  "version": "1.0.0",
  "description": "Backend do marketplace gamer",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js",
    "db:migrate": "prisma migrate dev",
    "db:seed": "node prisma/seed.js",
    "db:generate": "prisma generate"
  },
  "dependencies": {
    "@prisma/client": "^5.15.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.2",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "nodemon": "^3.1.3",
    "prisma": "^5.15.0"
  }
}

// ==========================================
// .env.example
// ==========================================
NODE_ENV=development
PORT=3000
API_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

DATABASE_URL=postgresql://gamer_user:supersecret@localhost:5432/gamer_market

JWT_SECRET=sua_chave_muito_secreta
JWT_EXPIRES_IN=7d
BCRYPT_ROUNDS=12
