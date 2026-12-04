import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import { Match, Player, Team } from './models.js'

const app = express()
const port = Number(process.env.PORT) || 4000

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  }),
)
app.use(express.json({ limit: '100kb' }))

function requireAdminKey(request, response, next) {
  const configuredKey = process.env.ADMIN_API_KEY
  const providedKey = request.get('x-admin-key')
  if (!configuredKey) {
    return response.status(503).json({ message: 'Admin updates are not configured on this server.' })
  }
  if (!providedKey || providedKey !== configuredKey) {
    return response.status(401).json({ message: 'A valid admin access key is required.' })
  }
  return next()
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
})

app.get('/api/matches', async (_request, response, next) => {
  try {
    const matches = await Match.find().sort({ date: 1, time: 1 }).lean()
    response.json(matches.map((match) => ({ ...match, id: match._id.toString() })))
  } catch (error) {
    next(error)
  }
})

app.post('/api/matches', requireAdminKey, async (request, response, next) => {
  try {
    const match = await Match.create(request.body)
    response.status(201).json({ ...match.toObject(), id: match._id.toString() })
  } catch (error) {
    next(error)
  }
})

app.patch('/api/matches/:id', requireAdminKey, async (request, response, next) => {
  try {
    const match = await Match.findByIdAndUpdate(
      request.params.id,
      { $set: request.body },
      { new: true, runValidators: true },
    ).lean()
    if (!match) return response.status(404).json({ message: 'Match not found.' })
    return response.json({ ...match, id: match._id.toString() })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/teams', async (_request, response, next) => {
  try {
    response.json(await Team.find().sort({ points: -1 }).lean())
  } catch (error) {
    next(error)
  }
})

app.get('/api/players', async (_request, response, next) => {
  try {
    response.json(await Player.find().sort({ runs: -1 }).lean())
  } catch (error) {
    next(error)
  }
})

app.use((error, _request, response, _next) => {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ message: error.message })
  }
  console.error(error)
  return response.status(500).json({ message: 'An unexpected server error occurred.' })
})

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required. Copy backend/.env.example to backend/.env and configure it.')
  }
  await mongoose.connect(process.env.MONGODB_URI)
  app.listen(port, () => {
    console.log(`CricketPulse API listening on http://localhost:${port}`)
  })
}

start().catch((error) => {
  console.error('Could not start CricketPulse API:', error.message)
  process.exitCode = 1
})
