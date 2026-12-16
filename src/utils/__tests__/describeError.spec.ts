import { ApiError } from '../../api/client'
import { describeError } from '../describeError'

describe('describeError', () => {
  it.each([
    [new ApiError('http', '', 503), 'Nos serveurs font une petite pause'],
    [new ApiError('http', '', 500), 'Nos serveurs font une petite pause'],
    [new ApiError('http', '', 404), 'Contenu introuvable'],
    [new ApiError('network', ''), 'Connexion impossible'],
    [new ApiError('timeout', ''), 'Le serveur met trop de temps à répondre'],
    [new ApiError('invalid-response', ''), 'Données invalides'],
    [null, 'Nos serveurs font une petite pause'],
  ])('%#: describes %s', (error, title) => {
    expect(describeError(error).title).toBe(title)
  })

  it('reassures the user when the server is down', () => {
    expect(describeError(new ApiError('http', '', 503)).description).toContain("It's not you, it's me")
  })
})
