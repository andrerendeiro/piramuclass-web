import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data } from '../lib/formato.js';

const DIAS_NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const DIAS_ABREV = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const CORES = {
  presente: { fundo: '#1E3219', texto: '#FFFFFF' },
  ausente: { fundo: '#C00000', texto: '#FFFFFF' },
  justificado: { fundo: '#F2AD0D', texto: '#1E3219' },
};

function diasDaSemanaDe(texto) {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const achados = [];
  DIAS_NOMES.forEach((nome, i) => {
    const limpo = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (t.includes(limpo) && !achados.includes(i)) achados.push(i);
  });
  DIAS_ABREV.forEach((abrev, i) => {
    const limpo = abrev.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (new RegExp('\\b' + limpo + '\\b').test(t) && !achados.includes(i)) achados.push(i);
  });
  return achados.sort((a, b) => a - b);
}

export default function Presenca() {
  const [turmas, setTurmas] = useState([]);
  const [turmaId, setTurmaId] = useState('');
  const [aulas, setAulas] = useState([]);
  const [aulaId, setAulaId] = useState('');
  const [alunos, setAlunos] = useState([]);
  const [todasPresencas, setTodasPresencas] = useState([]);
  const [presencas, setPresencas] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    async function carregarTurmas() {
      setCarregando(true);
      const { data: t, error } = await supabase
        .from('turmas')
        .select('id, codigo, dias_semana, data_inicio, data_fim, cursos(titulo)')
        .order('criado_em', { ascending: false });
      if (error) setErro(error.message);
      else {
        setTurmas(t || []);
        if (t && t.length > 0) setTurmaId(t[0].id);
      }
      setCarregando(false);
    }
    carregarTurmas();
  }, []);

  useEffect(() => {
    if (!turmaId) return;
    async function carregarTudo() {
      setErro('');
      const [{ data: a }, { data: m }] = await Promise.all([
        supabase
          .from('aulas')
          .select('id, data, tema')
          .eq('turma_id', turmaId)
          .order('data', { ascending: true }),
        supabase
          .from('matriculas')
          .select('alunos(id, nome)')
          .eq('turma_id', turmaId)
          .in('status', ['confirmada', 'concluida']),
      ]);
      const listaAulas = a || [];
      setAulas(listaAulas);
      setAulaId(listaAulas.length > 0 ? listaAulas[0].id : '');
      setAlunos((m || []).map((x) => x.alunos).filter(Boolean));

      if (listaAulas.length > 0) {
        const { data: p } = await supabase
          .from('presencas')
          .select('aula_id, aluno_id, situacao')
          .in('aula_id', listaAulas.map((x) => x.id));
        setTodasPresencas(p || []);
      } else {
        setTodasPresencas([]);
      }
    }
    carregarTudo();
  }, [turmaId]);

  useEffect(() => {
    if (!aulaId) {
      setPresencas({});
      return;
    }
    const mapa = {};
    todasPresencas
      .filter((p) => p.aula_id === aulaId)
      .forEach((p) => {
        mapa[p.aluno_id] = p.situacao;
      });
    setPresencas(mapa);
  }, [aulaId, todasPresencas]);

  async function gerarAulas() {
    const turma = turmas.find((t) => t.id === turmaId);
    if (!turma) return;
    if (!turma.data_inicio || !turma.data_fim) {
      setErro('A turma precisa de data de início e fim.');
      return;
    }
    const dias = diasDaSemanaDe(turma.dias_semana);
    if (dias.length === 0) {
      setErro('Preencha "Dias da semana" na turma (ex.: Segunda, quarta e sexta, ou Sábados).');
      return;
    }
    setGerando(true);
    setErro('');

    const inicio = new Date(turma.data_inicio + 'T12:00:00');
    const fim = new Date(turma.data_fim + 'T12:00:00');
    const novas = [];
    const d = new Date(inicio);
    while (d <= fim) {
      if (dias.includes(d.getDay())) {
        const iso = d.toISOString().slice(0, 10);
        if (!aulas.some((a) => a.data === iso)) {
          novas.push({
            turma_id: turmaId,
            data: iso,
            tema: 'Aula ' + (aulas.length + novas.length + 1),
          });
        }
      }
      d.setDate(d.getDate() + 1);
    }

    if (novas.length === 0) {
      setGerando(false);
      alert('Nenhuma aula nova a criar. As aulas dos dias marcados já existem.');
      return;
    }

    const { error } = await supabase.from('aulas').insert(novas);
    setGerando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    const { data: a } = await supabase
      .from('aulas')
      .select('id, data, tema')
      .eq('turma_id', turmaId)
      .order('data', { ascending: true });
    setAulas(a || []);
    if (a && a.length > 0) setAulaId(a[0].id);
    alert(
      novas.length +
        ' aula(s) criada(s) nos dias: ' +
        dias.map((x) => DIAS_ABREV[x]).join(', ') +
        '.'
    );
  }

  async function marcar(alunoId, situacao) {
    if (!aulaId) return;
    setPresencas((p) => ({ ...p, [alunoId]: situacao }));
    const { error } = await supabase.from('presencas').upsert(
      { aula_id: aulaId, aluno_id: alunoId, situacao },
      { onConflict: 'aula_id,aluno_id' }
    );
    if (error) {
      setErro(error.message);
      return;
    }
    setTodasPresencas((lista) => {
      const outras = lista.filter((p) => !(p.aula_id === aulaId && p.aluno_id === alunoId));
      return [...outras, { aula_id: aulaId, aluno_id: alunoId, situacao }];
    });
  }

  const turmaAtual = turmas.find((t) => t.id === turmaId);

  function percentual(alunoId) {
    const total = aulas.length;
    if (total === 0) return 0;
    const presentes = todasPresencas.filter(
      (p) => p.aluno_id === alunoId && p.situacao === 'presente'
    ).length;
    return Math.round((presentes / total) * 100);
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-[22px] font-semibold texto-titulo">Presença</h1>
      </div>

      {erro && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {erro}
        </div>
      )}

      {carregando ? (
        <p className="text-sm texto-suave">Carregando turmas…</p>
      ) : turmas.length === 0 ? (
        <div className="card">
          <p className="text-sm texto-suave">Cadastre uma turma para ver presença.</p>
        </div>
      ) : (
        <>
          <div className="card mb-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="campo mb-0">
                <span className="rotulo">Turma</span>
                <select value={turmaId} onChange={(e) => setTurmaId(e.target.value)}>
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {(t.codigo || 'sem código') + ' — ' + (t.cursos?.titulo || '')}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={gerarAulas} className="btn btn-secundario" disabled={gerando}>
                {gerando ? 'Gerando…' : 'Gerar aulas da turma'}
              </button>
            </div>
            {turmaAtual && (
              <p className="mt-3 text-xs texto-suave">
                Dias da semana cadastrados:{' '}
                <strong className="text-verde-escuro dark:text-limao">
                  {turmaAtual.dias_semana || '—'}
                </strong>
              </p>
            )}
            {aulas.length === 0 ? (
              <p className="mt-3 text-sm texto-suave">
                Nenhuma aula ainda. Clique em <strong className="texto-titulo">Gerar aulas da turma</strong>.
              </p>
            ) : (
              <label className="campo mt-4 max-w-xs">
                <span className="rotulo">Aula</span>
                <select value={aulaId} onChange={(e) => setAulaId(e.target.value)}>
                  {aulas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {data(a.data)} — {a.tema || 'Aula'}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {aulaId && (
            <div className="card mb-4">
              {alunos.length === 0 ? (
                <p className="text-sm texto-suave">Nenhum aluno matriculado nesta turma.</p>
              ) : (
                alunos.map((a) => {
                  const s = presencas[a.id] || '';
                  return (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-b-0"
                      style={{ borderColor: 'var(--cor-borda)' }}
                    >
                      <strong className="texto-titulo">{a.nome}</strong>
                      <div className="flex flex-wrap gap-1.5">
                        {['presente', 'ausente', 'justificado'].map((op) => {
                          const ativo = s === op;
                          const cor = CORES[op];
                          return (
                            <button
                              key={op}
                              onClick={() => marcar(a.id, op)}
                              style={{
                                backgroundColor: ativo ? cor.fundo : 'transparent',
                                color: ativo ? cor.texto : 'var(--cor-texto)',
                                border: `1px solid ${ativo ? cor.fundo : 'var(--cor-borda)'}`,
                              }}
                              className="rounded-full px-3 py-1.5 text-xs font-medium"
                            >
                              {op}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {aulas.length > 0 && alunos.length > 0 && (
            <div className="card">
              <strong className="texto-titulo">Percentual de presença</strong>
              <table className="tabela mt-3">
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>Aulas</th>
                    <th>Percentual</th>
                  </tr>
                </thead>
                <tbody>
                  {alunos.map((a) => {
                    const pct = percentual(a.id);
                    return (
                      <tr key={a.id}>
                        <td>{a.nome}</td>
                        <td>{aulas.length}</td>
                        <td>
                          <strong
                            className={
                              pct >= 75
                                ? 'text-verde-escuro dark:text-limao'
                                : 'text-erro'
                            }
                          >
                            {pct}%
                          </strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}