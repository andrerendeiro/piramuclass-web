import { useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function TelaLogin() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro('');
    setEntrando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setEntrando(false);
    if (error) {
      setErro('Não consegui entrar. Confira o e-mail e a senha.');
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <form onSubmit={entrar} className="card w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-verde-escuro">
            <span className="text-lg font-bold text-limao">P</span>
          </div>
          <div>
            <div className="text-base font-bold tracking-wider text-verde-escuro">
              PIRAMUCLASS
            </div>
            <div className="text-xs text-grafite/55">Sistema de gestão</div>
          </div>
        </div>

        <label className="campo">
          <span className="rotulo">E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label className="campo">
          <span className="rotulo">Senha</span>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {erro && (
          <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{erro}</p>
        )}

        <button type="submit" className="btn btn-primario w-full" disabled={entrando}>
          {entrando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}