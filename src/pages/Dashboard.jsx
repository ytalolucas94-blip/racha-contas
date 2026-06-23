import React, { useEffect, useState } from 'react'
import { api } from '../api'

const fmt = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`

export default function Dashboard() {
  const [dados, setDados] = useState([])

  const carregar = () => api.get('/dashboard').then(setDados)
  useEffect(() => { carregar() }, [])

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">📊 Resumo Geral</h2>

      {dados.length === 0 && (
        <p className="text-gray-500 text-center py-8">Cadastre amigos e adicione gastos para ver o resumo.</p>
      )}

      {dados.map(p => (
        <div key={p.id} className={`rounded-xl p-4 border ${p.total_geral > 0 ? 'bg-gray-800 border-purple-800' : 'bg-gray-900 border-gray-800'}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-white text-lg">{p.nome}</span>
            <span className={`font-bold text-lg ${p.total_geral > 0 ? 'text-red-400' : 'text-green-400'}`}>
              {p.total_geral > 0 ? fmt(p.total_geral) : '✓ Quite'}
            </span>
          </div>
          {p.total_geral > 0 && (
            <div className="flex gap-4 text-sm text-gray-400">
              {p.total_eventos > 0 && <span>Eventos: {fmt(p.total_eventos)}</span>}
              {p.total_parcelas > 0 && <span>Parcelas: {fmt(p.total_parcelas)}</span>}
            </div>
          )}
        </div>
      ))}

      {dados.length > 0 && (
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-4">
          <div className="flex justify-between">
            <span className="text-gray-400">Total a receber</span>
            <span className="text-green-400 font-bold">
              {fmt(dados.reduce((s, p) => s + p.total_geral, 0))}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
