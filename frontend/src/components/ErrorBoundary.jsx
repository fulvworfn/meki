import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Meki — error capturado por ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-root">
          <div className="app-shell">
            <div className="screen" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh', textAlign: 'center', gap: 16 }}>
              <h1 className="display" style={{ fontSize: 22 }}>Algo no cargó bien</h1>
              <p className="muted">
                Pasó algo inesperado en esta pantalla. Tus datos están a salvo, solo hace falta recargar.
              </p>
              <button className="btn btn-primary" onClick={() => window.location.reload()}>
                Recargar Meki
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
