import { Component, type ReactNode } from "react";
import { CORRUPT_KEY, SAVE_KEY } from "../app/persistence";

interface AppBoundaryState {
  failed: boolean;
}

/** Last-resort safety net around the app: prevents a render-time error from
 * leaving an installed Home Screen PWA stuck on a blank screen. */
export class AppErrorBoundary extends Component<
  { children: ReactNode },
  AppBoundaryState
> {
  state: AppBoundaryState = { failed: false };

  static getDerivedStateFromError(): AppBoundaryState {
    return { failed: true };
  }

  private resetSave = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw !== null) {
        try {
          localStorage.setItem(CORRUPT_KEY, raw);
        } catch {
          /* storage full: still clear the bad save */
        }
      }
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* storage unavailable */
    }
    location.reload();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="app">
        <section className="recovery" role="alert">
          <h1>
            Something went
            <br />
            sideways.
          </h1>
          <p>The table hit an unexpected snag. Reload to jump back in.</p>
          <button
            type="button"
            className="primary"
            onClick={() => location.reload()}
          >
            Reload game
          </button>
          <button
            type="button"
            className="text-button"
            onClick={this.resetSave}
          >
            Reset saved game
          </button>
        </section>
      </main>
    );
  }
}

interface MomentBoundaryProps {
  resetKey: string;
  onError: () => void;
  children: ReactNode;
}

/** Isolates decorative full-screen moment views so a render glitch skips the
 * moment cleanly instead of crashing the live game underneath. */
export class MomentErrorBoundary extends Component<
  MomentBoundaryProps,
  { failedKey: string | null }
> {
  state = { failedKey: null as string | null };

  static getDerivedStateFromError(): { failedKey: string | null } {
    return { failedKey: "__pending__" };
  }

  componentDidCatch() {
    this.setState({ failedKey: this.props.resetKey });
    this.props.onError();
  }

  render() {
    if (
      this.state.failedKey === "__pending__" ||
      this.state.failedKey === this.props.resetKey
    ) {
      return null;
    }
    return this.props.children;
  }
}
