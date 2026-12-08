import { readdirSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const uiComponentCount = readdirSync(path.resolve(__dirname, './src/components/ui')).filter(
  (f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx')
).length

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function kinvoicingProxyPlugin(env: Record<string, string>): Plugin {
  const baseUrl = (env.KINVOICING_URL || '').replace(/\/+$/, '')
  const email = env.KINVOICING_EMAIL || ''
  const password = env.KINVOICING_PASSWORD || ''
  const empresaId = env.KINVOICING_EMPRESA_ID || '1'

  let sesion: { token: string; expira: number } | null = null
  let entrando: Promise<{ token: string; expira: number }> | null = null

  async function entrar(): Promise<{ token: string; expira: number }> {
    const r = await fetch(`${baseUrl}/api/sesion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const cuerpo = (await r.json().catch(() => null)) as { token?: string; expiraEn?: string; error?: string } | null
    if (!r.ok || !cuerpo?.token) {
      throw new Error(cuerpo?.error || `Error de sesión K-Invoicing (HTTP ${r.status})`)
    }
    const expira = cuerpo.expiraEn ? Date.parse(cuerpo.expiraEn) - 5 * 60_000 : Date.now() + 60 * 60_000
    return { token: cuerpo.token, expira }
  }

  async function getToken(forzar = false): Promise<string> {
    if (!forzar && sesion && sesion.expira > Date.now()) return sesion.token
    if (!entrando) {
      entrando = entrar().finally(() => {
        entrando = null
      })
    }
    sesion = await entrando
    return sesion.token
  }

  async function pedirKi(ruta: string, init: RequestInit = {}): Promise<Response> {
    const run = async (tok: string) =>
      fetch(`${baseUrl}${ruta}`, {
        ...init,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${tok}`,
          ...(init.headers as Record<string, string> | undefined),
        },
      })
    let r = await run(await getToken())
    if (r.status === 401) {
      r = await run(await getToken(true))
    }
    return r
  }

  function attachMiddleware(middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void }) {
    middlewares.use(async (req, res, next) => {
      const url = (req.url || '').split('?')[0]

      // Pasarela: reenvía tal cual a la URL de K-Invoicing que el navegador guardó
      // (con su propia API key), para esquivar CORS cuando se corre Nexo en local.
      if (url.startsWith('/api/ki-pasarela/')) {
        const destino = String(req.headers['x-ki-destino'] || '').replace(/\/+$/, '')
        if (!/^https?:\/\/[^/]+$/.test(destino)) {
          sendJson(res, 400, { error: 'X-KI-Destino debe ser la URL base de K-Invoicing' })
          return
        }
        try {
          const headers: Record<string, string> = {}
          for (const h of ['authorization', 'content-type', 'accept', 'idempotency-key']) {
            const v = req.headers[h]
            if (typeof v === 'string' && v) headers[h] = v
          }
          const metodo = req.method || 'GET'
          const r = await fetch(`${destino}${(req.url || '').slice('/api/ki-pasarela'.length)}`, {
            method: metodo,
            headers,
            body: metodo === 'GET' || metodo === 'HEAD' ? undefined : await readBody(req),
          })
          const buf = Buffer.from(await r.arrayBuffer())
          res.statusCode = r.status
          res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json')
          res.setHeader('X-KI-Pasarela', '1')
          res.setHeader('Cache-Control', 'no-store')
          res.end(buf)
        } catch (err) {
          res.setHeader('X-KI-Pasarela', '1')
          sendJson(res, 502, { error: `Pasarela: ${(err as Error).message}` })
        }
        return
      }

      if (!url.startsWith('/api/ki/')) {
        next()
        return
      }

      if (!baseUrl || !email || !password) {
        sendJson(res, 200, { conectado: false, error: 'Falta configurar KINVOICING_URL / credenciales en .env.local' })
        return
      }

      try {
        if (req.method === 'GET' && url === '/api/ki/estado') {
          const r = await pedirKi(`/api/dte/empresas/${empresaId}/estado`)
          const datos = await r.json().catch(() => null)
          if (!r.ok) {
            sendJson(res, 200, { conectado: false, url: baseUrl, error: `HTTP ${r.status}` })
            return
          }
          sendJson(res, 200, { conectado: true, url: baseUrl, estado: datos })
          return
        }

        if (req.method === 'POST' && url === '/api/ki/validar') {
          const body = await readBody(req)
          const r = await pedirKi(`/api/dte/empresas/${empresaId}/documentos/validar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
          })
          const text = await r.text()
          res.statusCode = r.status
          res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json')
          res.end(text)
          return
        }

        if (req.method === 'POST' && url === '/api/ki/emitir') {
          const body = await readBody(req)
          const parsedBody = (() => {
            try {
              return JSON.parse(body) as { receptorEmail?: string; entregarAlReceptor?: boolean }
            } catch {
              return {}
            }
          })()
          const idem = req.headers['idempotency-key']
          const headers: Record<string, string> = { 'Content-Type': 'application/json' }
          if (typeof idem === 'string' && idem) headers['Idempotency-Key'] = idem
          const r = await pedirKi(`/api/dte/empresas/${empresaId}/documentos`, {
            method: 'POST',
            headers,
            body,
          })
          const text = await r.text()

          // En certificación el piloto bloquea el envío automático sin destinatario explícito;
          // si el ERP mandó receptorEmail, pedimos la entrega explícita apenas el documento quede emitido.
          if (r.ok && parsedBody.receptorEmail) {
            try {
              const respJson = JSON.parse(text) as { documento?: { id?: number } }
              const docId = respJson.documento?.id
              const destinatario = parsedBody.receptorEmail.trim()
              if (docId && destinatario) {
                void (async () => {
                  for (let i = 0; i < 15; i++) {
                    const st = await pedirKi(`/api/dte/empresas/${empresaId}/documentos/${docId}`)
                    const d = (await st.json().catch(() => null)) as { documento?: { estado?: string }; estado?: string } | null
                    const estado = d?.documento?.estado ?? d?.estado
                    if (estado && ['issued', 'sent', 'accepted', 'accepted_with_reparos'].includes(estado)) {
                      await pedirKi(`/api/dte/empresas/${empresaId}/documentos/${docId}/intercambio/entregas`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ destinatario }),
                      })
                      return
                    }
                    await new Promise((resolve) => setTimeout(resolve, 1500))
                  }
                })().catch((e) => console.error('[kinvoicing-proxy] error enviando correo:', e))
              }
            } catch {
              // ignore JSON parse issues
            }
          }

          res.statusCode = r.status
          res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json')
          res.end(text)
          return
        }

        const docMatch = url.match(/^\/api\/ki\/documentos\/(\d+)$/)
        if (req.method === 'GET' && docMatch) {
          const r = await pedirKi(`/api/dte/empresas/${empresaId}/documentos/${docMatch[1]}`)
          const text = await r.text()
          res.statusCode = r.status
          res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json')
          res.end(text)
          return
        }

        const pdfMatch = url.match(/^\/api\/ki\/pdf\/(\d+)$/)
        if (req.method === 'GET' && pdfMatch) {
          const r = await pedirKi(`/api/dte/empresas/${empresaId}/documentos/${pdfMatch[1]}/pdf`, {
            headers: { Accept: 'application/pdf' },
          })
          const buf = Buffer.from(await r.arrayBuffer())
          res.statusCode = r.status
          res.setHeader('Content-Type', r.headers.get('content-type') || 'application/pdf')
          res.end(buf)
          return
        }

        sendJson(res, 404, { error: 'Ruta /api/ki no encontrada' })
      } catch (err) {
        sendJson(res, 502, { conectado: false, url: baseUrl, error: (err as Error).message })
      }
    })
  }

  return {
    name: 'kinvoicing-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, '')
  return {
    base: './',
    plugins: [react(), tailwindcss(), kinvoicingProxyPlugin(env)],
    define: {
      __UI_COMPONENT_COUNT__: JSON.stringify(uiComponentCount),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    esbuild: {
      legalComments: 'none',
      drop: ['debugger'],
    },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
      modulePreload: { polyfill: false },
    },
  }
})
