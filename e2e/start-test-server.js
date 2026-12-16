/*
 * Mock API for the end-to-end tests.
 * Same setup as `npm run start-server` (routes + middlewares), but:
 *  - it works on a temporary copy of db.json: tests never modify the real seed
 *  - POST /__reset restores the seed, so each test starts from the same data
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const jsonServer = require('json-server')

const PORT = Number(process.env.API_PORT) || 3006
const SERVER_DIR = path.join(__dirname, '..', 'src', 'server')
const seed = fs.readFileSync(path.join(SERVER_DIR, 'db.json'), 'utf-8')
const dbFile = path.join(os.tmpdir(), `lbc-e2e-db-${process.pid}.json`)

fs.writeFileSync(dbFile, seed)
process.env.DB_FILE = dbFile // read by the conversations middleware

const server = jsonServer.create()
const router = jsonServer.router(dbFile)

server.use(jsonServer.defaults({ logger: false }))
server.post('/__reset', (_req, res) => {
  router.db.setState(JSON.parse(seed)).write()
  res.sendStatus(204)
})
server.use(jsonServer.rewriter(require(path.join(SERVER_DIR, 'routes.json'))))
server.use(require(path.join(SERVER_DIR, 'middleware', 'chaos.js')))
server.use(require(path.join(SERVER_DIR, 'middleware', 'conversations.js')))
server.use(router)

const httpServer = server.listen(PORT, () => console.log(`e2e API on http://localhost:${PORT}`))

const cleanup = () => {
  httpServer.close()
  fs.rmSync(dbFile, { force: true })
  process.exit(0)
}
process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)
