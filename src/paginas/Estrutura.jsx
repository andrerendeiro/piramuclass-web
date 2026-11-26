import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { MENU } from '../lib/formato.js';
import Painel from './Painel.jsx';
import Cursos from './Cursos.jsx';
import Turmas from './Turmas.jsx';
import Alunos from './Alunos.jsx';
import Matriculas from './Matriculas.jsx';
import Financeiro from './Financeiro.jsx';
import Presenca from './Presenca.jsx';
import Materiais from './Materiais.jsx';
import Certificados from './Certificados.jsx';
import Configuracoes from './Configuracoes.jsx';

export default function Estrutura({ sessao }) {
  const [tela, setTela] = useState('Painel');
  const [nome, setNome] = useState(sessao?.user?.email || '');
  const [escuro, setEscuro] = useState(() => localStorage.getItem('pir.tema') === 'escuro');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', escuro);
    localStorage.setItem('pir.tema', escuro ? 'escuro' : 'claro');
  }, [escuro]);

  useEffect(() => {
    let ativo = true;
    supabase
      .from('perfis')
      .select('nome')
      .eq('id', sessao.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo && data?.nome) setNome(data.nome);
      });
    return () => {
      ativo = false;
    };
  }, [sessao]);

  async function sair() {
    await supabase.auth.signOut();
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden md:flex-row">
      <aside
        className="flex shrink-0 flex-col border-b md:h-screen md:w-64 md:border-b-0 md:border-r"
        style={{ background: 'var(--cor-card)', borderColor: 'var(--cor-borda)' }}
      >
        <div
          className="flex shrink-0 items-center gap-3 border-b p-5"
          style={{ borderColor: 'var(--cor-borda)' }}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-verde-escuro">
            <span className="text-lg font-bold text-limao">P</span>
          </div>
          <div>
            <div
              className="text-[15px] font-bold leading-none tracking-wider"
              style={{ color: 'var(--cor-titulo)' }}
            >
              PIRAMUCLASS
            </div>
            <div className="mt-1 text-[10px] lowercase tracking-wide" style={{ color: 'var(--cor-suave)' }}>
              aprender. experimentar. criar.
            </div>
          </div>
        </div>

        <nav className="flex flex-wrap p-2 md:block md:flex-1 md:overflow-y-auto md:py-3">
          {MENU.map((item) => (
            <button
              key={item.nome}
              onClick={() => setTela(item.nome)}
              className={[
                'block w-auto rounded-lg px-3 py-2 text-left text-[13px] font-medium md:w-full md:rounded-none md:px-5 md:py-2.5 md:text-sm',
                tela === item.nome
                  ? 'bg-ambar/20 font-semibold'
                  : 'hover:brightness-95',
              ].join(' ')}
              style={{
                color: tela === item.nome ? '#F2AD0D' : 'var(--cor-texto)',
              }}
            >
              <span className="mr-2 inline-block w-[18px] text-center text-[15px]" style={{ opacity: 0.75 }}>
                {item.icone}
              </span>
              {item.nome}
            </button>
          ))}
        </nav>

        <div className="shrink-0 border-t p-4" style={{ borderColor: 'var(--cor-borda)' }}>
          <div className="truncate text-sm font-medium" style={{ color: 'var(--cor-titulo)' }}>
            {nome}
          </div>
          <div className="mb-3 text-xs capitalize" style={{ color: 'var(--cor-suave)' }}>
            administrador
          </div>
          <button onClick={sair} className="btn-secundario w-full">
            Sair
          </button>
          <button
            onClick={() => setEscuro((v) => !v)}
            className="btn-secundario mt-2 w-full"
            type="button"
          >
            {escuro ? '☀ Modo claro' : '☾ Modo escuro'}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-5 md:p-10">
        {tela === 'Painel' && <Painel />}
        {tela === 'Cursos' && <Cursos />}
        {tela === 'Turmas' && <Turmas />}
        {tela === 'Alunos' && <Alunos />}
        {tela === 'Matrículas' && <Matriculas />}
        {tela === 'Financeiro' && <Financeiro />}
        {tela === 'Presença' && <Presenca />}
        {tela === 'Materiais' && <Materiais />}
        {tela === 'Certificados' && <Certificados />}
        {tela === 'Configurações' && <Configuracoes />}
      </main>
    </div>
  );
}