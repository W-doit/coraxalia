import React, { useEffect, useState } from "react";
import ChoirSemicircle from "../ChoirSemicircle";
import { CORAXALIA_ROSTER } from "../../../../data/coraxaliaMembers";
import { supabase } from "../../../../supabase/client";
import { loadChoirScope } from "../../../../utils/choirScope";

const cuerdaLabels = {
  soprano1: "Soprano 1",
  soprano2: "Soprano 2",
  contraalto1: "Contralto 1",
  contraalto2: "Contralto 2",
  tenor1: "Tenor 1",
  tenor2: "Tenor 2",
  bajo1: "Bajo 1",
  bajo2: "Bajo 2",
};

function memberFromUser(user) {
  return {
    id: user.id,
    name: user.nombre || user.username || user.email || "Miembro",
    cuerda: user.cuerda || "",
    localidad: user.localidad || "",
    placeholder: false,
    linkedUserId: user.id,
  };
}

export default function Miembros() {
  const [searchTerm, setSearchTerm] = useState("");
  const [members, setMembers] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) return;

      const { data: profile } = await supabase
        .from("users")
        .select("choir_id")
        .eq("id", userId)
        .maybeSingle();

      const scope = await loadChoirScope(supabase, profile?.choir_id);
      if (scope.isCoraxalia) {
        if (!cancelled) setMembers(CORAXALIA_ROSTER);
        return;
      }

      if (!profile?.choir_id) {
        if (!cancelled) setMembers([]);
        return;
      }

      const { data } = await supabase
        .from("users")
        .select("id, nombre, username, email, cuerda, localidad, role")
        .eq("choir_id", profile.choir_id);

      if (!cancelled) {
        setMembers(
          (data || [])
            .filter((member) => member.role !== "admin")
            .map(memberFromUser)
        );
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredMembers = members.filter((member) => {
    const voice = cuerdaLabels[member.cuerda] || "";
    const place = member.localidad || "";
    const query = searchTerm.toLowerCase();
    return (
      String(member.name || "").toLowerCase().includes(query) ||
      voice.toLowerCase().includes(query) ||
      place.toLowerCase().includes(query)
    );
  });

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
          Solo se dibujan los miembros reales. Una cuerda nueva se añade y
          las filas se ajustan.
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
  );
}
