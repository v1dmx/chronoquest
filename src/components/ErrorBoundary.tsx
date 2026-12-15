import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : 'Неожиданная ошибка интерфейса';
    return { hasError: true, message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-2xl mx-auto my-8 p-6 border-2 border-[#8A1C17] bg-[#F7F0E0] text-[#1D150E] space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs uppercase font-bold text-[#8A1C17]">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{this.props.fallbackTitle || 'Сбой архивного модуля'}</span>
          </div>
          <p className="text-sm text-[#3A2E23] leading-relaxed">
            Раздел временно остановлен для защиты данных: {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Повторить загрузку модуля</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
