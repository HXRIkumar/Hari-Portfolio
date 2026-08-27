'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Rendered in place of `children` once an error has been caught. */
  fallback?: ReactNode
  /**
   * Called on catch. Use it to lift the failure into parent state when the parent
   * needs to swap layout wholesale rather than patch a hole in its tree.
   */
  onError?: (error: Error, info: ErrorInfo) => void
}

interface ErrorBoundaryState {
  failed: boolean
}

/**
 * Minimal class error boundary — still the only way to catch a render/commit
 * throw in React. `<Suspense>` handles *pending*, not *thrown*, so a rejected
 * `useGLTF` (missing or corrupt GLB) would otherwise escape to the route error
 * page and take the whole route down with it. See app/error.tsx for that net.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack)
    this.props.onError?.(error, info)
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null
    return this.props.children
  }
}
