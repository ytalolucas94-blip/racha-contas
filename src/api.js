const BASE = '/api'

export const api = {
  get: (path) => fetch(`${BASE}${path}`).then(r => r.json()),
  post: (path, data) => fetch(`${BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
  patch: (path) => fetch(`${BASE}${path}`, { method: 'PATCH' }).then(r => r.json()),
  delete: (path, data) => fetch(`${BASE}${path}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined }).then(r => r.json()),
}
