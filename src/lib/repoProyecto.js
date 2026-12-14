/* Link al repo de GitHub del proyecto (campo githubRepo, "org/repo"). Sólo arma el link si el valor tiene forma de
   repo: el campo lo escribe cualquiera con acceso a la ficha y el link va a un href. */
const REPO = /^[A-Za-z0-9](?:[A-Za-z0-9-]*)\/[A-Za-z0-9._-]+$/

export function repoProyectoUrl(repo) {
  const r = typeof repo === 'string' ? repo.trim() : ''
  if (!REPO.test(r) || r.includes('..')) return ''
  return `https://github.com/${r}`
}
