/**
 * Coraxalia scores live in Google Drive.
 * Main folder: https://drive.google.com/drive/folders/1yKtXEHXPpm87tyiQMxhy9VQul_PNzSa9
 *
 * Editing notes:
 * - Opening a Drive link lets members view (and edit if their Google account
 *   has edit access on that file) inside Google Drive / Docs — not inside
 *   this React UI.
 * - PDF partituras are viewed in Drive; true in-app score editing would need
 *   a dedicated editor (or Drive API + OAuth), not only a share link.
 */

export const SCORES_DRIVE_FOLDER =
  process.env.REACT_APP_SCORES_DRIVE_FOLDER ||
  "https://drive.google.com/drive/folders/1yKtXEHXPpm87tyiQMxhy9VQul_PNzSa9";

/**
 * Category folders inside the Coraxalia Drive.
 * Paste each subfolder share link when you have it (right-click folder → enlace).
 * Until then, buttons open the main Coraxalia folder.
 */
export const repertoireFolders = [
  {
    id: "navidad",
    label: "Navidad",
    folderUrl:
      "https://drive.google.com/drive/folders/1TTdJfHfFWcA74ifer2NOn6Al1UgnVkOD",
  },
  {
    id: "sacro",
    label: "Sacro",
    folderUrl:
      "https://drive.google.com/drive/folders/135v97TeZs3BgVM8lU4asapYmkLs-ORFN",
  },
  {
    id: "no-sacro",
    label: "No Sacro",
    folderUrl:
      "https://drive.google.com/drive/folders/1QPesBfeuzXpTzaglMzflmSJJmAdSMVTR",
  },
];

export function getCategoryFolderUrl(categoryLabel) {
  const normalize = (v) =>
    String(v || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const key = normalize(categoryLabel);
  const folder = repertoireFolders.find((f) => {
    const label = normalize(f.label);
    return (
      label.includes(key) ||
      key.includes(normalize(f.id)) ||
      (key.includes("navidad") && f.id === "navidad") ||
      (key.includes("sacro") && !key.includes("no") && f.id === "sacro") ||
      ((key.includes("no sacro") || key.includes("nosacro") || key.includes("popular")) &&
        f.id === "no-sacro")
    );
  });

  return folder?.folderUrl || SCORES_DRIVE_FOLDER;
}

function driveFileUrl(fileId) {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * Canonical catalogue for schedule / click-through / repertoire seeding.
 * Titles match the member dropdown (A–Z via localeCompare es).
 */
export const scoresCatalog = [
  {
    title: "A la fuente del olivo",
    aliases: ["a la fuente del olivo", "fuente del olivo"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1-Cwhl5wp-DQKTvNAIAooIK8JGBdZvVkG"),
  },
  {
    title: "A tu lado",
    aliases: ["a tu lado"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1TDiPQtt--g5F8YyU7SuFCLalljwa6ytk"),
  },
  {
    title: "Adeste fideles",
    aliases: ["adeste fideles", "adestes fideles", "o come all ye faithful"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1GqsFEakJeJkCwrukhMlXtU-4lWvrEQbr"),
  },
  {
    title: "Campanas de la Mezquita",
    aliases: ["las campanas de la mezquita", "campanas de la mezquita"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1BLf2Z6t2jkzhWCgs_S2Mqb-QVY2grl6d"),
  },
  {
    title: "Christmas Lullaby",
    aliases: ["christmas llullaby", "christmas llulaby", "christmas lullaby"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("19jNyGWF3fwFOrCzUZqYeIzNVFSYkQ2Af"),
  },
  {
    title: "Dadme Albricias",
    aliases: ["dadmme albricias", "dadme albricias"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1o7By6bXGBoug3MCEn-3wOmEBU7OxOGFz"),
  },
  {
    title: "Dindirindin",
    aliases: ["dindirindin"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("18AR6SZNr5P8NedsRoD0E8T7i2Sntnctq"),
  },
  {
    title: "El romance del ciego",
    aliases: ["romance del ciego", "el romance del ciego"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1obffpYPb7Lunu8g7G0fLspu1YYoxGtIy"),
  },
  {
    title: "Gloria",
    aliases: ["gloria", "bis: gloria", "bis gloria", "gloria de sonja poorman", "gloria sonja poorman"],
    composer: "Sonja Poorman",
    category: "Navidad",
    scoreUrl: driveFileUrl("17T6A6sx3JSWMrER63vc01w98RZfoSRZa"),
  },
  {
    title: "Happy Xmas",
    aliases: ["happy xmas", "happy christmas", "war is over"],
    composer: "John Lennon & Yoko Ono",
    category: "Navidad",
    scoreUrl: driveFileUrl("1ZiTqYMQaEOrAhsdaNamMdgIBgCma--l8"),
  },
  {
    title: "Hark the Herald",
    aliases: ["hark the herald", "hark the herald angels sing"],
    composer: "arr. David Willcocks",
    category: "Navidad",
    scoreUrl: driveFileUrl("1PApCIuT9eD08eMa5iuXONLldxNiTEmlX"),
  },
  {
    title: "Les mesages des anges",
    aliases: [
      "les mesages des anges",
      "les messages des anges",
      "le message des anges",
    ],
    composer: "François-Auguste Gevaert",
    category: "Navidad",
    scoreUrl: driveFileUrl("1rubUqCHkSbacR4ZAS5BMLl24DJGDEhBA"),
  },
  {
    title: "La Nieve",
    aliases: ["la nieve"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("11IsOIjG0n8OVIPRlqXedHwk6YmjwzIYe"),
  },
  {
    title: "Noche de paz",
    aliases: ["noche de paz", "silent night"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1Q-mij6LSffPN-0Zhxv6H2RstKKr0-uHD"),
  },
  {
    title: "No la devemos dormir",
    aliases: ["no la devemos dormir"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1zgMfhPSX1sBy-OgKyx-WzK-WEvH9uyq5"),
  },
  {
    title: "Siyahamba",
    aliases: ["siyahamba", "bis: siyahamba", "bis siyahamba"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1NdhN0IezU4JRzK1zJCYA82bMLa_2MMbl"),
  },
  {
    title: "Te quiero",
    aliases: ["te quiero"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1WRPels6T7ZvBB0c6eRqF6ymFSoB6K0z0"),
  },
  {
    title: "Tu scendi dalle stelle",
    aliases: ["tu scendi da le stelle", "tu scendi dalle stelle"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1BAOmZ2cLVKPpI8bSYqVUL_KgBtm36Evv"),
  },
  {
    title: "Villancico Mexicano",
    aliases: ["villancico mejicano", "villancico mexicano"],
    composer: "",
    category: "Navidad",
    scoreUrl: driveFileUrl("1qMU87fwDI0Z8Gz336jXtuHD8z0kem9Kj"),
  },
  {
    title: "When You Believe",
    aliases: ["when you believe", "when you belive"],
    composer: "Stephen Schwartz / John Leavitt",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1j3RPX7Y74tt8ZJoi-O-Tyqkcwzzv4mrQ"),
  },
  {
    title: "White Christmas",
    aliases: ["white christmas"],
    composer: "Irving Berlin",
    category: "Navidad",
    scoreUrl: driveFileUrl("1TIoVVOJCmVDqdvb6Q5FULf2HPZBArpk0"),
  },
  {
    title: "Zorongo",
    aliases: ["zorongo"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1oHmJOussePeEM-PLDjV4AbXKxWLp-Wuu"),
  },
  {
    title: "Jaleo",
    aliases: ["jaleo", "anda jaleo"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1WH4UqGhrduAStuJA7WDTcWwNjLUnJ0VS"),
  },
  {
    title: "Nana de Sevilla",
    aliases: ["nana de sevilla", "nana"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1bcr0ibsPiUYURP4gzZCtM96YWV-GVoz7"),
  },
  {
    title: "Los cuatro muleros",
    aliases: ["los cuatro muleros", "cuatro muleros", "de los cuatro muleros"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("18ZlZGpGcPXJNrqhO0vvJMlATmmWQViP0"),
  },
  {
    title: "La tarara",
    aliases: ["la tarara", "tarara"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1m9DsT2oV_DS7NzRSroynwbqlJGexuOOr"),
  },
  {
    title: "Nocturno 4",
    aliases: ["nocturno 4", "nocturno nº4", "nocturnos nº4", "nocturno n 4"],
    composer: "Vila",
    category: "No Sacro",
    scoreUrl: driveFileUrl("1PtYxBePO0z5Vtn2_yIfRmvcQvg7Cr1-r"),
  },
  {
    title: "La leyenda del tiempo",
    aliases: ["la leyenda del tiempo", "leyenda del tiempo", "leyenda"],
    composer: "",
    category: "No Sacro",
    scoreUrl: driveFileUrl("16Q6AeGq7n7yH5-fkrcmporwSQwTbvSar"),
  },
  {
    title: "Alleluya",
    aliases: [
      "alleluya",
      "aleluya",
      "alleluia",
      "alleluya w boyce",
      "aleluya w boyce",
      "alleluya w. boyce",
    ],
    composer: "William Boyce",
    category: "Sacro",
    scoreUrl: driveFileUrl("1Yv1hSd5heqOoqGAsggLt8P8iSDhGLWFs"),
  },
  {
    title: "Ave María",
    aliases: [
      "ave maria",
      "ave maría",
      "ave maria caccini",
      "ave maría caccini",
      "ave maria g caccini",
    ],
    composer: "G. Caccini",
    category: "Sacro",
    scoreUrl: driveFileUrl("1Fma3KR8WNAm_pxiaorIwypUBTEJQcpDj"),
  },
  {
    title: "Ave verum",
    aliases: ["ave verum", "ave verum elgar"],
    composer: "Edward Elgar",
    category: "Sacro",
    scoreUrl: driveFileUrl("1ozLuW9SnU4gVCf7fgDNjnRLzpRzrF184"),
  },
  {
    title: "Dona nobis pacem",
    aliases: ["dona nobis pacem", "dona nobis"],
    composer: "",
    category: "Sacro",
    scoreUrl: driveFileUrl("1gon8sl5aijP4F2iDWl6RS2TbHhTWGPRY"),
  },
  {
    title: "Jesu Rex admirabilis",
    aliases: [
      "jesu rex admirabilis",
      "jesu rex",
      "jesus rex",
      "jesus rex admirabilis",
    ],
    composer: "Palestrina",
    category: "Sacro",
    scoreUrl: driveFileUrl("1txtSOjTy0y2UVSOPqppV0LfSlZbKtriP"),
  },
  {
    title: "Kyrie",
    aliases: ["kyrie", "kirie", "kirye", "kyrie leonidas abaris"],
    composer: "Leónidas Abaris",
    category: "Sacro",
    scoreUrl: driveFileUrl("1aXb-LjMy16cb3FbM8tgvIxWuky8mhEQF"),
  },
  {
    title: "O crux ave",
    aliases: ["o crux ave", "crux ave"],
    composer: "Rihards Dubra",
    category: "Sacro",
    scoreUrl: driveFileUrl("1uBgrxFGFuCZdHi6-JWz5OqO8D01Aa6KV"),
  },
  {
    title: "O sacrum convivium",
    aliases: ["o sacrum convivium", "o sacrum", "o scarum"],
    composer: "",
    category: "Sacro",
    scoreUrl: driveFileUrl("1KOa0z2dYvuwEhRtCKqdFnIic3f0NF7mT"),
  },
  {
    title: "Sanctus",
    aliases: ["sanctus", "sanctus bruckner"],
    composer: "Anton Bruckner",
    category: "Sacro",
    scoreUrl: driveFileUrl("1qFyGoU-NBsFAyVFx9elLLXjFlNJNSeBB"),
  },
];

const normalize = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function findScore(title) {
  const key = normalize(title);
  if (!key) return null;

  return (
    scoresCatalog.find(
      (score) =>
        normalize(score.title) === key ||
        (score.aliases || []).some((alias) => normalize(alias) === key)
    ) || null
  );
}

export function getScoreUrl(title) {
  const score = findScore(title);
  if (score?.scoreUrl) return score.scoreUrl;
  return null;
}

export function getScoreOpenUrl(title) {
  const exact = getScoreUrl(title);
  if (exact) return exact;

  const score = findScore(title);
  if (score?.category) return getCategoryFolderUrl(score.category);

  return SCORES_DRIVE_FOLDER || null;
}

/** Extract Google Drive file id from common share URL shapes */
export function extractDriveFileId(url) {
  const value = String(url || "");
  const fileMatch = value.match(/\/file\/d\/([^/]+)/);
  if (fileMatch?.[1]) return fileMatch[1];
  const idMatch = value.match(/[?&]id=([^&]+)/);
  if (idMatch?.[1]) return decodeURIComponent(idMatch[1]);
  const openMatch = value.match(/\/open\?id=([^&]+)/);
  if (openMatch?.[1]) return decodeURIComponent(openMatch[1]);
  return null;
}

/** Embeddable Drive preview URL for a PDF share link */
export function getDrivePreviewUrl(url) {
  const id = extractDriveFileId(url);
  if (!id) return null;
  return `https://drive.google.com/file/d/${id}/preview`;
}

/** Drive preview, or the file URL itself when the score was uploaded. */
export function getPiecePreviewUrl(url) {
  return (
    getDrivePreviewUrl(url) ||
    (/^https?:\/\//i.test(String(url || "")) ? String(url) : null)
  );
}

export function scoreTitleKey(title) {
  return normalize(title);
}

/** Uploaded or saved score for this choir, otherwise the built-in Drive score. */
export function uploadedScoreUrl(pieces, title) {
  const key = normalize(title);
  if (!key) return "";
  const found = (pieces || []).find((piece) => normalize(piece.title) === key);
  return String(found?.drive_file_url || "").trim();
}
