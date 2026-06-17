import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { getDatabase } from './database.js'
import { seedDatabase } from './seed.js'
import dashboardRoutes from './routes/dashboard.js'
import inboundRoutes from './routes/inbound.js'
import inventoryRoutes from './routes/inventory.js'
import coldchainRoutes from './routes/coldchain.js'
import outboundRoutes from './routes/outbound.js'
import procurementRoutes from './routes/procurement.js'
import stocktakeRoutes from './routes/stocktake.js'
import traceRoutes from './routes/trace.js'
import analyticsRoutes from './routes/analytics.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

let dbInitialized = false

app.use(async (req: Request, res: Response, next: NextFunction) => {
  if (!dbInitialized) {
    await getDatabase()
    await seedDatabase()
    dbInitialized = true
  }
  next()
})

app.use('/api/dashboard', dashboardRoutes)
app.use('/api/inbound', inboundRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/cold-chain', coldchainRoutes)
app.use('/api/outbound', outboundRoutes)
app.use('/api/procurement', procurementRoutes)
app.use('/api/stocktake', stocktakeRoutes)
app.use('/api/trace', traceRoutes)
app.use('/api/analytics', analyticsRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
