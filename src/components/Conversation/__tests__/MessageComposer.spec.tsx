import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MESSAGE_MAX_LENGTH } from '../../../utils/validateMessage'
import { MessageComposer } from '../MessageComposer'

const setup = () => {
  const onSend = jest.fn()
  render(<MessageComposer onSend={onSend} recipientName="Jeremie" />)
  return {
    onSend,
    input: screen.getByRole('textbox', { name: 'Message à Jeremie' }),
    button: screen.getByRole('button', { name: 'Envoyer le message' }),
  }
}

describe('MessageComposer', () => {
  it('sends the trimmed message with Enter and clears the input', async () => {
    const { onSend, input } = setup()

    await userEvent.type(input, '  Bonjour  {Enter}')

    expect(onSend).toHaveBeenCalledWith('Bonjour')
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
  })

  it('adds a new line with Shift+Enter instead of sending', async () => {
    const { onSend, input } = setup()

    await userEvent.type(input, 'Ligne 1{Shift>}{Enter}{/Shift}Ligne 2')

    expect(onSend).not.toHaveBeenCalled()
    expect(input).toHaveValue('Ligne 1\nLigne 2')
  })

  it('sends with the button', async () => {
    const { onSend, input, button } = setup()

    await userEvent.type(input, 'Salut')
    await userEvent.click(button)

    expect(onSend).toHaveBeenCalledWith('Salut')
  })

  it('does not send empty or whitespace-only messages', async () => {
    const { onSend, input, button } = setup()

    expect(button).toBeDisabled()
    await userEvent.type(input, '   {Enter}')

    expect(button).toBeDisabled()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('shows a counter and blocks messages over the limit', async () => {
    const { onSend, input, button } = setup()

    await userEvent.click(input)
    await userEvent.paste('a'.repeat(MESSAGE_MAX_LENGTH + 1))

    expect(screen.getByText(`${MESSAGE_MAX_LENGTH + 1} / ${MESSAGE_MAX_LENGTH}`)).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(button).toBeDisabled()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('explains the error when a too long message is submitted with Enter', async () => {
    const { onSend, input } = setup()

    await userEvent.click(input)
    await userEvent.paste('a'.repeat(MESSAGE_MAX_LENGTH + 1))
    await userEvent.keyboard('{Enter}')

    expect(screen.getByRole('alert')).toHaveTextContent(`ne peut pas dépasser ${MESSAGE_MAX_LENGTH}`)
    expect(input).toHaveAttribute('aria-describedby', expect.stringContaining(screen.getByRole('alert').id))
    expect(onSend).not.toHaveBeenCalled()

    // typing again clears the error
    await userEvent.type(input, '{Backspace}')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
