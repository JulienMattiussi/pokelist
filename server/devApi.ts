import { loadEnv, type Plugin } from 'vite'

/** Serves api/ in development, as Vercel does once deployed. */
export function devApi(): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      // Only for this process: nothing without VITE_ reaches the browser.
      const env = loadEnv(server.config.mode, server.config.root, ['GOOGLE_', 'SESSION_'])
      Object.assign(process.env, env)

      server.middlewares.use(async (req, res, next) => {
        const path = /^(\/api\/[a-z]+\/[a-z]+)(?:\?|$)/.exec(req.url ?? '')?.[1]
        if (!path) return next()
        try {
          const handlers = await server.ssrLoadModule(`${path}.ts`)
          const handler = handlers[req.method ?? 'GET'] as
            ((request: Request) => Response | Promise<Response>) | undefined
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const response = await handler(
            new Request(`http://${req.headers.host}${req.url}`, {
              method: req.method,
              headers: { cookie: req.headers.cookie ?? '' },
            }),
          )
          res.statusCode = response.status
          response.headers.forEach((value, name) => {
            if (name !== 'set-cookie') res.setHeader(name, value)
          })
          res.setHeader('set-cookie', response.headers.getSetCookie())
          res.end(await response.text())
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
