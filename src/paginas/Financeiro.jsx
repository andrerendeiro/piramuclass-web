import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data, hojeISO, mesAtual, moeda } from '../lib/formato.js';

const CATEGORIAS = ['mensalidade', 'curso', 'material', 'sala', 'professor', 'software', 'outro'];
const FORMAS = ['pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'boleto', 'transferencia'];

const VAZIO = {
  descricao: '',
  tipo: 'receita',
  categoria: 'curso',
  valor: 0,
  vencimento: hojeISO(),
  data_pagamento: '',
  status: 'em_aberto',
  forma_pagamento: 'pix',
};

function ultimoDiaDoMes(mes) {
  const [ano, m] = mes.split('-').map(Number);
  const ultimo = new Date(ano, m, 0).getDate();
  return `${mes}-${String(ultimo).padStart(2, '0')}`;
}

export default function Financeiro() {
  const [mes, setMes] = useState(mesAtual());
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    const inicio = `${mes}-01`;
    const fim = ultimoDiaDoMes(mes);
    const { data: l, error } = await supabase
      .from('lancamentos')
      .select('*')
      .lte('vencimento', fim)
      .or(`vencimento.gte.${inicio},data_pagamento.gte.${inicio},data_pagamento.is.null`)
      .order('vencimento', { ascending: true });
    if (error) setErro(error.message);
    else setLista((l || []).filter((x) => x.vencimento >= inicio || x.vencimento === null));
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, [mes]);

  async function marcarPago(lanc) {
    const { error } = await supabase
      .from('lancamentos')
      .update({ status: 'pago', data_pagamento: hojeISO() })
      .eq('id', lanc.id);
    if (error) {
      setErro(error.message);
      return;
    }
    carregar();
  }

  async function excluir(lanc) {
    if (!confirm(`Excluir o lançamento "${lanc.descricao}"?`)) return;
    const { error } = await supabase.from('lancamentos').delete().eq('id', lanc.id);
    if (error) {
      setErro(error.message);
      return;
    }
    carregar();
  }

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.descricao?.trim()) return;
    setSalvando(true);
    setErro('');
    const corpo = {
      descricao: form.descricao.trim(),
      tipo: form.tipo,
      categoria: form.categoria,
      valor: Number(form.valor) || 0,
      vencimento: form.vencimento || null,
      data_pagamento: form.data_pagamento || null,
      status: form.status,
      forma_pagamento: form.forma_pagamento,
    };
    const resposta = form.id
      ? await supabase.from('lancamentos').update(corpo).eq('id', form.id)
      : await supabase.from('lancamentos').insert(corpo);
    setSalvando(false);
    if (resposta.error) {
      setErro(resposta.error.message);
      return;
    }
    setForm(null);
    carregar();
  }

  const receitasPagas = lista
    .filter((l) => l.tipo === 'receita' && l.status === 'pago')
    .reduce((s, l) => s + Number(l.valor || 0), 0);
  const despesasPagas = lista
    .filter((l) => l.tipo === 'despesa' && l.status === 'pago')
    .reduce((s, l) => s + Number(l.valor || 0), 0);
  const emAberto = lista
    .filter((l) => l.tipo === 'receita' && l.status === 'em_aberto')
    .reduce((s, l) => s + Number(l.valor || 0), 0);

  function vencida(l) {
    return l.status === 'em_aberto' && l.vencimento < hojeISO();
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold text-verde-escuro">Financeiro</h1>
        <button onClick={() => setForm({ ...VAZIO })} className="btn btn-primario">
          Novo lançamento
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
            <label className="campo md:col-span-2">
              <span className="rotulo">Descrição</span>
              <input
                value={form.descricao || ''}
                onChange={(e) => mudar('descricao', e.target.value)}
                required
              />
            </label>
            <label className="campo">
              <span className="rotulo">Tipo</span>
              <select value={form.tipo} onChange={(e) => mudar('tipo', e.target.value)}>
                <option value="receita">Receita</option>
                <option value="despesa">Despesa</option>
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Categoria</span>
              <select value={form.categoria} onChange={(e) => mudar('categoria', e.target.value)}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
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
              <span className="rotulo">Vencimento</span>
              <input
                type="date"
                value={form.vencimento || ''}
                onChange={(e) => mudar('vencimento', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Data de pagamento</span>
              <input
                type="date"
                value={form.data_pagamento || ''}
                onChange={(e) => mudar('data_pagamento', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Status</span>
              <select value={form.status} onChange={(e) => mudar('status', e.target.value)}>
                <option value="em_aberto">Em aberto</option>
                <option value="pago">Pago</option>
                <option value="cancelado">Cancelado</option>
              </select>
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
          </div>
          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secundario">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={salvando}>
              {salvando ? 'Salvando…' : form.id ? 'Salvar' : 'Criar lançamento'}
            </button>
          </div>
        </form>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card">
          <div className="text-[11px] uppercase tracking-widest text-grafite/50">Receitas pagas</div>
          <div className="mt-2 text-2xl font-semibold text-verde-escuro">{moeda(receitasPagas)}</div>
        </div>
        <div className="card">
          <div className="text-[11px] uppercase tracking-widest text-grafite/50">Despesas pagas</div>
          <div className="mt-2 text-2xl font-semibold text-erro">{moeda(despesasPagas)}</div>
        </div>
        <div className="card">
          <div className="text-[11px] uppercase tracking-widest text-grafite/50">Saldo</div>
          <div className="mt-2 text-2xl font-semibold text-verde-escuro">
            {moeda(receitasPagas - despesasPagas)}
          </div>
        </div>
        <div className="card">
          <div className="text-[11px] uppercase tracking-widest text-grafite/50">Em aberto</div>
          <div className="mt-2 text-2xl font-semibold text-verde-escuro">{moeda(emAberto)}</div>
        </div>
      </div>

      <div className="card">
        <label className="campo max-w-[200px]">
          <span className="rotulo">Mês</span>
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </label>

        {carregando ? (
          <p className="text-sm text-grafite/50">Carregando lançamentos…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-grafite/50">Nenhum lançamento neste mês.</p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Vencimento</th>
                <th>Valor</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((l) => {
                const atrasada = vencida(l);
                return (
                  <tr key={l.id}>
                    <td>
                      <strong className="text-verde-escuro">{l.descricao}</strong>
                      <div className="text-xs text-grafite/60">
                        {l.categoria} · {l.tipo === 'receita' ? 'Receita' : 'Despesa'}
                        {l.data_pagamento ? ` · pago em ${data(l.data_pagamento)}` : ''}
                      </div>
                    </td>
                    <td className={atrasada ? 'font-medium text-erro' : ''}>{data(l.vencimento)}</td>
                    <td
                      className={
                        l.tipo === 'receita'
                          ? 'font-medium text-verde-escuro'
                          : 'font-medium text-erro'
                      }
                    >
                      {moeda(l.valor)}
                    </td>
                    <td>
                      <span className="text-xs">
                        {l.status === 'pago'
                          ? 'Pago'
                          : atrasada
                          ? 'Atrasado'
                          : l.status === 'cancelado'
                          ? 'Cancelado'
                          : 'Em aberto'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {l.status === 'em_aberto' && (
                        <button
                          onClick={() => marcarPago(l)}
                          className="text-xs text-ciano hover:underline"
                        >
                          marcar pago
                        </button>
                      )}
                      <button
                        onClick={() => excluir(l)}
                        className="ml-3 text-xs text-erro hover:underline"
                      >
                        excluir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}