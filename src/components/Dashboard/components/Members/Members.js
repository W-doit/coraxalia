import React, { useState } from 'react'
import ChoirSemicircle from '../ChoirSemicircle'
import { CORAXALIA_ROSTER } from '../../../../data/coraxaliaMembers'

const members = CORAXALIA_ROSTER

const cuerdaLabels = {
  soprano1: 'Soprano 1',
  soprano2: 'Soprano 2',
  contraalto1: 'Contralto 1',
  contraalto2: 'Contralto 2',
  tenor1: 'Tenor 1',
  tenor2: 'Tenor 2',
  bajo1: 'Bajo 1',
  bajo2: 'Bajo 2',
}

export default function Miembros() {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredMembers = members.filter(
    (member) =>
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cuerdaLabels[member.cuerda]
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      member.localidad.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="pt-6 pr-6 pb-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-4">Miembros del Coro</h2>
        <input
          type="text"
          placeholder="Buscar por nombre, cuerda o localidad..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full border border-gray-300 rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-xl font-semibold mb-2">Distribución del Coro</h3>
        <p className="text-sm text-gray-500 mb-4">
          Hemiciclo fijo: los nombres en gris claro son plazas libres
          (placeholders). Cuando un miembro real elige su cuerda en el perfil,
          ocupa una de esas plazas y muestra sus iniciales.
        </p>
        <ChoirSemicircle
          members={filteredMembers.map((m) => ({
            ...m,
            isPlaceholder: m.placeholder !== false && !m.linkedUserId,
          }))}
          mode="distribution"
        />
      </div>
    </div>
  )
}
