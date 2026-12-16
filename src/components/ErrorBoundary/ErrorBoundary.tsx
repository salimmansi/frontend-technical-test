import { Component, type ErrorInfo, type ReactNode } from 'react'
import { EmptyState } from '../EmptyState/EmptyState'
import styles from './ErrorBoundary.module.css'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

/**
 * Last safety net: a bug in any component shows a friendly screen instead of
 * a blank page. (Error boundaries still require a class component in React.)
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // In production this is where the error would be sent to a monitoring
    // tool (Sentry, Datadog...) with the component stack.
    console.error('Unexpected UI error', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className={styles.fallback}>
        <EmptyState title="Oups, quelque chose s'est mal passé">
          <p>Une erreur inattendue est survenue. Rechargez la page pour continuer.</p>
          <button type="button" className={styles.reload} onClick={() => window.location.reload()}>
            Recharger la page
          </button>
        </EmptyState>
      </div>
    )
  }
}
