import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CollectionProvider } from './context/CollectionContext';
import { Layout } from './components/layout/Layout';
import { LoginView } from './views/LoginView';
import { PublicItemView } from './views/PublicItemView';

const MainApp: React.FC = () => {
  const { user, isDemo, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-300 flex items-center justify-center text-xs font-semibold">
        Verificando sessão segura...
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return (
    <CollectionProvider key={isDemo ? 'demo-session' : user.id}>
      <Layout />
    </CollectionProvider>
  );
};

export function App() {
  const publicRouteMatch =
    typeof window !== 'undefined'
      ? window.location.pathname.match(/^\/public\/item\/([a-zA-Z0-9_-]+)\/?$/)
      : null;

  if (publicRouteMatch && publicRouteMatch[1]) {
    return <PublicItemView publicId={decodeURIComponent(publicRouteMatch[1])} />;
  }

  return (
    <AuthProvider>
      <ThemeProvider>
        <MainApp />
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
