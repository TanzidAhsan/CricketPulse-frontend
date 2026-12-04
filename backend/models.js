import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true },
)

const battingEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    dismissal: { type: String, default: '' },
    runs: { type: Number, min: 0, default: 0 },
    balls: { type: Number, min: 0, default: 0 },
    fours: { type: Number, min: 0, default: 0 },
    sixes: { type: Number, min: 0, default: 0 },
  },
  { _id: false },
)

const bowlingEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    overs: { type: String, required: true },
    maidens: { type: Number, min: 0, default: 0 },
    runs: { type: Number, min: 0, default: 0 },
    wickets: { type: Number, min: 0, default: 0 },
  },
  { _id: false },
)

const inningsSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    total: { type: String, required: true },
    overs: { type: String, required: true },
    batting: { type: [battingEntrySchema], default: [] },
    bowling: { type: [bowlingEntrySchema], default: [] },
  },
  { _id: false },
)

const matchSchema = new mongoose.Schema(
  {
    homeTeam: { type: String, required: true, trim: true },
    awayTeam: { type: String, required: true, trim: true },
    tournament: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    format: { type: String, enum: ['T20', 'T20I', 'ODI', 'Test'], required: true },
    status: { type: String, enum: ['Upcoming', 'Live', 'Completed'], default: 'Upcoming' },
    homeScore: { type: String, default: '' },
    awayScore: { type: String, default: '' },
    overs: { type: String, default: '' },
    awayOvers: { type: String, default: '' },
    result: { type: String, default: '' },
    matchNote: { type: String, default: '' },
    scorecard: { type: [inningsSchema], default: [] },
  },
  { timestamps: true },
)

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, unique: true, uppercase: true },
    region: { type: String, default: '' },
    played: { type: Number, default: 0, min: 0 },
    won: { type: Number, default: 0, min: 0 },
    points: { type: Number, default: 0, min: 0 },
    form: [{ type: String, enum: ['W', 'L', 'N'] }],
  },
  { timestamps: true },
)

const playerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    team: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    role: { type: String, enum: ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper'], required: true },
    runs: { type: Number, default: 0, min: 0 },
    average: { type: String, default: '0.00' },
    strikeRate: { type: String, default: '0.0' },
    form: [{ type: String }],
  },
  { timestamps: true },
)

export const User = mongoose.model('User', userSchema)
export const Match = mongoose.model('Match', matchSchema)
export const Team = mongoose.model('Team', teamSchema)
export const Player = mongoose.model('Player', playerSchema)
