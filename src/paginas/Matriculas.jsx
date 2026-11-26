import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data, hojeISO, moeda } from '../lib/formato.js';

const STATUS = {
  pre_inscrita: 'Pré-inscrita',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  concluida: 'Concluída',
};

const FORMAS = ['pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'boleto', 'transferencia'];

const VAZIO = {
  aluno_id: '',
  turma_id: '',
  data_matricula: hojeISO(),
  valor: 380,
  desconto: 0,
  parcelas: 1,
  forma_pagamento: 'pix',
  status: 'confirmada',
  pago_antecipado: 'nao',
  data_pagamento: hojeISO(),
};

export default function Matriculas() {
  const [lista, setLista] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    const [m, a, t] = await Promise.all([
      supabase
        .from('matriculas')
        .select('*, alunos(nome), turmas(codigo, cursos(titulo))')
        .order('criado_em', { ascending: false }),
      supabase.from('alunos').select('id, nome').eq('arquivado', false).order('nome'),
      supabase
        .from('turmas')
        .select('id, codigo, vagas, valor, cursos(titulo)')
        .order('criado_em', { ascending: false }),
    ]);
    const primeiro = [m, a, t].find((r) => r.error);
    if (primeiro) {
      setErro(primeiro.error.message);
    } else {
      setLista(m.data || []);
      setAlunos(a.data || []);
      setTurmas(t.data || []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNova() {
    const primeiraTurma = turmas[0];
    setForm({
      ...VAZIO,
      aluno_id: alunos[0]?.id || '',
      turma_id: primeiraTurma?.id || '',
      valor: primeiraTurma?.valor ?? 380,
    });
  }

  function abrirEdicao(m) {
    setForm({
      id: m.id,
      aluno_id: m.aluno_id,
      turma_id: m.turma_id,
      data_matricula: m.data_matricula || hojeISO(),
      valor: m.valor,
      desconto: m.desconto,
      parcelas: m.parcelas,
      forma_pagamento: m.forma_pagamento || 'pix',
      status: m.status,
      pago_antecipado: 'nao',
      data_pagamento: hojeISO(),
    });
  }

  function mudar(campo, valor) {
    setForm((f) => {
      const novo = { ...f, [campo]: valor };
      if (campo === 'turma_id') {
        const t = turmas.find((x) => x.id === valor);
        if (t) novo.valor = t.valor;
      }
      return novo;
    });
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.aluno_id || !form.turma_id) return;
    setSalvando(true);
    setErro('');

    const turma = turmas.find((t) => t.id === form.turma_id);
    const jaPago =
      form.pago_antecipado === 'sim' &&
      (form.status === 'confirmada' || form.status === 'concluida');
    const dataPagto = form.data_pagamento || hojeISO();

    const corpoMatricula = {
      aluno_id: form.aluno_id,
      turma_id: form.turma_id,
      data_matricula: form.data_matricula || hojeISO(),
      valor: Number(form.valor) || 0,
      desconto: Number(form.desconto) || 0,
      parcelas: Number(form.parcelas) || 1,
      forma_pagamento: form.forma_pagamento,
      status: form.status,
    };

    let matriculaId = form.id;

    if (form.id) {
      const { error } = await supabase.from('matriculas').update(corpoMatricula).eq('id', form.id);
      if (error) {
        setSalvando(false);
        setErro(error.message);
        return;
      }
      const { error: erroDel } = await supabase
        .from('lancamentos')
        .delete()
        .eq('matricula_id', form.id)
        .eq('status', 'em_aberto');
      if (erroDel) {
        setSalvando(false);
        setErro(erroDel.message);
        return;
      }
    } else {
      const { data: criada, error } = await supabase
        .from('matriculas')
        .insert(corpoMatricula)
        .select('id')
        .single();
      if (error) {
        setSalvando(false);
        setErro(
          error.code === '23505'
            ? 'Este aluno já está matriculado nesta turma.'
            : error.message
        );
        return;
      }
      matriculaId = criada.id;
    }

    if (form.status === 'confirmada' || form.status === 'concluida') {
      const total = (Number(form.valor) || 0) - (Number(form.desconto) || 0);
      const n = Math.max(1, Number(form.parcelas) || 1);
      const base = Math.floor((total / n) * 100) / 100;
      const lancamentos = [];

      for (let i = 0; i < n; i++) {
        const venc = new Date();
        venc.setMonth(venc.getMonth() + i + 1);
        lancamentos.push({
          matricula_id: matriculaId,
          descricao: `${turma?.codigo || 'Turma'} · parcela ${i + 1}/${n}`,
          tipo: 'receita',
          categoria: 'curso',
          valor: i === n - 1 ? Math.round((total - base * (n - 1)) * 100) / 100 : base,
          vencimento: venc.toISOString().slice(0, 10),
          data_pagamento: jaPago ? dataPagto : null,
          status: jaPago ? 'pago' : 'em_aberto',
          forma_pagamento: form.forma_pagamento,
        });
      }

      const { error: erroLanc } = await supabase.from('lancamentos').insert(lancamentos);
      if (erroLanc) {
        setSalvando(false);
        setErro(erroLanc.message);
        return;
      }
    }

    setSalvando(false);
    setForm(null);
    carregar();
  }

  async function excluir(m) {
    if (!confirm('Excluir esta matrícula? As parcelas em aberto serão canceladas.')) return;
    const { error: erroLanc } = await supabase
      .from('lancamentos')
      .update({ status: 'cancelado' })
      .eq('matricula_id', m.id)
      .eq('status', 'em_aberto');
    if (erroLanc) {
      setErro(erroLanc.message);
      return;
    }
    const { error } = await supabase.from('matriculas').delete().eq('id', m.id);
    if (error) {
      setErro(error.message);
      return;
    }
    carregar();
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold texto-titulo">Matrículas</h1>
        <button
          onClick={abrirNova}
          disabled={alunos.length === 0 || turmas.length === 0}
          className="btn btn-primario"
        >
          {alunos.length === 0 || turmas.length === 0
            ? 'Precisa de aluno e turma'
            : 'Nova matrícula'}
        </button>
      </div>

      {erro && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {erro}
        </div>
      )}

      {form && (
        <form onSubmit={salvar} className="card mb-6">
          <div className="grid gap-x-4 md:grid-cols-2">
            <label className="campo md:col-span-2">
              <span className="rotulo">Aluno</span>
              <select value={form.aluno_id} onChange={(e) => mudar('aluno_id', e.target.value)}>
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Turma</span>
              <select value={form.turma_id} onChange={(e) => mudar('turma_id', e.target.value)}>
                {turmas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {(t.codigo || 'sem código') + ' — ' + (t.cursos?.titulo || '')}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Data da matrícula</span>
              <input
                type="date"
                value={form.data_matricula || ''}
                onChange={(e) => mudar('data_matricula', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Valor (R$)</span>
              <input
                type="number"
                step="0.01"
                value={form.valor ?? 0}
                onChange={(e) => mudar('valor', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Desconto (R$)</span>
              <input
                type="number"
                step="0.01"
                value={form.desconto ?? 0}
                onChange={(e) => mudar('desconto', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Parcelas</span>
              <input
                type="number"
                min="1"
                value={form.parcelas ?? 1}
                onChange={(e) => mudar('parcelas', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Forma de pagamento</span>
              <select
                value={form.forma_pagamento}
                onChange={(e) => mudar('forma_pagamento', e.target.value)}
              >
                {FORMAS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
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
            <label className="campo">
              <span className="rotulo">Pagamento já realizado?</span>
              <select
                value={form.pago_antecipado}
                onChange={(e) => mudar('pago_antecipado', e.target.value)}
              >
                <option value="nao">Não — gerar parcelas em aberto</option>
                <option value="sim">Sim — já recebido</option>
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Data do pagamento</span>
              <input
                type="date"
                value={form.data_pagamento || ''}
                onChange={(e) => mudar('data_pagamento', e.target.value)}
                disabled={form.pago_antecipado !== 'sim'}
              />
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secundario">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={salvando}>
              {salvando ? 'Salvando…' : form.id ? 'Salvar' : 'Confirmar matrícula'}
            </button>
          </div>
        </form>
      )}

      <div className="card">
        {carregando ? (
          <p className="text-sm texto-suave">Carregando matrículas…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm texto-suave">Nenhuma matrícula ainda.</p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Aluno</th>
                <th>Turma</th>
                <th>Valor</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => (
                <tr key={m.id}>
                  <td>
                    <strong className="texto-titulo">{m.alunos?.nome || 'Aluno removido'}</strong>
                    <div className="text-xs texto-suave">{data(m.data_matricula)}</div>
                  </td>
                  <td>
                    {(m.turmas?.codigo || 'sem código') + ' — '}
                    <span className="texto-suave">{m.turmas?.cursos?.titulo || ''}</span>
                  </td>
                  <td>
                    {moeda(Number(m.valor) - Number(m.desconto))}
                    <div className="text-xs texto-suave">{m.parcelas}x</div>
                  </td>
                  <td>
                    <span className="text-xs">{STATUS[m.status]}</span>
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <button onClick={() => abrirEdicao(m)} className="text-xs text-ciano hover:underline">
                      editar
                    </button>
                    <button
                      onClick={() => excluir(m)}
                      className="ml-3 text-xs text-erro hover:underline"
                    >
                      excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}