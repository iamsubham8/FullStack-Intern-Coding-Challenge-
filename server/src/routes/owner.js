import express from 'express'
import { prisma } from '../prisma.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()
router.use(requireAuth)
router.use(requireRole('OWNER'))

// Raters and average rating for owner stores
router.get('/ratings', async (req, res) => {
  const stores = await prisma.store.findMany({ where: { ownerId: req.user.id }, include: { ratings: { include: { user: true } } } })
  const raters = []
  let total = 0
  let count = 0
  for (const s of stores) {
    for (const r of s.ratings) {
      raters.push({ storeId: s.id, storeName: s.name, userName: r.user.name, userEmail: r.user.email, stars: r.stars })
      total += r.stars
      count += 1
    }
  }
  const average = count ? Number((total / count).toFixed(2)) : 0
  res.json({ average, raters })
})

export default router