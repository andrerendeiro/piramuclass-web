import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data, moeda } from '../lib/formato.js';

const STATUS = {
  planejada: 'Planejada',
  inscricoes_abertas: 'Inscrições abertas',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

const VAZIO = {
  curso_id: '',
  codigo: '',
  professor_nome: '',
  modalidade: 'presencial',
  local: '',
  data_inicio: '',
  data_fim: '',
  dias_semana: '',
  horario: '',
  vagas: 12,
  valor: 380,
  status: 'planejada',
};

export default function Turmas() {
  const [turmas, setTurmas] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    const [t, c] = await Promise.all([
      supabase
        .from('turmas')
        .select('*, cursos(titulo, carga_horaria)')
        .order('criado_em', { ascending: false }),
      supabase.from('cursos').select('id, titulo').order('titulo'),
    ]);
    if (t.error || c.error) {
      setErro((t.error || c.error).message);
    } else {
      setTurmas(t.data || []);
      setCursos(c.data || []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNova() {
    setForm({ ...VAZIO, curso_id: cursos[0]?.id || '' });
  }

  function abrirEdicao(t) {
    setForm({
      id: t.id,
      curso_id: t.curso_id,
      codigo: t.codigo || '',
      professor_nome: t.professor_nome || '',
      modalidade: t.modalidade,
      local: t.local || '',
      data_inicio: t.data_inicio || '',
      data_fim: t.data_fim || '',
      dias_semana: t.dias_semana || '',
      horario: t.horario || '',
      vagas: t.vagas,
      valor: t.valor,
      status: t.status,
    });
  }

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.curso_id) return;
    setSalvando(true);
    setErro('');

    const corpo = {
      curso_id: form.curso_id,
      codigo: form.codigo?.trim() || '',
      professor_nome: form.professor_nome?.trim() || '',
      modalidade: form.modalidade,
      local: form.local?.trim() || '',
      data_inicio: form.data_inicio || null,
      data_fim: form.data_fim || null,
      dias_semana: form.dias_semana?.trim() || '',
      horario: form.horario?.trim() || '',
      vagas: Number(form.vagas) || 0,
      valor: Number(form.valor) || 0,
      status: form.status,
    };

    const resposta = form.id
      ? await supabase.from('turmas').update(corpo).eq('id', form.id)
      : await supabase.from('turmas').insert(corpo);

    setSalvando(false);
    if (resposta.error) {
      setErro(resposta.error.message);
      return;
    }
    setForm(null);
    carregar();
  }

  async function excluir(t) {
    if (!confirm(`Excluir a turma ${t.codigo || ''}?`)) return;
    const { error } = await supabase.from('turmas').delete().eq('id', t.id);
    if (error) {
      setErro(
        error.code === '23503'
          ? 'Esta turma tem matrículas ligadas a ela e não pode ser excluída.'
          : error.message
      );
      return;
    }
    carregar();
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold text-verde-escuro">Turmas</h1>
        <button
          onClick={abrirNova}
          disabled={cursos.length === 0}
          className="btn btn-primario"
        >
          {cursos.length === 0 ? 'Cadastre um curso primeiro' : 'Nova turma'}
        </button>
      </div>

      {erro && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {erro}
        </div>
      )}

      {form && (
        <form onSubmit={salvar} className="card mb-6">
          <div className="grid gap-x-4 md:grid-cols-2">
            <label className="campo">
              <span className="rotulo">Curso</span>
              <select value={form.curso_id} onChange={(e) => mudar('curso_id', e.target.value)}>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Código da turma</span>
              <input value={form.codigo || ''} onChange={(e) => mudar('codigo', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">Professor</span>
              <input
                value={form.professor_nome || ''}
                onChange={(e) => mudar('professor_nome', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Modalidade</span>
              <select
                value={form.modalidade}
                onChange={(e) => mudar('modalidade', e.target.value)}
              >
                <option value="presencial">Presencial</option>
                <option value="online">Online</option>
              </select>
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Local</span>
              <input value={form.local || ''} onChange={(e) => mudar('local', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">Data de início</span>
              <input
                type="date"
                value={form.data_inicio || ''}
                onChange={(e) => mudar('data_inicio', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Data de fim</span>
              <input
                type="date"
                value={form.data_fim || ''}
                onChange={(e) => mudar('data_fim', e.target.value)}
              />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Dias da semana</span>
              <input
                value={form.dias_semana || ''}
                onChange={(e) => mudar('dias_semana', e.target.value)}
                placeholder="Ex.: Segunda, quarta e sexta"
              />
            </label>
            <label className="campo">
              <span className="rotulo">Horário</span>
              <input
                value={form.horario || ''}
                onChange={(e) => mudar('horario', e.target.value)}
                placeholder="19h às 21h30"
              />
            </label>
            <label className="campo">
              <span className="rotulo">Vagas</span>
              <input
                type="number"
                value={form.vagas ?? 12}
                onChange={(e) => mudar('vagas', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Valor (R$)</span>
              <input
                type="number"
                step="0.01"
                value={form.valor ?? 380}
                onChange={(e) => mudar('valor', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Status</span>
              <select value={form.status} onChange={(e) => mudar('status', e.target.value)}>
                {Object.entries(STATUS).map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secundario">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={salvando}>
              {salvando ? 'Salvando…' : form.id ? 'Salvar alterações' : 'Criar turma'}
            </button>
          </div>
        </form>
      )}

      {carregando ? (
        <p className="text-sm text-grafite/50">Carregando turmas…</p>
      ) : turmas.length === 0 ? (
        <div className="card">
          <p className="text-sm text-grafite/50">
            Nenhuma turma ainda. Clique em <strong>Nova turma</strong>. O curso precisa estar
            cadastrado antes.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {turmas.map((t) => (
            <div key={t.id} className="card">
              <div className="flex justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-verde-escuro">
                    {t.cursos?.titulo || 'Curso removido'}
                  </div>
                  <div className="mt-0.5 text-xs text-grafite/60">
                    {t.codigo || 'sem código'} · {t.professor_nome || 'sem professor'}
                  </div>
                </div>
                <span className="badge self-start">{STATUS[t.status]}</span>
              </div>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-grafite/50">Período</dt>
                <dd>
                  {data(t.data_inicio)} a {data(t.data_fim)}
                </dd>
                <dt className="text-grafite/50">Dias</dt>
                <dd>
                  {t.dias_semana || '—'} · {t.horario || '—'}
                </dd>
                <dt className="text-grafite/50">Vagas</dt>
                <dd>{t.vagas}</dd>
                <dt className="text-grafite/50">Valor</dt>
                <dd>{moeda(t.valor)}</dd>
              </dl>
              <div className="mt-3 flex justify-end gap-3 border-t border-borda pt-3 text-xs">
                <button onClick={() => abrirEdicao(t)} className="text-ciano hover:underline">
                  editar
                </button>
                <button onClick={() => excluir(t)} className="text-erro hover:underline">
                  excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}