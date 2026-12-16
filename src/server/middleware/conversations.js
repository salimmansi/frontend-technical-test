const fs = require('fs')
const path = require('path')

const DB_PATH = path.join(__dirname, '..', 'db.json')

// Read the database on every request instead of `require`-ing it once at
// startup: `require` caches the file, so conversations created with
// POST /conversations/:userId never showed up in GET /conversations/:userId.
const readDb = () => {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'))
  } catch (error) {
    return null
  }
}

// Need this middleware to catch some requests
// and return both conversations where userId is sender or recipient
module.exports = (req, res, next) => {
  if (/conversations/.test(req.url) && req.method === 'GET') {
    const userId = req.query?.senderId
    const db = readDb()

    if (!db) {
      res.status(503).json({ error: 'Database unavailable' })
      return
    }

    const result = (db.conversations ?? []).filter(
      conv => conv.senderId == userId || conv.recipientId == userId
    )

    res.status(200).json(result)
    return
  }

  next()
}
