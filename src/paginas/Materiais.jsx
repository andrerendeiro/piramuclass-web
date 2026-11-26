import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const VAZIO = {
  nome: '',
  curso_id: '',
  turma_id: '',
  visibilidade: 'interno',
  arquivo_url: '',
};

export default function Materiais() {
  const [lista, setLista] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    const [m, c, t] = await Promise.all([
      supabase
        .from('materiais')
        .select('*, cursos(titulo), turmas(codigo)')
        .order('criado_em', { ascending: false }),
      supabase.from('cursos').select('id, titulo').order('titulo'),
      supabase.from('turmas').select('id, codigo, cursos(titulo)').order('criado_em', { ascending: false }),
    ]);
    const primeiro = [m, c, t].find((r) => r.error);
    if (primeiro) {
      setErro(primeiro.error.message);
    } else {
      setLista(m.data || []);
      setCursos(c.data || []);
      setTurmas(t.data || []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function enviarArquivo(e) {
    const arquivo = e.target.files && e.target.files[0];
    if (!arquivo) return;
    if (arquivo.size > 20 * 1024 * 1024) {
      setErro('O arquivo passa de 20 MB. Envie um menor.');
      return;
    }
    setEnviando(true);
    setErro('');

    const nomeSeguro = arquivo.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-');
    const caminho = Date.now() + '-' + nomeSeguro;

    const { error } = await supabase.storage.from('materiais').upload(caminho, arquivo, {
      cacheControl: '3600',
      upsert: false,
    });

    setEnviando(false);
    if (error) {
      setErro('Não consegui enviar o arquivo: ' + error.message);
      return;
    }

    const { data } = supabase.storage.from('materiais').getPublicUrl(caminho);
    setForm((f) => ({
      ...f,
      arquivo_url: data.publicUrl,
      nome: f.nome || arquivo.name.replace(/\.[^.]+$/, ''),
    }));
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.nome.trim()) return;
    setSalvando(true);
    setErro('');
    const corpo = {
      nome: form.nome.trim(),
      curso_id: form.curso_id || null,
      turma_id: form.turma_id || null,
      visibilidade: form.visibilidade,
      arquivo_url: form.arquivo_url || '',
    };
    const resposta = form.id
      ? await supabase.from('materiais').update(corpo).eq('id', form.id)
      : await supabase.from('materiais').insert(corpo);
    setSalvando(false);
    if (resposta.error) {
      setErro(resposta.error.message);
      return;
    }
    setForm(null);
    carregar();
  }

  async function excluir(m) {
    if (!confirm(`Excluir o material "${m.nome}"?`)) return;

    if (m.arquivo_url && m.arquivo_url.includes('/storage/v1/object/public/materiais/')) {
      const caminho = decodeURIComponent(m.arquivo_url.split('/materiais/')[1] || '');
      if (caminho) {
        await supabase.storage.from('materiais').remove([caminho]);
      }
    }

    const { error } = await supabase.from('materiais').delete().eq('id', m.id);
    if (error) {
      setErro(error.message);
      return;
    }
    carregar();
  }

  function abrirEdicao(m) {
    setForm({
      id: m.id,
      nome: m.nome || '',
      curso_id: m.curso_id || '',
      turma_id: m.turma_id || '',
      visibilidade: m.visibilidade || 'interno',
      arquivo_url: m.arquivo_url || '',
    });
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold text-verde-escuro">Materiais</h1>
        <button onClick={() => setForm({ ...VAZIO })} className="btn btn-primario">
          Novo material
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
              <span className="rotulo">Nome do material</span>
              <input value={form.nome} onChange={(e) => mudar('nome', e.target.value)} required />
            </label>
            <label className="campo">
              <span className="rotulo">Curso</span>
              <select value={form.curso_id} onChange={(e) => mudar('curso_id', e.target.value)}>
                <option value="">—</option>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Turma</span>
              <select value={form.turma_id} onChange={(e) => mudar('turma_id', e.target.value)}>
                <option value="">—</option>
                {turmas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {(t.codigo || 'sem código') + ' — ' + (t.cursos?.titulo || '')}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Visibilidade</span>
              <select
                value={form.visibilidade}
                onChange={(e) => mudar('visibilidade', e.target.value)}
              >
                <option value="interno">Interno</option>
                <option value="liberado">Liberado</option>
              </select>
            </label>
            <label className="campo">
              <span className="rotulo">Trocar o arquivo</span>
              <input type="file" onChange={enviarArquivo} disabled={enviando} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Endereço do arquivo</span>
              <input
                value={form.arquivo_url}
                onChange={(e) => mudar('arquivo_url', e.target.value)}
                placeholder="Envie um arquivo acima ou cole um link"
              />
            </label>
          </div>

          {enviando && <p className="mb-2 text-sm text-ciano">Enviando o arquivo…</p>}
          {form.arquivo_url && !enviando && (
            <p className="mb-2 text-xs text-grafite/55">
              Arquivo pronto:{' '}
              <a
                href={form.arquivo_url}
                target="_blank"
                rel="noreferrer"
                className="text-ciano underline"
              >
                abrir
              </a>
            </p>
          )}

          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secundario">
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primario"
              disabled={salvando || enviando}
            >
              {salvando ? 'Salvando…' : form.id ? 'Salvar' : 'Cadastrar material'}
            </button>
          </div>
        </form>
      )}

      <div className="card">
        {carregando ? (
          <p className="text-sm text-grafite/50">Carregando materiais…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-grafite/50">
            Nenhum material cadastrado. Clique em <strong>Novo material</strong>.
          </p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Vínculo</th>
                <th>Visibilidade</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => (
                <tr key={m.id}>
                  <td>
                    <strong className="text-verde-escuro">{m.nome}</strong>
                  </td>
                  <td>
                    {m.cursos?.titulo || ''}
                    {m.turmas?.codigo ? (
                      <div className="text-xs text-grafite/60">Turma {m.turmas.codigo}</div>
                    ) : null}
                  </td>
                  <td>
                    <span
                      className={[
                        'rounded-full px-2.5 py-0.5 text-xs',
                        m.visibilidade === 'liberado'
                          ? 'bg-verde-escuro/10 text-verde-escuro'
                          : 'bg-ciano/10 text-verde-escuro',
                      ].join(' ')}
                    >
                      {m.visibilidade === 'liberado' ? 'Liberado' : 'Interno'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {m.arquivo_url && (
                      <a
                        href={m.arquivo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-ciano hover:underline"
                      >
                        abrir
                      </a>
                    )}
                    <button
                      onClick={() => abrirEdicao(m)}
                      className="ml-3 text-xs text-ciano hover:underline"
                    >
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