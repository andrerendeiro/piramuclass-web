import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { EIXOS, NOMES_EIXO, moeda } from '../lib/formato.js';

const VAZIO = {
  codigo: '',
  titulo: '',
  chamada: '',
  descricao: '',
  eixo: 'TYPE',
  carga_horaria: 16,
  nivel: 'Iniciante',
  requisitos: '',
  preco_padrao: 380,
  status: 'rascunho',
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
    const { data, error } = await supabase.from('cursos').select('*').order('titulo');
    if (error) setErro(error.message);
    else setLista(data || []);
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  function abrirEdicao(c) {
    setForm({
      id: c.id,
      codigo: c.codigo || '',
      titulo: c.titulo || '',
      chamada: c.chamada || '',
      descricao: c.descricao || '',
      eixo: c.eixo || 'TYPE',
      carga_horaria: c.carga_horaria ?? 16,
      nivel: c.nivel || '',
      requisitos: c.requisitos || '',
      preco_padrao: c.preco_padrao ?? 380,
      status: c.status || 'rascunho',
    });
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    setSalvando(true);
    setErro('');
    const corpo = {
      codigo: form.codigo || '',
      titulo: form.titulo.trim(),
      chamada: form.chamada || '',
      descricao: form.descricao || '',
      eixo: form.eixo,
      carga_horaria: Number(form.carga_horaria) || 16,
      nivel: form.nivel || '',
      requisitos: form.requisitos || '',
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

  async function excluir(c) {
    if (!confirm(`Excluir o curso "${c.titulo}"?`)) return;
    const { error } = await supabase.from('cursos').delete().eq('id', c.id);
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
        <h1 className="text-[22px] font-semibold texto-titulo">Cursos</h1>
        <button onClick={() => setForm({ ...VAZIO })} className="btn btn-primario">
          Novo curso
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
            <label className="campo">
              <span className="rotulo">Título</span>
              <input value={form.titulo} onChange={(e) => mudar('titulo', e.target.value)} required />
            </label>
            <label className="campo">
              <span className="rotulo">Código</span>
              <input value={form.codigo} onChange={(e) => mudar('codigo', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Chamada</span>
              <input value={form.chamada} onChange={(e) => mudar('chamada', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Descrição</span>
              <textarea rows={2} value={form.descricao} onChange={(e) => mudar('descricao', e.target.value)} />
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
              <input type="number" value={form.carga_horaria} onChange={(e) => mudar('carga_horaria', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">Nível</span>
              <input value={form.nivel} onChange={(e) => mudar('nivel', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">Preço padrão (R$)</span>
              <input type="number" step="0.01" value={form.preco_padrao} onChange={(e) => mudar('preco_padrao', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Requisitos</span>
              <input value={form.requisitos} onChange={(e) => mudar('requisitos', e.target.value)} />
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
        <p className="text-sm texto-suave">Carregando cursos…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {EIXOS.map((eixo) => {
            const doEixo = lista.filter((c) => c.eixo === eixo);
            return (
              <div key={eixo} className="card">
                <div className="flex items-baseline justify-between">
                  <div className="text-[11px] font-bold tracking-[0.12em] text-ambar">{eixo}</div>
                  <div className="text-xs texto-suave">{doEixo.length} cursos</div>
                </div>
                <div className="mt-1 text-[13px] texto-suave">{NOMES_EIXO[eixo]}</div>
                {doEixo.length === 0 ? (
                  <p className="mt-3 text-sm texto-suave">Nenhum curso neste eixo.</p>
                ) : (
                  <div className="mt-3">
                    {doEixo.map((c) => (
                      <div
                        key={c.id}
                        className="flex justify-between gap-3 border-t py-3 first:border-t-0 first:pt-0"
                        style={{ borderColor: 'var(--cor-borda)' }}
                      >
                        <div className="min-w-0">
                          <div className="font-medium texto-titulo">{c.titulo}</div>
                          <div className="mt-0.5 text-xs texto-suave">
                            {c.codigo || 'sem código'} · {c.carga_horaria}h · {c.nivel || ''} · {moeda(c.preco_padrao)}
                          </div>
                          {c.chamada && <div className="mt-1 text-xs italic texto-suave">{c.chamada}</div>}
                        </div>
                        <div className="flex shrink-0 gap-3">
                          <button onClick={() => abrirEdicao(c)} className="text-xs text-ciano hover:underline">
                            editar
                          </button>
                          <button onClick={() => excluir(c)} className="text-xs text-erro hover:underline">
                            excluir
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}