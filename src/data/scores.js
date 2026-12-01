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

/** Canonical catalogue for schedule / click-through */
export const scoresCatalog = [
  {
    title: "Happy Xmas",
    aliases: ["happy xmas", "happy christmas", "war is over"],
    composer: "John Lennon & Yoko Ono",
    category: "Navidad",
    scoreUrl: "", // paste Google Drive file link
  },
  {
    title: "La nieve",
    aliases: ["la nieve"],
    composer: "",
    category: "Navidad",
    scoreUrl: "",
  },
  {
    title: "When You Believe",
    aliases: ["when you believe", "when you belive"],
    composer: "Stephen Schwartz",
    category: "Navidad",
    scoreUrl: "",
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
