import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../prisma.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function validatePassword(password) {
  // 8-16 chars, at least one uppercase and one special char
  return /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,16}$/.test(password)
}

router.post('/signup', async (req, res) => {
  const { name, email, address, password } = req.body
  if (!name || name.length < 20 || name.length > 60) {
    return res.status(400).json({ error: 'Name must be 20-60 chars' })
  }
  if (!address || address.length > 400) {
    return res.status(400).json({ error: 'Address max 400 chars' })
  }
  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'Invalid email' })
  }
  if (!validatePassword(password)) {
    return res.status(400).json({ error: 'Weak password requirements not met' })
  }
  try {
    const exists = await prisma.user.findUnique({ where: { email } })
    if (exists) return res.status(409).json({ error: 'Email already registered' })
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({ data: { name, email, address, passwordHash, role: 'USER' } })
    return res.json({ id: user.id })
  } catch (err) {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  try {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return res.status(401).json({ error: 'Invalid credentials' })
    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
    return res.json({ token, role: user.role, name: user.name })
  } catch (err) {
    return res.status(500).json({ error: 'Server error' })
  }
})

// Secure change password: require auth and use req.user.id
router.post('/change-password', requireAuth, async (req, res) => {
  const { oldPassword, newPassword } = req.body
  if (!validatePassword(newPassword)) {
    return res.status(400).json({ error: 'Weak password requirements not met' })
  }
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    if (!user) return res.status(404).json({ error: 'User not found' })
    const ok = await bcrypt.compare(oldPassword, user.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
    const passwordHash = await bcrypt.hash(newPassword, 10)
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash } })
    return res.json({ success: true })
  } catch (err) {
    return res.status(500).json({ error: 'Server error' })
  }
})

export default router