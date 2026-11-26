import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { hojeISO } from '../lib/formato.js';

export default function Configuracoes() {
  const [form, setForm] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  async function carregar() {
    setCarregando(true);
    setErro('');
    const { data, error } = await supabase
      .from('configuracoes')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error) {
      setErro(error.message);
    } else {
      setForm({
        nome: data?.nome || 'PIRAMUCLASS',
        cnpj: data?.cnpj || '',
        endereco: data?.endereco || '',
        contatos: data?.contatos || '',
        fundo_certificado: data?.fundo_certificado || '',
        moldura_certificado: data?.moldura_certificado !== false,
      });
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function mudar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  function carregarFundo(e) {
    const arquivo = e.target.files && e.target.files[0];
    if (!arquivo) return;
    if (arquivo.size > 3 * 1024 * 1024) {
      setErro('A imagem é grande demais. Use uma com menos de 3 MB.');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      setErro('');
      mudar('fundo_certificado', String(leitor.result || ''));
    };
    leitor.readAsDataURL(arquivo);
  }

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    setErro('');
    setAviso('');
    const corpo = {
      id: 1,
      nome: form.nome || 'PIRAMUCLASS',
      cnpj: form.cnpj || '',
      endereco: form.endereco || '',
      contatos: form.contatos || '',
      fundo_certificado: form.fundo_certificado || '',
      moldura_certificado: !!form.moldura_certificado,
      atualizado_em: new Date().toISOString(),
    };
    const { error } = await supabase.from('configuracoes').upsert(corpo, { onConflict: 'id' });
    setSalvando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    setAviso('Configurações salvas.');
  }

  async function exportarBackup() {
    setErro('');
    const tabelas = [
      'cursos',
      'turmas',
      'alunos',
      'matriculas',
      'aulas',
      'presencas',
      'lancamentos',
      'materiais',
      'certificados',
      'configuracoes',
    ];
    const pacote = { exportado_em: new Date().toISOString() };
    for (const t of tabelas) {
      const { data, error } = await supabase.from(t).select('*');
      if (error) {
        setErro('Não consegui exportar ' + t + ': ' + error.message);
        return;
      }
      pacote[t] = data || [];
    }
    const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'piramuclass-backup-' + hojeISO() + '.json';
    a.click();
    setAviso('Backup exportado.');
  }

  if (carregando) return <p className="text-sm texto-suave">Carregando configurações…</p>;
  if (!form) return <p className="text-sm texto-suave">Não consegui carregar as configurações.</p>;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-[22px] font-semibold texto-titulo">Configurações</h1>
      </div>

      {erro && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {erro}
        </div>
      )}
      {aviso && (
        <div className="mb-4 rounded-lg border border-verde-escuro/30 bg-verde-escuro/5 px-4 py-3 text-sm text-verde-escuro dark:border-limao/30 dark:bg-limao/10 dark:text-limao">
          {aviso}
        </div>
      )}

      <form onSubmit={salvar}>
        <div className="card mb-4">
          <strong className="texto-titulo">Dados da escola</strong>
          <div className="mt-3 grid gap-x-4 md:grid-cols-2">
            <label className="campo">
              <span className="rotulo">Nome</span>
              <input value={form.nome} onChange={(e) => mudar('nome', e.target.value)} />
            </label>
            <label className="campo">
              <span className="rotulo">CNPJ</span>
              <input value={form.cnpj} onChange={(e) => mudar('cnpj', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Endereço</span>
              <input value={form.endereco} onChange={(e) => mudar('endereco', e.target.value)} />
            </label>
            <label className="campo md:col-span-2">
              <span className="rotulo">Contatos</span>
              <input value={form.contatos} onChange={(e) => mudar('contatos', e.target.value)} />
            </label>
          </div>
        </div>

        <div className="card mb-4">
          <strong className="texto-titulo">Certificado</strong>

          <label className="mt-3 flex items-center gap-3">
            <input
              type="checkbox"
              checked={!!form.moldura_certificado}
              onChange={(e) => mudar('moldura_certificado', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-[13px]">
              Usar moldura decorativa (borda verde, cantos âmbar e faixa no topo)
            </span>
          </label>

          <p className="mt-3 text-sm texto-suave">
            Fundo opcional. Envie uma imagem em A4 paisagem (297 × 210 mm). Sem imagem, o fundo
            fica branco.
          </p>

          <div className="mt-3 grid gap-x-4 md:grid-cols-2">
            <label className="campo">
              <span className="rotulo">Imagem de fundo</span>
              <input type="file" accept="image/*" onChange={carregarFundo} />
            </label>
            <label className="campo">
              <span className="rotulo">Ou cole uma URL de imagem</span>
              <input
                value={form.fundo_certificado.startsWith('data:') ? '' : form.fundo_certificado}
                onChange={(e) => mudar('fundo_certificado', e.target.value)}
                placeholder={
                  form.fundo_certificado.startsWith('data:')
                    ? 'Arquivo carregado — clique em remover para usar URL'
                    : 'https://...'
                }
                disabled={form.fundo_certificado.startsWith('data:')}
              />
            </label>
          </div>

          <div className="mt-4 max-w-[520px]">
            <div className="relative aspect-[1.414/1] w-full overflow-hidden rounded-lg border" style={{ borderColor: 'var(--cor-borda)' }}>
              {form.fundo_certificado ? (
                <img
                  src={form.fundo_certificado}
                  alt="Prévia do fundo do certificado"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-5 text-center text-[13px] texto-suave">
                  Sem fundo — o certificado sai em branco
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => mudar('fundo_certificado', '')}
              className="btn btn-secundario"
            >
              Remover fundo
            </button>
            <button type="submit" className="btn btn-primario" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar configurações'}
            </button>
          </div>
        </div>
      </form>

      <div className="card">
        <strong className="texto-titulo">Backup</strong>
        <p className="mt-2 text-sm texto-suave">
          Baixe uma cópia de todos os dados do banco em um arquivo JSON. Guarde esse arquivo em
          local seguro.
        </p>
        <div className="mt-3">
          <button type="button" onClick={exportarBackup} className="btn btn-secundario">
            Exportar backup (JSON)
          </button>
        </div>
      </div>
    </>
  );
}