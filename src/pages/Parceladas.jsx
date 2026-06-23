import React, { useEffect, useState } from 'react'
import { api } from '../api'

const fmt = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`

export default function Parceladas() {
  const [compras, setCompras] = useState([])
  const [pessoas, setPessoas] = useState([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState({ descricao: '', valor_total: '', num_parcelas: '', participantes: [] })

  const carregar = () => {
    api.get('/parceladas').then(setCompras)
    api.get('/pessoas').then(setPessoas)
  }
  useEffect(() => { carregar() }, [])

  const criar = async () => {
    if (!form.descricao || !form.valor_total || !form.num_parcelas || form.participantes.length === 0)
      return alert('Preencha todos os campos')
    await api.post('/parceladas', { ...form, valor_total: parseFloat(form.valor_total), num_parcelas: parseInt(form.num_parcelas) })
    setForm({ descricao: '', valor_total: '', num_parcelas: '', participantes: [] })
    setMostrarForm(false)
    carregar()
  }

  const toggleParcela = async (compra_id, pessoa_id, numero_parcela, jaPago) => {
    if (jaPago) {
      await api.delete(`/parceladas/${compra_id}/pagar`, { pessoa_id, numero_parcela })
    } else {
      await api.post(`/parceladas/${compra_id}/pagar`, { pessoa_id, numero_parcela })
    }
    carregar()
  }

  const remover = async (id) => {
    if (!confirm('Remover esta compra parcelada?')) return
    await api.delete(`/parceladas/${id}`)
    carregar()
  }

  const toggleParticipante = (id) => {
    setForm(f => ({
      ...f,
      participantes: f.participantes.includes(id) ? f.participantes.filter(x => x !== id) : [...f.participantes, id]
    }))
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-white">💳 Compras Parceladas</h2>
        <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium">
          + Nova
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-gray-800 rounded-xl p-4 space-y-3 border border-purple-800">
          <h3 className="font-semibold text-purple-300">Nova Compra Parcelada</h3>
          <input value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))}
            placeholder="Descrição (ex: Churrasqueira)" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500" />
          <div className="flex gap-2">
            <input type="number" value={form.valor_total} onChange={e => setForm(f => ({ ...f, valor_total: e.target.value }))}
              placeholder="Valor total R$" className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500" />
            <input type="number" value={form.num_parcelas} onChange={e => setForm(f => ({ ...f, num_parcelas: e.target.value }))}
              placeholder="Parcelas" className="w-24 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500" />
          </div>
          <div>
            <p className="text-sm text-gray-400 mb-2">Dividir entre:</p>
            <div className="flex flex-wrap gap-2">
              {pessoas.map(p => (
                <button key={p.id} onClick={() => toggleParticipante(p.id)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${form.participantes.includes(p.id) ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300'}`}>
                  {p.nome}
                </button>
              ))}
            </div>
          </div>
          {form.valor_total && form.num_parcelas && form.participantes.length > 0 && (
            <p className="text-sm text-green-400">
              Cada um paga {fmt(parseFloat(form.valor_total) / parseInt(form.num_parcelas) / form.participantes.length)} / parcela
            </p>
          )}
          <div className="flex gap-2">
            <button onClick={criar} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium">Criar</button>
            <button onClick={() => setMostrarForm(false)} className="px-4 bg-gray-700 text-gray-300 rounded-lg">Cancelar</button>
          </div>
        </div>
      )}

      {compras.length === 0 && !mostrarForm && (
        <p className="text-gray-500 text-center py-8">Nenhuma compra parcelada ainda.</p>
      )}

      {compras.map(c => {
        const numPart = c.participantes.length || 1
        const valorParcela = c.valor_total / c.num_parcelas
        const valorPorPessoa = valorParcela / numPart

        return (
          <div key={c.id} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
            <div className="flex justify-between items-start px-4 py-3">
              <div>
                <p className="font-bold text-white">{c.descricao}</p>
                <p className="text-xs text-gray-400">
                  {fmt(c.valor_total)} em {c.num_parcelas}x · {fmt(valorParcela)}/mês
                </p>
                <p className="text-xs text-purple-400">{fmt(valorPorPessoa)}/pessoa/parcela</p>
              </div>
              <button onClick={() => remover(c.id)} className="text-red-400 hover:text-red-300 text-sm">🗑</button>
            </div>

            <div className="border-t border-gray-700 px-4 py-3 space-y-3">
              {c.participantes.map(p => {
                const pagas = c.parcelas_pagas.filter(pp => pp.pessoa_id === p.id).map(pp => pp.numero_parcela)
                const pendentes = c.num_parcelas - pagas.length

                return (
                  <div key={p.id}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-white">{p.nome}</span>
                      <span className={`text-xs ${pendentes > 0 ? 'text-red-400' : 'text-green-400'}`}>
                        {pendentes > 0 ? `${pendentes} parcela(s) em aberto` : '✓ Quite'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {Array.from({ length: c.num_parcelas }, (_, i) => i + 1).map(n => {
                        const pago = pagas.includes(n)
                        return (
                          <button key={n} onClick={() => toggleParcela(c.id, p.id, n, pago)}
                            className={`w-8 h-8 rounded text-xs font-bold transition-colors ${pago ? 'bg-green-700 text-green-200' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}>
                            {n}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
