import React, { useEffect, useState } from 'react'
import { api } from '../api'

const fmt = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`

export default function Eventos() {
  const [eventos, setEventos] = useState([])
  const [pessoas, setPessoas] = useState([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [eventoAberto, setEventoAberto] = useState(null)
  const [formEvento, setFormEvento] = useState({ nome: '', data: '', participantes: [] })
  const [formGasto, setFormGasto] = useState({ descricao: '', valor_total: '', participantes: [] })

  const carregar = () => {
    api.get('/eventos').then(setEventos)
    api.get('/pessoas').then(setPessoas)
  }
  useEffect(() => { carregar() }, [])

  const criarEvento = async () => {
    if (!formEvento.nome || formEvento.participantes.length === 0) return alert('Preencha nome e selecione participantes')
    await api.post('/eventos', formEvento)
    setFormEvento({ nome: '', data: '', participantes: [] })
    setMostrarForm(false)
    carregar()
  }

  const adicionarGasto = async (evento_id) => {
    if (!formGasto.descricao || !formGasto.valor_total || formGasto.participantes.length === 0)
      return alert('Preencha todos os campos')
    await api.post('/gastos', { ...formGasto, valor_total: parseFloat(formGasto.valor_total), evento_id })
    setFormGasto({ descricao: '', valor_total: '', participantes: [] })
    carregar()
  }

  const marcarPago = async (gp_id, pago) => {
    await api.patch(`/gastos/participantes/${gp_id}/${pago ? 'estornar' : 'pagar'}`)
    carregar()
  }

  const toggleParticipante = (id, lista, setLista) => {
    setLista(l => l.includes(id) ? l.filter(x => x !== id) : [...l, id])
  }

  const removerEvento = async (id) => {
    if (!confirm('Remover evento e todos os gastos?')) return
    await api.delete(`/eventos/${id}`)
    if (eventoAberto === id) setEventoAberto(null)
    carregar()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-white">🎉 Eventos</h2>
        <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium">
          + Novo
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-gray-800 rounded-xl p-4 space-y-3 border border-purple-800">
          <h3 className="font-semibold text-purple-300">Novo Evento</h3>
          <input value={formEvento.nome} onChange={e => setFormEvento(f => ({ ...f, nome: e.target.value }))}
            placeholder="Nome do evento" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500" />
          <input type="date" value={formEvento.data} onChange={e => setFormEvento(f => ({ ...f, data: e.target.value }))}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-purple-500" />
          <div>
            <p className="text-sm text-gray-400 mb-2">Participantes:</p>
            <div className="flex flex-wrap gap-2">
              {pessoas.map(p => (
                <button key={p.id} onClick={() => toggleParticipante(p.id, formEvento.participantes, (fn) => setFormEvento(f => ({ ...f, participantes: fn(f.participantes) })))}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${formEvento.participantes.includes(p.id) ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300'}`}>
                  {p.nome}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={criarEvento} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium">Criar</button>
            <button onClick={() => setMostrarForm(false)} className="px-4 bg-gray-700 text-gray-300 rounded-lg">Cancelar</button>
          </div>
        </div>
      )}

      {eventos.length === 0 && !mostrarForm && (
        <p className="text-gray-500 text-center py-8">Nenhum evento ainda. Crie o primeiro!</p>
      )}

      {eventos.map(ev => {
        const aberto = eventoAberto === ev.id
        const totalGasto = ev.gastos.reduce((s, g) => s + g.valor_total, 0)

        return (
          <div key={ev.id} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 cursor-pointer" onClick={() => setEventoAberto(aberto ? null : ev.id)}>
              <div>
                <p className="font-bold text-white">{ev.nome}</p>
                <p className="text-xs text-gray-400">{ev.data || 'Sem data'} · {ev.participantes.length} pessoas · {fmt(totalGasto)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); removerEvento(ev.id) }} className="text-red-400 text-xs hover:text-red-300">🗑</button>
                <span className="text-gray-400">{aberto ? '▲' : '▼'}</span>
              </div>
            </div>

            {aberto && (
              <div className="border-t border-gray-700 p-4 space-y-4">
                {/* Gastos existentes */}
                {ev.gastos.map(g => (
                  <div key={g.id} className="bg-gray-900 rounded-lg p-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium text-white">{g.descricao}</span>
                      <span className="text-purple-400 font-bold">{fmt(g.valor_total)}</span>
                    </div>
                    <div className="space-y-1">
                      {g.participantes.map(gp => (
                        <div key={gp.id} className="flex items-center justify-between text-sm">
                          <span className={gp.pago ? 'text-green-400 line-through' : 'text-gray-300'}>{gp.nome}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400">{fmt(gp.valor_devido)}</span>
                            <button onClick={() => marcarPago(gp.id, gp.pago)}
                              className={`text-xs px-2 py-0.5 rounded-full transition-colors ${gp.pago ? 'bg-green-900 text-green-400' : 'bg-gray-700 text-gray-400 hover:bg-green-900 hover:text-green-400'}`}>
                              {gp.pago ? '✓ Pago' : 'Pagar'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Form novo gasto */}
                <div className="bg-gray-900 rounded-lg p-3 space-y-2 border border-dashed border-gray-600">
                  <p className="text-sm text-gray-400 font-medium">+ Adicionar gasto</p>
                  <input value={formGasto.descricao} onChange={e => setFormGasto(f => ({ ...f, descricao: e.target.value }))}
                    placeholder="Descrição" className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-purple-500" />
                  <input type="number" value={formGasto.valor_total} onChange={e => setFormGasto(f => ({ ...f, valor_total: e.target.value }))}
                    placeholder="Valor R$" className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-purple-500" />
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Quem participa deste gasto:</p>
                    <div className="flex flex-wrap gap-1">
                      {ev.participantes.map(p => (
                        <button key={p.id} onClick={() => toggleParticipante(p.id, formGasto.participantes, (fn) => setFormGasto(f => ({ ...f, participantes: fn(f.participantes) })))}
                          className={`px-2 py-0.5 rounded-full text-xs transition-colors ${formGasto.participantes.includes(p.id) ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300'}`}>
                          {p.nome}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => adicionarGasto(ev.id)} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-1.5 rounded text-sm font-medium">
                    Lançar
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
