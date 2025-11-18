import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
const prisma = new PrismaClient()

async function main() {
  const passwordAdmin = await bcrypt.hash('Admin@123', 10)
  const passwordOwner = await bcrypt.hash('Owner@123', 10)
  const passwordUser = await bcrypt.hash('User@123', 10)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'System Administrator Test User 123456',
      email: 'admin@example.com',
      address: 'Admin Address, City',
      passwordHash: passwordAdmin,
      role: 'ADMIN',
    },
  })

  const owner = await prisma.user.upsert({
    where: { email: 'owner@example.com' },
    update: {},
    create: {
      name: 'Store Owner Test User 1234567890',
      email: 'owner@example.com',
      address: 'Owner Address, City',
      passwordHash: passwordOwner,
      role: 'OWNER',
    },
  })

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      name: 'Normal User Sample Name 1234567890',
      email: 'user@example.com',
      address: 'User Address, City',
      passwordHash: passwordUser,
      role: 'USER',
    },
  })

  const storeA = await prisma.store.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Sample Store A',
      email: 'storea@example.com',
      address: '123 Main St, City',
      ownerId: owner.id,
    },
  })

  const storeB = await prisma.store.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Sample Store B',
      email: 'storeb@example.com',
      address: '456 Broadway, City',
    },
  })

  await prisma.rating.upsert({
    where: { userId_storeId: { userId: user.id, storeId: storeA.id } },
    update: { stars: 4 },
    create: { userId: user.id, storeId: storeA.id, stars: 4 },
  })

  await prisma.rating.upsert({
    where: { userId_storeId: { userId: user.id, storeId: storeB.id } },
    update: { stars: 2 },
    create: { userId: user.id, storeId: storeB.id, stars: 2 },
  })

  console.log('Seed complete:', { admin: admin.email, owner: owner.email, user: user.email })
}

main().finally(async () => { await prisma.$disconnect() })