// Lanceur : charge toujours la dernière version de zombies.js (évite le cache du navigateur)
export default async function setup(api) {
  const base = import.meta.url.replace(/[^/]*$/, "");
  const m = await import(base + "zombies.js?v=" + Date.now());
  return m.default(api);
}
