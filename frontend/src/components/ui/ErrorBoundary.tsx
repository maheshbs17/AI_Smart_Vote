import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "./Button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("UI ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
          <h2 className="font-heading text-2xl font-bold text-dark-olive">
            Something went wrong
          </h2>
          <p className="mt-2 max-w-md text-sm text-dark-olive/75">
            {this.state.message || "An unexpected rendering error occurred."}
          </p>
          <Button
            className="mt-6"
            onClick={() => this.setState({ hasError: false, message: "" })}
            variant="primary"
          >
            Try again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
