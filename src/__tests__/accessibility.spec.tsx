import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { ApiError } from '../api/client'
import { getConversations } from '../api/conversations'
import { getMessages } from '../api/messages'
import { getUsers } from '../api/users'
import { ErrorState } from '../components/ErrorState/ErrorState'
import { ConversationsProvider } from '../context/ConversationsContext'
import Home from '../pages'
import ConversationPage from '../pages/conversations/[id]'
import { conversations, messages } from '../test/fixtures'

/*
 * Automated accessibility audit with axe-core (the engine behind Lighthouse's
 * accessibility score). It catches regressions like missing labels, invalid
 * ARIA, duplicated ids or wrong heading/list structure on every test run.
 * Color contrast can't be computed in jsdom: it's checked with Lighthouse instead.
 */

jest.mock('../api/conversations')
jest.mock('../api/messages')
jest.mock('../api/users')

let routeId: string | undefined
jest.mock('next/router', () => ({
  useRouter: () => ({ query: routeId ? { id: routeId } : {}, isReady: true, push: jest.fn() }),
}))

beforeEach(() => {
  jest.mocked(getConversations).mockResolvedValue(conversations)
  jest.mocked(getMessages).mockResolvedValue(messages)
  jest.mocked(getUsers).mockResolvedValue([
    { id: 1, nickname: 'Thibaut', token: 'x' },
    { id: 5, nickname: 'Camille', token: 'x' },
  ])
})

const renderWithLayout = (page: React.ReactElement, getLayout: (p: React.ReactElement) => React.ReactNode) =>
  render(<ConversationsProvider userId={1}>{getLayout(page)}</ConversationsProvider>)

describe('accessibility (axe)', () => {
  it('home page with the conversation list', async () => {
    routeId = undefined
    const { container } = renderWithLayout(<Home />, Home.getLayout!)
    await screen.findAllByRole('link', { name: /Jeremie|Patrick|Elodie/ })

    expect(await axe(container)).toHaveNoViolations()
  })

  it('conversation page with messages and composer', async () => {
    routeId = '1'
    const { container } = renderWithLayout(<ConversationPage />, ConversationPage.getLayout!)
    await screen.findByRole('log')

    expect(await axe(container)).toHaveNoViolations()
  })

  it('new conversation dialog', async () => {
    routeId = undefined
    const { container } = renderWithLayout(<Home />, Home.getLayout!)
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
    await screen.findByRole('button', { name: /Camille/ })

    expect(await axe(container)).toHaveNoViolations()
  })

  it.each([
    ['server down', new ApiError('http', 'down', 503)],
    ['network', new ApiError('network', 'offline')],
  ])('error state: %s', async (_label, error) => {
    const { container } = render(<ErrorState error={error} onRetry={() => {}} secondsLeft={5} />)

    expect(await axe(container)).toHaveNoViolations()
  })
})
