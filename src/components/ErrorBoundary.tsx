import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app-shell">
        <h1 className="screen-title">Something went sideways</h1>
        <p className="lede">The game hit a snag. Reload and you should be back at the table.</p>
        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={() => window.location.reload()}
        >
          Reload
        </button>
      </main>
    )
  }
}
