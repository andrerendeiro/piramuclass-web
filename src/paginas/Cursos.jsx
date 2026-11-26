import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { EIXOS, NOMES_EIXO, moeda } from '../lib/formato.js';

const VAZIO = {
  titulo: '',
  codigo: '',
  chamada: '',
  descricao: '',
  eixo: 'TYPE',
  carga_horaria: 16,
  nivel: 'Iniciante',
  requisitos: '',
  preco_padrao: 380,
  status: 'ativo',
};

export default function Cursos() {
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    const { data, error } = await supabase
      .from('cursos')
      .select('*')
      .order('titulo', { ascending: true });
    if (error) {
      setErro(error.message);
    } else {
      setLista(data || []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNovo() {
    setForm({ ...VAZIO });
  }

  function abrirEdicao(curso) {
    setForm({ ...curso });
  }

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    setSalvando(true);
    setErro('');

    const corpo = {
      titulo: form.titulo.trim(),
      codigo: form.codigo?.trim() || '',
      chamada: form.chamada?.trim() || '',
      descricao: form.descricao?.trim() || '',
      eixo: form.eixo,
      carga_horaria: Number(form.carga_horaria) || 16,
      nivel: form.nivel?.trim() || '',
      requisitos: form.requisitos?.trim() || '',
      preco_padrao: Number(form.preco_padrao) || 0,
      status: form.status,
    };

    const resposta = form.id
      ? await supabase.from('cursos').update(corpo).eq('id', form.id)
      : await supabase.from('cursos').insert(corpo);

    setSalvando(false);
    if (resposta.error) {
      setErro(resposta.error.message);
      return;
    }
    setForm(null);
    carregar();
  }

  async function excluir(curso) {
    if (!confirm(`Excluir o curso "${curso.titulo}"?`)) return;
    const { error } = await supabase.from('cursos').delete().eq('id', curso.id);
    if (error) {
      setErro(
        error.code === '23503'
          ? 'Este curso tem turmas ligadas a ele e não pode ser excluído.'
          : error.message
      );
      return;
    }
    carregar();
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold text-verde-escuro">Cursos</h1>
        <button onClick={abrirNovo} className="btn btn-primario">
          Novo curso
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
              <span className="rotulo">Título</span>
              <input
                value={form.titulo || ''}
                onChange={(e) => mudar('titulo', e.target.value)}
                required
              />
            </label>
            <label className="campo">
              <span className="rotulo">Código</span>
              <input value={form.codigo || ''} onChange={(e) => mudar('codigo', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Chamada</span>
              <input
                value={form.chamada || ''}
                onChange={(e) => mudar('chamada', e.target.value)}
              />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Descrição</span>
              <textarea
                rows={2}
                value={form.descricao || ''}
                onChange={(e) => mudar('descricao', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Eixo</span>
              <select value={form.eixo} onChange={(e) => mudar('eixo', e.target.value)}>
                {EIXOS.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Carga horária (h)</span>
              <input
                type="number"
                value={form.carga_horaria ?? 16}
                onChange={(e) => mudar('carga_horaria', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Nível</span>
              <input value={form.nivel || ''} onChange={(e) => mudar('nivel', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">Preço padrão (R$)</span>
              <input
                type="number"
                step="0.01"
                value={form.preco_padrao ?? 380}
                onChange={(e) => mudar('preco_padrao', e.target.value)}
              />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Requisitos</span>
              <input
                value={form.requisitos || ''}
                onChange={(e) => mudar('requisitos', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Status</span>
              <select value={form.status} onChange={(e) => mudar('status', e.target.value)}>
                <option value="rascunho">Rascunho</option>
                <option value="ativo">Ativo</option>
                <option value="arquivado">Arquivado</option>
              </select>
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secundario">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={salvando}>
              {salvando ? 'Salvando…' : form.id ? 'Salvar alterações' : 'Criar curso'}
            </button>
          </div>
        </form>
      )}

      {carregando ? (
        <p className="text-sm text-grafite/50">Carregando cursos…</p>
      ) : lista.length === 0 ? (
        <div className="card">
          <p className="text-sm text-grafite/50">
            Nenhum curso ainda. Clique em <strong>Novo curso</strong> para começar.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {EIXOS.map((eixo) => {
            const doEixo = lista.filter((c) => c.eixo === eixo);
            if (doEixo.length === 0) return null;
            return (
              <div key={eixo} className="card">
                <div className="flex items-baseline justify-between">
                  <div className="text-[11px] font-bold tracking-widest text-ambar">{eixo}</div>
                  <div className="text-xs text-grafite/50">{doEixo.length} cursos</div>
                </div>
                <div className="mt-1 text-[13px] text-grafite/60">{NOMES_EIXO[eixo]}</div>
                <div className="mt-3">
                  {doEixo.map((c) => (
                    <div
                      key={c.id}
                      className="flex justify-between gap-3 border-t border-borda py-3 first:border-t-0 first:pt-0"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-verde-escuro">{c.titulo}</div>
                        <div className="mt-0.5 text-xs text-grafite/60">
                          {c.codigo || 'sem código'} · {c.carga_horaria}h · {c.nivel} ·{' '}
                          {moeda(c.preco_padrao)}
                        </div>
                        {c.chamada && (
                          <div className="mt-1 text-xs italic text-grafite/50">{c.chamada}</div>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-3 self-start text-xs">
                        <button
                          onClick={() => abrirEdicao(c)}
                          className="text-ciano hover:underline"
                        >
                          editar
                        </button>
                        <button
                          onClick={() => excluir(c)}
                          className="text-erro hover:underline"
                        >
                          excluir
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}