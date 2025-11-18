import express from 'express'
import { prisma } from '../prisma.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import bcrypt from 'bcryptjs'

const router = express.Router()

// Middleware: require admin
router.use(requireAuth)
router.use(requireRole('ADMIN'))

// Dashboard metrics
router.get('/dashboard', async (req, res) => {
  const [users, stores, ratings] = await Promise.all([
    prisma.user.count(),
    prisma.store.count(),
    prisma.rating.count(),
  ])
  res.json({ totalUsers: users, totalStores: stores, totalRatings: ratings })
})

// Create user (admin or normal)
router.post('/users', async (req, res) => {
  const { name, email, address, password, role = 'USER' } = req.body
  if (!name || name.length < 20 || name.length > 60) {
    return res.status(400).json({ error: 'Name must be 20-60 chars' })
  }
  if (!address || address.length > 400) {
    return res.status(400).json({ error: 'Address max 400 chars' })
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  if (!emailOk) return res.status(400).json({ error: 'Invalid email' })
  const passOk = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,16}$/.test(password)
  if (!passOk) return res.status(400).json({ error: 'Weak password requirements not met' })

  try {
    const exists = await prisma.user.findUnique({ where: { email } })
    if (exists) return res.status(409).json({ error: 'Email already registered' })
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({ data: { name, email, address, passwordHash, role } })
    res.json({ id: user.id })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// Create store
router.post('/stores', async (req, res) => {
  const { name, email, address, ownerId } = req.body
  if (!name) return res.status(400).json({ error: 'Store name required' })
  if (!address || address.length > 400) return res.status(400).json({ error: 'Address max 400 chars' })
  try {
    const store = await prisma.store.create({ data: { name, email, address, ownerId: ownerId || null } })
    res.json({ id: store.id })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// List stores with rating summary and filters
router.get('/stores', async (req, res) => {
  const { q, address, sort = 'name', order = 'asc' } = req.query
  const where = {
    AND: [
      q ? { name: { contains: q, mode: 'insensitive' } } : {},
      address ? { address: { contains: address, mode: 'insensitive' } } : {},
    ],
  }
  const stores = await prisma.store.findMany({
    where,
    orderBy: [{ [sort]: order === 'desc' ? 'desc' : 'asc' }],
    include: { ratings: true, owner: true },
  })
  const response = stores.map(s => {
    const avg = s.ratings.length ? s.ratings.reduce((a, r) => a + r.stars, 0) / s.ratings.length : 0
    return {
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      ownerName: s.owner?.name || null,
      rating: Number(avg.toFixed(2)),
    }
  })
  res.json(response)
})

// List users with filters and sorting
router.get('/users', async (req, res) => {
  const { name, email, address, role, sort = 'name', order = 'asc' } = req.query
  const where = {
    AND: [
      name ? { name: { contains: name, mode: 'insensitive' } } : {},
      email ? { email: { contains: email, mode: 'insensitive' } } : {},
      address ? { address: { contains: address, mode: 'insensitive' } } : {},
      role ? { role } : {},
    ],
  }
  const users = await prisma.user.findMany({
    where,
    orderBy: [{ [sort]: order === 'desc' ? 'desc' : 'asc' }],
  })
  res.json(users.map(u => ({ id: u.id, name: u.name, email: u.email, address: u.address, role: u.role })))
})

// User details (if owner, show average rating)
router.get('/users/:id', async (req, res) => {
  const id = Number(req.params.id)
  const user = await prisma.user.findUnique({ where: { id }, include: { stores: { include: { ratings: true } } } })
  if (!user) return res.status(404).json({ error: 'User not found' })
  let ownerAverage = null
  if (user.role === 'OWNER' && user.stores.length) {
    const allRatings = user.stores.flatMap(s => s.ratings)
    const avg = allRatings.length ? allRatings.reduce((a, r) => a + r.stars, 0) / allRatings.length : 0
    ownerAverage = Number(avg.toFixed(2))
  }
  res.json({ id: user.id, name: user.name, email: user.email, address: user.address, role: user.role, ownerAverage })
})

export default router