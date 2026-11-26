-- Liberar acesso da equipe logada em todas as tabelas internas
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Ligar RLS (se já estiver ligado, não muda nada) e criar as políticas
alter table public.cursos enable row level security;
alter table public.turmas enable row level security;
alter table public.alunos enable row level security;
alter table public.matriculas enable row level security;
alter table public.aulas enable row level security;
alter table public.presencas enable row level security;
alter table public.lancamentos enable row level security;
alter table public.materiais enable row level security;
alter table public.certificados enable row level security;
alter table public.configuracoes enable row level security;
alter table public.perfis enable row level security;

-- Política única por tabela: usuário logado pode tudo
do $$
declare t text;
begin
  foreach t in array array['cursos','turmas','alunos','matriculas','aulas','presencas','lancamentos','materiais','configuracoes','perfis']
  loop
    execute format('drop policy if exists equipe_total on public.%I', t);
    execute format('create policy equipe_total on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Certificados: equipe tudo, público só leitura
drop policy if exists certificados_equipe on public.certificados;
create policy certificados_equipe on public.certificados
  for all to authenticated using (true) with check (true);

drop policy if exists certificados_publico on public.certificados;
create policy certificados_publico on public.certificados
  for select to anon using (true);

-- Garantir a linha de configuração
insert into public.configuracoes (id, nome) values (1, 'PIRAMUCLASS')
on conflict (id) do nothing;