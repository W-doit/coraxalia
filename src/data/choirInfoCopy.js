/** Saved Spanish and English text for the choir page. The database copy wins after an admin save. */

export const CHOIR_COPY = {
  es: {
    name: "Coral Coraxalia",
    founded: "2006",
    description:
      "Coraxalia se formó en 2006, en el pueblo de La Viñuela, en la Axarquía. Es un grupo multicultural y con mucha vida, unido por la pasión por la música. Desde el principio ha participado en proyectos muy distintos, entre ellos SYDEN, que llevó a varios miembros a Bruselas y Oslo. En Andalucía ha dejado huella en festivales corales de Granada y en numerosos actos locales de la Axarquía. El crecimiento del grupo hizo que se trasladara a Vélez-Málaga, donde ensaya ahora. Tras el difícil periodo de confinamiento por la pandemia de COVID-19, el coro retomó su actividad bajo la dirección de Eusebio Pitas Venega, actuando en escenarios como el Auditorio Manuel de Falla de Granada y en Badajoz, y formando parte de un conjunto de coros conocido como Aurum. Además de conciertos y misas en la Axarquía, Coraxalia colabora con la comunidad anglicana de Nerja. Tras la trágica muerte de Eusebio en 2023, Coraxalia nombró directora a Celia Varo Aragón.",
    director_name: "Celia Varo",
    director_bio:
      "Celia Varo Aragón terminó sus estudios musicales en el Conservatorio de Música «Rafael Orozco» de Córdoba, especializándose en violín. Actualmente da clases de violín en la Escuela Municipal de Música y Danza de Vélez-Málaga. Desde 2016 toca el violín en formaciones muy distintas y empezó a dirigir música coral en 2018.",
    rehearsal_day: "Jueves",
    rehearsal_time: "17:30 a 20:00",
    rehearsal_location: "Vélez-Málaga",
    rehearsal_address: "",
    normas: `Compromiso de los Coralistas:
● Asistencia y preparación: Compromiso de asistir a los ensayos, imprimir las partituras y tenerlas organizadas, y estudiar antes de los ensayos. (Las copias en el ensayo son de emergencia y para los nuevos integrantes). Es necesario un 80% de asistencia para poder cantar en los conciertos.
● Puntualidad: Compromiso de ser puntuales, salvo emergencias.
● Silencio durante los ensayos: Mantener el silencio para una mayor efectividad.
● Preguntas: Las preguntas deben dirigirse a la directora y evitar preguntar a los compañeros.

Pagos:
● Los pagos se hacen a Pedro, el tesorero, suele llega alrededor de las 5. Se aconseja hacer los pagos llegando un poco antes entre 5 y las 5:30 y así empezar a tiempo los ensayos.
● Cuota: 20Euros mensuales
● Cuota de mantenimiento: 10Euros (durante los meses de Julio y Agosto)
● Cuota solo los lunes: 10Euros
● Prueba gratuita: El primer mes es gratis y de prueba.
● Miembros Completos: Aquellos que ensayan todo el año. Pagan todo el año y cuota de mantenimiento durante el verano.
● Miembros Parciales: Aquellos que no viven en España y ensayan 5 o menos meses al año. Pagan los meses que residen en España. (Estos deben ser indicados al iniciar y el pago debe hacerse aun en ausencias dentro de los meses indicados)
● Ausencias: Ausencias de un mes se cobran igual`,
    equipo: `Contabilidad: Pedro
Eventos: Jose Manuel
Revisión de material en el drive: Antonio
Secretaría/email: Natalie
Apoyo de secretaría: Antonia
Redes Sociales: Pepi
Canal de youtube: Ana
Publicidad extranjera: Margaret
Apoyo en sala: Paco
Diseños posters: Pili`,
  },
  en: {
    name: "Coral Coraxalia",
    founded: "2006",
    description:
      "Coraxalia was formed in 2006, in the picturesque village of La Viñuela in the Axarquía. It is a vibrant multicultural group, whose members are united by a passion for music. From its inception, it has participated in a wide variety of projects, including SYDEN, which took several members to Brussels and Oslo. In Andalucía, it has left its mark on choral festivals in Granada and on numerous local events in the Axarquía. The growth of the group led to its relocation to Vélez-Málaga, where it now rehearses. After the challenging period of confinement due to COVID-19 pandemic, the choir resumed its activities under the direction of Eusebio Pitas Venega, performing in prestigious settings such as the Auditorio Manuel de Falla in Granada, and in Badajoz, as well as forming part of a group of choirs, collectively known as Aurum. As well as concerts and church Masses in the Axarquía, Coraxalia collaborates with the Anglican Community of Nerja. After the tragic death of Eusebio in 2023, Coraxalia appointed the talented Celia Varo Aragón.",
    director_name: "Celia Varo",
    director_bio:
      "Celia Varo Aragón completed her musical studies at the Córdoba Conservatorio de Música “Rafael Orozco”, specialising in the violin. Currently, she teaches the violin at the Escuela Municipal de Música y Danza de Vélez-Málaga. Since 2016, she has played violin in a wide range of musical ensembles, and began directing choral music in 2018.",
    rehearsal_day: "Thursday",
    rehearsal_time: "17:30 to 20:00",
    rehearsal_location: "Vélez-Málaga",
    rehearsal_address: "",
    normas: `Choir members' commitment:
● Attendance and preparation: Members commit to attending rehearsals, printing the scores and keeping them organised, and studying before rehearsals. (Copies at rehearsal are for emergencies and for new members.) 80% attendance is required to sing in concerts.
● Punctuality: Members commit to being on time, except in emergencies.
● Silence during rehearsals: Keep quiet so the rehearsal is effective.
● Questions: Questions go to the director. Do not ask the person next to you.

Payments:
● Payments are made to Pedro, the treasurer, who usually arrives around 5. It is best to pay a little early, between 5 and 5:30, so rehearsals can start on time.
● Fee: 20 euros a month
● Maintenance fee: 10 euros (during July and August)
● Monday-only fee: 10 euros
● Free trial: The first month is free and is a trial.
● Full members: Those who rehearse all year. They pay all year, plus the maintenance fee in the summer.
● Part-year members: Those who do not live in Spain and rehearse 5 months or fewer a year. They pay for the months they are in Spain. (This must be stated at the start, and payment is still due for absences within those months.)
● Absences: An absence of one month is still charged.`,
    equipo: `Accounts: Pedro
Events: Jose Manuel
Drive materials review: Antonio
Secretary / email: Natalie
Secretary support: Antonia
Social media: Pepi
YouTube channel: Ana
Publicity abroad: Margaret
Rehearsal-room support: Paco
Poster design: Pili`,
  },
};

function savedI18n(rules) {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) return null;
  const block = rules.i18n;
  if (!block || typeof block !== "object") return null;
  return block;
}

function plain(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function keepOr(value, fallback, known) {
  const text = String(value || "").trim();
  if (!text) return fallback;
  if (known.some((item) => plain(item) === plain(text))) return fallback;
  return text;
}

function looksEnglishChoirText(value) {
  const text = String(value || "");
  return (
    text.includes("pamdemic") ||
    text.includes("Coraxalia was formed") ||
    text === CHOIR_COPY.en.description
  );
}

function spanishDescription(choir, coraxaliaDefaults, spanish) {
  const column = String(choir?.description || "").trim();
  if (coraxaliaDefaults && (!column || looksEnglishChoirText(column))) {
    return spanish.description || CHOIR_COPY.es.description;
  }
  return column || spanish.description || "";
}

function fillBlankDirector(copy, choir, coraxaliaDefaults) {
  const next = { ...copy };
  if (!String(next.director_name || "").trim() && String(choir?.director_name || "").trim()) {
    next.director_name = choir.director_name;
  }
  if (!String(next.director_bio || "").trim() && String(choir?.director_bio || "").trim()) {
    next.director_bio = choir.director_bio;
  }
  if (
    coraxaliaDefaults &&
    looksEnglishChoirText(next.description)
  ) {
    next.description = CHOIR_COPY.es.description;
  }
  return next;
}

export function resolveChoirCopy(choir, normas, equipo, { coraxaliaDefaults = false } = {}) {
  const saved = savedI18n(choir?.rules);
  const spanish = coraxaliaDefaults ? CHOIR_COPY.es : {};
  const english = coraxaliaDefaults ? CHOIR_COPY.en : {};
  return {
    es: fillBlankDirector(
      {
        ...spanish,
        name: choir?.name || spanish.name || "",
        founded: choir?.founded || spanish.founded || "",
        description: spanishDescription(choir, coraxaliaDefaults, spanish),
        director_name:
          String(choir?.director_name || "").trim() || spanish.director_name || "",
        director_bio:
          String(choir?.director_bio || "").trim() || spanish.director_bio || "",
        rehearsal_day: coraxaliaDefaults
          ? keepOr(choir?.rehearsal_day, CHOIR_COPY.es.rehearsal_day, ["jueves"])
          : choir?.rehearsal_day || "",
        rehearsal_time: coraxaliaDefaults
          ? keepOr(choir?.rehearsal_time, CHOIR_COPY.es.rehearsal_time, ["17:30 a 20:00"])
          : choir?.rehearsal_time || "",
        rehearsal_location: coraxaliaDefaults
          ? keepOr(choir?.rehearsal_location, CHOIR_COPY.es.rehearsal_location, [
              "velez malaga",
            ])
          : choir?.rehearsal_location || "",
        rehearsal_address: choir?.rehearsal_address || "",
        normas: normas || spanish.normas || "",
        equipo: equipo || spanish.equipo || "",
        ...(saved?.es || {}),
      },
      choir,
      coraxaliaDefaults
    ),
    en: fillBlankDirector(
      {
        ...english,
        name: choir?.name || english.name || "",
        founded: choir?.founded || english.founded || "",
        description: coraxaliaDefaults
          ? !String(choir?.description || "").trim() ||
            String(choir.description).includes("pamdemic")
            ? CHOIR_COPY.en.description
            : String(choir.description).trim()
          : choir?.description || "",
        director_name:
          String(choir?.director_name || "").trim() || english.director_name || "",
        director_bio:
          String(choir?.director_bio || "").trim() || english.director_bio || "",
        ...(saved?.en || {}),
      },
      choir
    ),
  };
}
