export default function TelaConfigurar() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="card w-full max-w-lg">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-verde-escuro">
            <span className="text-lg font-bold text-limao">P</span>
          </div>
          <div>
            <div className="text-base font-bold tracking-wider text-verde-escuro">
              PIRAMUCLASS
            </div>
            <div className="text-xs text-grafite/55">Falta conectar o banco</div>
          </div>
        </div>

        <p className="mb-4 text-sm leading-relaxed">
          O arquivo <code className="rounded bg-fundo-claro px-1.5 py-0.5 text-xs">.env</code> na
          raiz do projeto ainda está com os valores de exemplo. Abra esse arquivo no editor de texto
          e troque as duas linhas pelos seus dados do Supabase.
        </p>

        <div className="mb-4 rounded-lg border border-borda bg-fundo-claro p-4 text-xs leading-relaxed">
          <div className="mb-2 font-semibold text-verde-escuro">Como pegar os valores</div>
          No painel do Supabase, clique em <strong>Project Settings</strong>, depois{' '}
          <strong>API</strong>. Copie o <strong>Project URL</strong> e a chave{' '}
          <strong>anon public</strong>.
        </div>

        <div className="rounded-lg border border-borda p-4 text-xs leading-relaxed">
          <div className="mb-2 font-semibold text-verde-escuro">Como deve ficar o .env</div>
          <code className="block whitespace-pre-wrap break-all text-grafite/70">
            VITE_SUPABASE_URL=https://seuprojeto.supabase.co{'\n'}
            VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
          </code>
        </div>

        <p className="mt-4 text-xs text-grafite/55">
          Depois de salvar o arquivo, pare o terminal com Ctrl + C e rode{' '}
          <code className="rounded bg-fundo-claro px-1 py-0.5">npm run dev</code> de novo.
        </p>
      </div>
    </div>
  );
}