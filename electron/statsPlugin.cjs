// Vite plugin, development only: serves real stats at /__stats on your dev server.
// Keep it in the same folder as systemStats.cjs.
const { getStats } = require('./systemStats.cjs')

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/
const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1']

module.exports = function statsPlugin() {
  return {
    name: 'system-stats',
    apply: 'serve', // never part of a production build
    configureServer(server) {
      server.middlewares.use('/__stats', async (req, res) => {
        // Only your own machine may read this, even if the dev server is on the network
        if (!LOCAL_HOST.test(req.headers.host) || !LOOPBACK.includes(req.socket.remoteAddress)) {
          res.statusCode = 403
          return res.end()
        }
        try {
          const body = JSON.stringify(await getStats())
          res.setHeader('Content-Type', 'application/json')
          res.end(body)
        } catch (e) {
          res.statusCode = 500
          res.end(e.message)
        }
      })
    }
  }
}
