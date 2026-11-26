import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { moeda, data, hojeISO, mesAtual } from '../lib/formato.js';

export default function Painel() {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [resumo, setResumo] = useState({
    alunos: 0,
    turmas: 0,
    matriculasMes: 0,
    receitaMes: 0,
    emAberto: 0,
  });
  const [proximas, setProximas] = useState([]);

  useEffect(() => {
    async function carregar() {
      setCarregando(true);
      setErro('');

      const mes = mesAtual();
      const inicioMes = `${mes}-01`;

      const [alunos, turmas, matriculas, receitas, abertos, aulas] = await Promise.all([
        supabase.from('alunos').select('id', { count: 'exact', head: true }).eq('arquivado', false),
        supabase.from('turmas').select('id', { count: 'exact', head: true }).eq('status', 'em_andamento'),
        supabase
          .from('matriculas')
          .select('id', { count: 'exact', head: true })
          .gte('data_matricula', inicioMes),
        supabase
          .from('lancamentos')
          .select('valor')
          .eq('tipo', 'receita')
          .eq('status', 'pago')
          .gte('data_pagamento', inicioMes),
        supabase.from('lancamentos').select('valor').eq('tipo', 'receita').eq('status', 'em_aberto'),
        supabase
          .from('aulas')
          .select('id, data, tema, turmas(codigo, cursos(titulo))')
          .gte('data', hojeISO())
          .order('data', { ascending: true })
          .limit(5),
      ]);

      const primeiroErro = [alunos, turmas, matriculas, receitas, abertos, aulas].find(
        (r) => r.error
      );
      if (primeiroErro) {
        setErro(primeiroErro.error.message);
        setCarregando(false);
        return;
      }

      const somar = (lista) => lista.reduce((s, l) => s + Number(l.valor || 0), 0);

      setResumo({
        alunos: alunos.count || 0,
        turmas: turmas.count || 0,
        matriculasMes: matriculas.count || 0,
        receitaMes: somar(receitas.data || []),
        emAberto: somar(abertos.data || []),
      });
      setProximas(aulas.data || []);
      setCarregando(false);
    }

    carregar();
  }, []);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold text-verde-escuro">Painel</h1>
      </div>

      {erro && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Não consegui ler os dados: {erro}
          <div className="mt-1 text-xs text-red-700/70">
            Confira se rodou o script do banco e se o login foi feito com o usuário criado no
            Supabase.
          </div>
        </div>
      )}

      {carregando ? (
        <p className="text-sm text-grafite/50">Carregando os números…</p>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Indicador rotulo="Alunos ativos" valor={resumo.alunos} />
            <Indicador rotulo="Turmas em andamento" valor={resumo.turmas} />
            <Indicador rotulo="Matrículas no mês" valor={resumo.matriculasMes} />
            <Indicador rotulo="Receita do mês" valor={moeda(resumo.receitaMes)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card">
              <strong className="text-verde-escuro">Próximas aulas</strong>
              {proximas.length === 0 ? (
                <p className="mt-3 text-sm text-grafite/50">Nenhuma aula agendada.</p>
              ) : (
                <div className="mt-3">
                  {proximas.map((a) => (
                    <div
                      key={a.id}
                      className="flex justify-between gap-3 border-t border-borda py-3 first:border-t-0 first:pt-0"
                    >
                      <div>
                        <div className="font-medium text-verde-escuro">
                          {data(a.data)} · {a.tema || 'Aula'}
                        </div>
                        <div className="mt-0.5 text-xs text-grafite/60">
                          {a.turmas?.codigo || 'sem código'} — {a.turmas?.cursos?.titulo || ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <strong className="text-verde-escuro">Valores em aberto</strong>
              <div className="mt-3 text-2xl font-semibold text-verde-escuro">
                {moeda(resumo.emAberto)}
              </div>
              <p className="mt-2 text-sm text-grafite/50">Total de receitas a receber.</p>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Indicador({ rotulo, valor }) {
  return (
    <div className="card">
      <div className="text-[11px] uppercase tracking-widest text-grafite/50">{rotulo}</div>
      <div className="mt-2 text-2xl font-semibold text-verde-escuro">{valor}</div>
    </div>
  );
}