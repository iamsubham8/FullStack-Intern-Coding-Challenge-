import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'
dotenv.config()



import authRoutes from './routes/auth.js'
import storeRoutes from './routes/stores.js'
import adminRoutes from './routes/admin.js'
import ownerRoutes from './routes/owner.js'

const app = express()
app.use(cors({ origin: 'http://localhost:5173', credentials: true }))
app.use(express.json())
app.use(helmet())
app.use(morgan('dev'))

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/stores', storeRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/owner', ownerRoutes)

const port = Number(process.env.PORT || 4000)
app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`)
})