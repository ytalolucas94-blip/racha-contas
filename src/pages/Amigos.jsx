import React, { useEffect, useState } from 'react'
import { api } from '../api'

export default function Amigos() {
  const [pessoas, setPessoas] = useState([])
  const [nome, setNome] = useState('')

  const carregar = () => api.get('/pessoas').then(setPessoas)
  useEffect(() => { carregar() }, [])

  const adicionar = async () => {
    if (!nome.trim()) return
    await api.post('/pessoas', { nome: nome.trim() })
    setNome('')
    carregar()
  }

  const remover = async (id) => {
    if (!confirm('Remover amigo?')) return
    await api.delete(`/pessoas/${id}`)
    carregar()
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">👥 Amigos</h2>

      <div className="flex gap-2">
        <input
          value={nome}
          onChange={e => setNome(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && adicionar()}
          placeholder="Nome do amigo"
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
        />
        <button
          onClick={adicionar}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          Adicionar
        </button>
      </div>

      <div className="space-y-2">
        {pessoas.length === 0 && (
          <p className="text-gray-500 text-center py-8">Nenhum amigo cadastrado ainda.</p>
        )}
        {pessoas.map(p => (
          <div key={p.id} className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-3">
            <span className="text-white font-medium">{p.nome}</span>
            <button onClick={() => remover(p.id)} className="text-red-400 hover:text-red-300 text-sm">Remover</button>
          </div>
        ))}
      </div>
    </div>
  )
}
