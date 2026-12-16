import type { ApiError } from '../api/client'

export interface ErrorDescription {
  title: string
  description: string
  /** Optional English wink, rendered with lang="en" (correct screen reader pronunciation). */
  englishNote?: string
}

/**
 * Turns a technical error into a human message.
 * The user doesn't care about "HTTP 503": they want to know whether it's
 * their fault (connection) or ours (server), and what to do next.
 */
export const describeError = (error: ApiError | null): ErrorDescription => {
  switch (error?.kind) {
    case 'network':
      return {
        title: 'Connexion impossible',
        description: 'Vérifiez votre connexion internet, puis réessayez.',
      }
    case 'timeout':
      return {
        title: 'Le serveur met trop de temps à répondre',
        description: 'Réessayez dans quelques instants.',
      }
    case 'invalid-response':
      return {
        title: 'Données invalides',
        description: 'Les données reçues sont inattendues. Réessayez plus tard.',
      }
    case 'http':
      if (error.status !== null && error.status < 500) {
        return {
          title: 'Contenu introuvable',
          description: "Ce contenu n'existe pas ou n'est plus disponible.",
        }
      }
    // 5xx: falls through to the default "server down" message
    // eslint-disable-next-line no-fallthrough
    default:
      return {
        title: 'Nos serveurs font une petite pause',
        englishNote: "It's not you, it's me 🙂",
        description: 'Nous faisons le nécessaire pour rétablir le service.',
      }
  }
}
