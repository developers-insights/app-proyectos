import { applyStage } from './stages.js'

const rid = () => Math.random().toString(36).slice(2, 10)

/** Etapas en las que se puede dar de alta a mano; Onboarding sigue siendo el camino del formulario del cliente. */
export const ALTA_STAGES = ['desarrollo', 'onboarding']

export function slugClient(company) {
  return String(company || '').trim()
}

/**
 * Arma el cliente (si es nuevo) y el proyecto con la misma forma que deja la función
 * onboarding-signup, para que el resto de la app no distinga cómo nació.
 */
export function buildNewProject({ name, client, clientId, kind = 'cliente', stage = 'desarrollo', pmId = '', devId = '', actorId = '', now = new Date() }) {
  const projectName = String(name || '').trim()
  if (!projectName) return { error: 'Falta el nombre' }
  const isoNow = now.toISOString()
  const interno = kind === 'interno'
  const company = slugClient(client)
  const newClient = !interno && !clientId && company
    ? { id: 'c-' + rid(), name: company, company, email: '', phone: '', onboardDate: isoNow, onboarding: { businessDescription: '', goals: '', existingTech: '', approvedBudget: 0, notes: '' } }
    : null
  const stageKey = ALTA_STAGES.includes(stage) ? stage : 'desarrollo'
  const base = {
    id: 'p-' + rid(),
    clientId: interno ? '' : (newClient ? newClient.id : clientId || ''),
    kind: interno ? 'interno' : 'cliente',
    name: projectName,
    priority: 'normal',
    assignments: {
      pm: pmId ? { userId: pmId, roleLabel: 'Project Manager' } : null,
      dev: devId ? { userId: devId, roleLabel: 'Developer' } : null,
    },
    tags: [], avances: [], comms: [], scopeFiles: [], salesLinks: [], scopeNotes: [], risks: [],
    pendingAgency: [], pendingClient: [], chats: [], activity: [], clientTasks: [],
    createdAt: isoNow, updatedAt: isoNow, lifecycle: { phase: 1, startedAt: isoNow },
    testingUrl: '', whatsappUrl: '', productionUrl: '', driveUrl: '', githubRepo: '', kickoff: '',
    totalAmount: 0, paidAmount: 0, lastDeployDate: null,
    cardActions: { scope: true, testing: true, whatsapp: true },
    createdBy: actorId || null,
  }
  const project = { ...base, ...applyStage(base, stageKey, now) }
  return { project, client: newClient }
}
