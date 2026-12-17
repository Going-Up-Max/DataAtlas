import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './States';

interface Props {
  children: ReactNode;
  /** Changing this value clears a previous error (used to reset on navigation). */
  resetKey?: string;
}
interface State {
  error: Error | null;
  key?: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey };
    return null;
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Local console only: DataAtlas sends nothing to any server.
    console.error('DataAtlas render error', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container-x py-16">
          <ErrorState
            title="This page failed to load"
            action={
              <button className="btn-ghost" onClick={() => window.location.reload()}>
                Reload
              </button>
            }
          >
            An unexpected error occurred. Nothing was sent anywhere; reloading usually fixes it. If it keeps happening, please report it from the Contact page.
          </ErrorState>
        </div>
      );
    }
    return this.props.children;
  }
}
