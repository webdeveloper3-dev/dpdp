import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Button from "./Button";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unexpected rendering error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] flex flex-col items-center justify-center p-8 text-center bg-surface border border-hairline rounded-xl m-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h3 className="text-[16px] font-semibold text-ink-primary">Something went wrong</h3>
          <p className="text-[13px] text-ink-muted max-w-md mt-1">{this.state.message}</p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => this.setState({ hasError: false, message: "" })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry View
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
