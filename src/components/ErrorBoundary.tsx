import React from 'react'

interface Props {
  children?: React.ReactNode
  // another page gets another try
  resetKey?: string
}

class ErrorBoundary extends React.Component<Props, { error: Error | null }> {
  declare props: Props
  declare setState: (state: { error: Error | null }) => void

  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(error, errorInfo)
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    const { error } = this.state
    if (!error) {
      return this.props.children
    }
    return (
      <div className="plain-message">
        <h1>This part of the page stopped working</h1>
        <p>Reloading often helps.</p>
        <div className="actions">
          <button
            type="button"
            className="btn main"
            onClick={() => window.location.reload()}
          >
            Reload this page
          </button>
        </div>
        <details className="technical">
          <summary>Technical details</summary>
          <p>{error.message}</p>
        </details>
      </div>
    )
  }
}

export default ErrorBoundary
