export const EIXOS = ['TYPE', 'DESIGN', 'EDITORIAL', 'LAB'];

export const NOMES_EIXO = {
  TYPE: 'Tipografia, lettering e desenho de fontes',
  DESIGN: 'Identidade visual, ilustração e composição',
  EDITORIAL: 'Publicações, diagramação e apresentações',
  LAB: 'Experimentação, processos e automação criativa',
};

export const STATUS_TURMA = {
  planejada: 'Planejada',
  inscricoes_abertas: 'Inscrições abertas',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

export const STATUS_MATRICULA = {
  pre_inscrita: 'Pré-inscrita',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  concluida: 'Concluída',
};

export const MENU = [
  { nome: 'Painel', icone: '▦' },
  { nome: 'Cursos', icone: '◧' },
  { nome: 'Turmas', icone: '▤' },
  { nome: 'Alunos', icone: '◎' },
  { nome: 'Matrículas', icone: '✎' },
  { nome: 'Financeiro', icone: '₪' },
  { nome: 'Presença', icone: '✓' },
  { nome: 'Materiais', icone: '❐' },
  { nome: 'Certificados', icone: '✦' },
  { nome: 'Configurações', icone: '⚙' },
];

export function moeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function data(iso) {
  if (!iso) return '—';
  const partes = String(iso).slice(0, 10).split('-');
  if (partes.length !== 3) return iso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

export function mesAtual() {
  return new Date().toISOString().slice(0, 7);
}