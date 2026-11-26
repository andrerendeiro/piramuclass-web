import { useEffect, useState } from 'react';
import { supabase, faltamVariaveis } from './lib/supabase.js';
import TelaConfigurar from './paginas/TelaConfigurar.jsx';
import TelaLogin from './paginas/TelaLogin.jsx';
import Estrutura from './paginas/Estrutura.jsx';
import Validar from './paginas/Validar.jsx';

export default function App() {
  const [sessao, setSessao] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const rotaValidador = window.location.pathname.replace(/\/+$/, '') === '/validar';

  useEffect(() => {
    if (rotaValidador) return;

    const { data: inscricao } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao);
      setCarregando(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });
    return () => {
      inscricao?.subscription?.unsubscribe?.();
    };
  }, [rotaValidador]);

  if (rotaValidador) return <Validar />;

  if (faltamVariaveis) return <TelaConfigurar />;

  if (carregando) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <p className="text-sm text-grafite/50">Carregando…</p>
      </div>
    );
  }

  if (!sessao) return <TelaLogin />;
  return <Estrutura sessao={sessao} />;
}