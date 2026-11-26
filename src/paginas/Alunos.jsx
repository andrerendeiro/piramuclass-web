import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const VAZIO = {
  nome: '',
  cpf: '',
  email: '',
  telefone: '',
  cidade: '',
  data_nascimento: '',
  origem: '',
  observacoes: '',
  arquivado: false,
};

export default function Alunos() {
  const [lista, setLista] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    const { data, error } = await supabase
      .from('alunos')
      .select('*')
      .eq('arquivado', false)
      .order('nome', { ascending: true });
    if (error) setErro(error.message);
    else setLista(data || []);
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNovo() {
    setForm({ ...VAZIO });
  }

  function abrirEdicao(aluno) {
    setForm({
      id: aluno.id,
      nome: aluno.nome || '',
      cpf: aluno.cpf || '',
      email: aluno.email || '',
      telefone: aluno.telefone || '',
      cidade: aluno.cidade || '',
      data_nascimento: aluno.data_nascimento || '',
      origem: aluno.origem || '',
      observacoes: aluno.observacoes || '',
      arquivado: aluno.arquivado,
    });
  }

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function salvar(e) {
    e.preventDefault();
    if (!form.nome.trim()) return;
    setSalvando(true);
    setErro('');

    const corpo = {
      nome: form.nome.trim(),
      cpf: form.cpf?.trim() || '',
      email: form.email?.trim() || '',
      telefone: form.telefone?.trim() || '',
      cidade: form.cidade?.trim() || '',
      data_nascimento: form.data_nascimento || null,
      origem: form.origem?.trim() || '',
      observacoes: form.observacoes?.trim() || '',
    };

    const resposta = form.id
      ? await supabase.from('alunos').update(corpo).eq('id', form.id)
      : await supabase.from('alunos').insert(corpo);

    setSalvando(false);
    if (resposta.error) {
      setErro(resposta.error.message);
      return;
    }
    setForm(null);
    carregar();
  }

  async function excluir(aluno) {
    if (!confirm(`Excluir o aluno "${aluno.nome}"?`)) return;
    const { error } = await supabase.from('alunos').delete().eq('id', aluno.id);
    if (error) {
      setErro(
        error.code === '23503'
          ? 'Este aluno tem matrícula ligada a ele e não pode ser excluído.'
          : error.message
      );
      return;
    }
    carregar();
  }

  const termo = busca.trim().toLowerCase();
  const filtrada = termo
    ? lista.filter(
        (a) =>
          a.nome.toLowerCase().includes(termo) ||
          (a.cpf || '').includes(termo) ||
          (a.email || '').toLowerCase().includes(termo)
      )
    : lista;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold texto-titulo">Alunos</h1>
        <button onClick={abrirNovo} className="btn btn-primario">
          Novo aluno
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
              <span className="rotulo">Nome completo</span>
              <input value={form.nome || ''} onChange={(e) => mudar('nome', e.target.value)} required />
            </label>
            <label className="campo">
              <span className="rotulo">CPF</span>
              <input value={form.cpf || ''} onChange={(e) => mudar('cpf', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">E-mail</span>
              <input
                type="email"
                value={form.email || ''}
                onChange={(e) => mudar('email', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Telefone</span>
              <input
                value={form.telefone || ''}
                onChange={(e) => mudar('telefone', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Cidade</span>
              <input value={form.cidade || ''} onChange={(e) => mudar('cidade', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">Data de nascimento</span>
              <input
                type="date"
                value={form.data_nascimento || ''}
                onChange={(e) => mudar('data_nascimento', e.target.value)}
              />
            </label>
            <label className="campo">
              <span className="rotulo">Como conheceu</span>
              <input value={form.origem || ''} onChange={(e) => mudar('origem', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Observações</span>
              <textarea
                rows={2}
                value={form.observacoes || ''}
                onChange={(e) => mudar('observacoes', e.target.value)}
              />
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secundario">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={salvando}>
              {salvando ? 'Salvando…' : form.id ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </form>
      )}

      <div className="card">
        <label className="campo">
          <span className="rotulo">Buscar</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, CPF ou e-mail"
          />
        </label>

        {carregando ? (
          <p className="text-sm texto-suave">Carregando alunos…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm texto-suave">
            Nenhum aluno ainda. Clique em <strong className="texto-titulo">Novo aluno</strong>.
          </p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>Contato</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtrada.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-sm texto-suave">
                    Nenhum aluno encontrado com "{busca}".
                  </td>
                </tr>
              ) : (
                filtrada.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong className="texto-titulo">{a.nome}</strong>
                      <div className="text-xs texto-suave">{a.cidade || ''}</div>
                    </td>
                    <td>{a.cpf || '—'}</td>
                    <td>
                      {a.email || '—'}
                      <div className="text-xs texto-suave">{a.telefone || ''}</div>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <button onClick={() => abrirEdicao(a)} className="text-xs text-ciano hover:underline">
                        editar
                      </button>
                      <button
                        onClick={() => excluir(a)}
                        className="ml-3 text-xs text-erro hover:underline"
                      >
                        excluir
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}