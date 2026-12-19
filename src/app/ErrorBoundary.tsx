import i18n from 'i18next';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { buttonClass } from '@/ui/Button';
import { Sheet } from '@/ui/Page';

/**
 * Catches whatever goes wrong while a screen is drawn: a part of the app that could not be loaded, storage the browser
 * refuses, a mistake in the code. The worst case is then one calm page with a way on, never a blank one.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    // Plain links that load the page anew: whatever broke is started again from nothing.
    return (
      <main className="pt-[env(safe-area-inset-top)]">
        <Sheet className="py-16">
          <div role="alert" className="card md:p-10">
            <h1>{i18n.t('error.title')}</h1>
            <p className="mt-3 text-muted">{i18n.t('error.text')}</p>
            <p className="mt-8 flex flex-wrap items-center gap-3">
              <a href={window.location.href} className={buttonClass('primary')}>{i18n.t('error.reload')}</a>
              <a href="/" className="chip">{i18n.t('common.overview')}</a>
            </p>
          </div>
        </Sheet>
      </main>
    );
  }
}
