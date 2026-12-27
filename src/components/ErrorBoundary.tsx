import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { isWorkspacePath } from '@/lib/workspace-path';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const moduleUnavailable = /dynamically imported module|importing a module script failed|loading chunk|module script.*failed/i
        .test(this.state.error?.message ?? '');
      return (
        <div className={`min-h-screen flex items-center justify-center p-6 ${isWorkspacePath(window.location.pathname) ? 'bg-background' : 'marketing-page'}`}>
          <div role="alert" className="min-w-0 text-center max-w-md space-y-4">
            <h1 className="text-2xl font-bold text-foreground">Något gick fel</h1>
            <p className="text-muted-foreground text-sm">
              {moduleUnavailable
                ? 'Sidan kunde inte hämtas. Kontrollera internetanslutningen och ladda om sidan.'
                : 'Vi kunde inte visa sidan. Försök igen eller ladda om sidan.'}
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <Button onClick={() => window.location.reload()}>
                Ladda om sidan
              </Button>
              {!moduleUnavailable && <Button variant="outline" onClick={() => { this.setState({ hasError: false, error: null }); }}>
                Försök igen
              </Button>}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
