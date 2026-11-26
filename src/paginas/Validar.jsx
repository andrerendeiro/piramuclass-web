import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data } from '../lib/formato.js';

export default function Validar() {
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [consultando, setConsultando] = useState(false);
  const [buscou, setBuscou] = useState(false);

  async function consultar(c) {
    const limpo = String(c || '').trim().toUpperCase();
    if (!limpo) return;
    setConsultando(true);
    setErro('');
    setResultado(null);
    setBuscou(true);

    const { data: registro, error } = await supabase
      .from('validar_certificado')
      .select('*')
      .eq('codigo', limpo)
      .maybeSingle();

    setConsultando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    setResultado(registro || null);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get('codigo');
    if (c) {
      setCodigo(c);
      consultar(c);
    }
  }, []);

  return (
    <div className="flex min-h-full items-start justify-center p-4 py-12">
      <div className="w-full max-w-xl">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-verde-escuro">
            <span className="text-xl font-bold text-limao">P</span>
          </div>
          <div>
            <div className="text-lg font-bold tracking-widest text-verde-escuro">PIRAMUCLASS</div>
            <div className="text-[11px] uppercase tracking-widest text-grafite/55">
              validação de certificado
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            consultar(codigo);
          }}
          className="card"
        >
          <label className="campo">
            <span className="rotulo">Código do certificado</span>
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="PIR-XXXX-XXXX"
              autoFocus
            />
          </label>
          <button type="submit" className="btn btn-primario w-full" disabled={consultando}>
            {consultando ? 'Consultando…' : 'Verificar'}
          </button>
        </form>

        {erro && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {erro}
          </div>
        )}

        {buscou && !consultando && !erro && !resultado && (
          <div className="mt-4 rounded-lg border border-ambar/60 bg-ambar/10 px-5 py-4 text-sm">
            <strong className="text-verde-escuro">Certificado não encontrado.</strong>
            <p className="mt-1 text-grafite/70">
              Confira se o código foi digitado exatamente como está no documento.
            </p>
          </div>
        )}

        {resultado && (
          <div
            className={[
              'mt-4 rounded-lg border px-5 py-5',
              resultado.cancelado
                ? 'border-red-200 bg-red-50'
                : 'border-verde-escuro/30 bg-verde-escuro/5',
            ].join(' ')}
          >
            <div className="mb-4 flex items-center gap-2">
              <span
                className={[
                  'flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold',
                  resultado.cancelado ? 'bg-erro text-white' : 'bg-verde-escuro text-limao',
                ].join(' ')}
              >
                {resultado.cancelado ? '✕' : '✓'}
              </span>
              <strong className={resultado.cancelado ? 'text-erro' : 'text-verde-escuro'}>
                {resultado.cancelado ? 'Certificado cancelado' : 'Certificado autêntico'}
              </strong>
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-grafite/50">Aluno</dt>
              <dd className="font-medium text-verde-escuro">{resultado.aluno_nome}</dd>
              <dt className="text-grafite/50">Curso</dt>
              <dd>{resultado.curso_titulo}</dd>
              <dt className="text-grafite/50">Carga horária</dt>
              <dd>{resultado.carga_horaria} horas</dd>
              <dt className="text-grafite/50">Turma</dt>
              <dd>{resultado.turma_codigo || '—'}</dd>
              <dt className="text-grafite/50">Período</dt>
              <dd>
                {data(resultado.data_inicio)} a {data(resultado.data_fim)}
              </dd>
              <dt className="text-grafite/50">Frequência</dt>
              <dd>{resultado.percentual}%</dd>
              <dt className="text-grafite/50">Emitido em</dt>
              <dd>{data(resultado.emitido_em)}</dd>
              <dt className="text-grafite/50">Código</dt>
              <dd className="font-mono text-xs tracking-widest">{resultado.codigo}</dd>
            </dl>
          </div>
        )}

        <p className="mt-8 text-center text-[11px] text-grafite/40">
          PIRAMUCLASS · aprender. experimentar. criar.
        </p>
      </div>
    </div>
  );
}