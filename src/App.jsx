import React, { useState } from 'react'
import Dashboard from './pages/Dashboard'
import Eventos from './pages/Eventos'
import Parceladas from './pages/Parceladas'
import Amigos from './pages/Amigos'

const tabs = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'eventos',   icon: '🎉', label: 'Eventos' },
  { id: 'parceladas',icon: '💳', label: 'Parcelados' },
  { id: 'amigos',    icon: '👥', label: 'Amigos' },
]

export default function App() {
  const [tab, setTab] = useState('dashboard')

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <header className="bg-gray-900 border-b border-purple-900 px-4 py-4 flex items-center gap-2">
        <span className="text-2xl">💸</span>
        <div>
          <h1 className="text-lg font-bold text-white leading-none">RachaContas</h1>
          <p className="text-xs text-purple-400">Controle de gastos entre amigos</p>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 overflow-y-auto p-4 max-w-2xl w-full mx-auto pb-24">
        {tab === 'dashboard'  && <Dashboard />}
        {tab === 'eventos'    && <Eventos />}
        {tab === 'parceladas' && <Parceladas />}
        {tab === 'amigos'     && <Amigos />}
      </main>

      {/* Barra de navegação inferior */}
      <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 flex z-50">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
              tab === t.id ? 'text-purple-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <span className="text-xl">{t.icon}</span>
            <span className="text-xs font-medium">{t.label}</span>
            {tab === t.id && <span className="absolute bottom-0 w-8 h-0.5 bg-purple-400 rounded-t-full" />}
          </button>
        ))}
      </nav>
    </div>
  )
}
