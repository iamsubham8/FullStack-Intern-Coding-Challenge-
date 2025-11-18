import express from 'express'
import { prisma } from '../prisma.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// List stores with search and sorting
router.get('/', requireAuth, async (req, res) => {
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
    include: {
      ratings: true,
      owner: true,
    },
  })

  // Compute overall rating and shape response
  const response = stores.map((s) => {
    const avg = s.ratings.length
      ? s.ratings.reduce((acc, r) => acc + r.stars, 0) / s.ratings.length
      : 0
    const userRating = s.ratings.find((r) => r.userId === req.user.id)?.stars || null
    return {
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      ownerName: s.owner?.name || null,
      averageRating: Number(avg.toFixed(2)),
      userRating,
      ratingsCount: s.ratings.length,
    }
  })
  res.json(response)
})

// Submit or update a rating 1..5
router.post('/:id/rate', requireAuth, async (req, res) => {
  const storeId = Number(req.params.id)
  const { stars } = req.body
  const value = Number(stars)
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return res.status(400).json({ error: 'Rating must be integer 1..5' })
  }
  try {
    // Ensure store exists
    const store = await prisma.store.findUnique({ where: { id: storeId } })
    if (!store) return res.status(404).json({ error: 'Store not found' })

    const existing = await prisma.rating.findUnique({ where: { userId_storeId: { userId: req.user.id, storeId } } })
    const rating = existing
      ? await prisma.rating.update({
          where: { id: existing.id },
          data: { stars: value },
        })
      : await prisma.rating.create({
          data: { userId: req.user.id, storeId, stars: value },
        })
    res.json({ success: true, stars: rating.stars })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

export default router