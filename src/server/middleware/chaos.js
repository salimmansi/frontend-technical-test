// Simulates a "shaky infrastructure" so the frontend error handling can be demoed.
//
//   FAILURE_RATE=0.3 npm run start-server   -> ~30% of requests answer 503
//   LATENCY_MS=1500  npm run start-server   -> every request is delayed by 1.5s
//
// Both default to 0, so the server behaves exactly as before when unset.
const failureRate = Math.min(Math.max(Number(process.env.FAILURE_RATE) || 0, 0), 1)
const latencyMs = Math.max(Number(process.env.LATENCY_MS) || 0, 0)

module.exports = (req, res, next) => {
  const respond = () => {
    if (failureRate > 0 && Math.random() < failureRate) {
      res.status(503).json({ error: 'Service unavailable (simulated)' })
      return
    }
    next()
  }

  if (latencyMs > 0) {
    setTimeout(respond, latencyMs)
  } else {
    respond()
  }
}
