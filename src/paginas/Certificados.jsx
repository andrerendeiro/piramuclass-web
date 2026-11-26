import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data, hojeISO } from '../lib/formato.js';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function gerarCodigo() {
  const bloco = () => {
    let s = '';
    for (let i = 0; i < 4; i++) s += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
    return s;
  };
  return 'PIR-' + bloco() + '-' + bloco();
}

function gerarMatrizQr(texto) {
  const tamanho = 25;
  const matriz = Array.from({ length: tamanho }, () => Array(tamanho).fill(false));
  const reservado = Array.from({ length: tamanho }, () => Array(tamanho).fill(false));

  function marcar(x, y, valor) {
    if (x >= 0 && x < tamanho && y >= 0 && y < tamanho) {
      matriz[y][x] = valor;
      reservado[y][x] = true;
    }
  }

  function localizador(ox, oy) {
    for (let y = -1; y <= 7; y++) {
      for (let x = -1; x <= 7; x++) {
        const px = ox + x;
        const py = oy + y;
        if (px < 0 || py < 0 || px >= tamanho || py >= tamanho) continue;
        const dentro = x >= 0 && x <= 6 && y >= 0 && y <= 6;
        const borda = dentro && (x === 0 || x === 6 || y === 0 || y === 6);
        const centro = dentro && x >= 2 && x <= 4 && y >= 2 && y <= 4;
        marcar(px, py, borda || centro);
      }
    }
  }

  localizador(0, 0);
  localizador(tamanho - 7, 0);
  localizador(0, tamanho - 7);

  for (let i = 8; i < tamanho - 8; i++) {
    marcar(i, 6, i % 2 === 0);
    marcar(6, i, i % 2 === 0);
  }
  marcar(8, tamanho - 8, true);

  const bytes = [];
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    bytes.push(c < 128 ? c : 63);
  }

  const bits = [];
  bits.push(0, 1, 0, 0);
  for (let i = 7; i >= 0; i--) bits.push((bytes.length >> i) & 1);
  bytes.forEach((b) => {
    for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  });
  bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const preench = [0xec, 0x11];
  let k = 0;
  while (bits.length < 330) {
    const p = preench[k++ % 2];
    for (let i = 7; i >= 0; i--) bits.push((p >> i) & 1);
  }

  let bit = 0;
  let subindo = true;
  for (let col = tamanho - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let passo = 0; passo < tamanho; passo++) {
      const y = subindo ? tamanho - 1 - passo : passo;
      for (let d = 0; d < 2; d++) {
        const x = col - d;
        if (reservado[y][x]) continue;
        matriz[y][x] = bit < bits.length && bits[bit] === 1;
        bit++;
      }
    }
    subindo = !subindo;
  }

  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      if (reservado[y][x]) continue;
      if ((x + y) % 2 === 0) matriz[y][x] = !matriz[y][x];
    }
  }

  return matriz;
}

function qrSvg(texto) {
  const matriz = gerarMatrizQr(texto);
  const n = matriz.length;
  const borda = 2;
  const total = n + borda * 2;
  let d = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (matriz[y][x]) d += `M${x + borda} ${y + borda}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#1E3219"/></svg>`;
}

export default function Certificados() {
  const [lista, setLista] = useState([]);
  const [emitidos, setEmitidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [emitindo, setEmitindo] = useState('');
  const [config, setConfig] = useState({ fundo_certificado: '', moldura_certificado: true });

  async function carregar() {
    setCarregando(true);
    setErro('');

    const { data: cfg } = await supabase.from('configuracoes').select('*').eq('id', 1).maybeSingle();
    if (cfg) {
      setConfig({
        fundo_certificado: cfg.fundo_certificado || '',
        moldura_certificado: cfg.moldura_certificado !== false,
      });
    }

    const { data: matriculas, error: erroMat } = await supabase
      .from('matriculas')
      .select(
        'id, aluno_id, turma_id, status, alunos(id, nome), turmas(id, codigo, data_inicio, data_fim, professor_nome, cursos(id, titulo, carga_horaria))'
      )
      .in('status', ['confirmada', 'concluida']);

    if (erroMat) {
      setErro(erroMat.message);
      setCarregando(false);
      return;
    }

    const listaMatriculas = matriculas || [];
    const turmaIds = [...new Set(listaMatriculas.map((m) => m.turma_id))];

    const [{ data: aulas }, { data: presencas }, { data: certs }] = await Promise.all([
      supabase
        .from('aulas')
        .select('id, turma_id')
        .in('turma_id', turmaIds.length ? turmaIds : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('presencas').select('aula_id, aluno_id, situacao').eq('situacao', 'presente'),
      supabase.from('certificados').select('*').order('criado_em', { ascending: false }),
    ]);

    const aulasPorTurma = {};
    (aulas || []).forEach((a) => {
      if (!aulasPorTurma[a.turma_id]) aulasPorTurma[a.turma_id] = [];
      aulasPorTurma[a.turma_id].push(a.id);
    });

    const presencasPorAluno = {};
    (presencas || []).forEach((p) => {
      if (!presencasPorAluno[p.aluno_id]) presencasPorAluno[p.aluno_id] = new Set();
      presencasPorAluno[p.aluno_id].add(p.aula_id);
    });

    const enriquecidas = listaMatriculas.map((m) => {
      const aulasDaTurma = aulasPorTurma[m.turma_id] || [];
      const total = aulasDaTurma.length;
      const setAluno = presencasPorAluno[m.aluno_id] || new Set();
      const presentes = aulasDaTurma.filter((id) => setAluno.has(id)).length;
      const pct = total ? Math.round((presentes / total) * 100) : 0;
      return { ...m, totalAulas: total, percentual: pct };
    });

    setLista(enriquecidas);
    setEmitidos(certs || []);
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  async function emitir(matricula) {
    setErro('');

    const janela = window.open('', '_blank');
    if (!janela) {
      setErro('O navegador bloqueou a janela do certificado. Libere pop-ups para este site.');
      return;
    }
    janela.document.write(
      '<!doctype html><html><head><meta charset="utf-8"><title>Gerando certificado…</title></head>' +
        '<body style="font-family:Inter,Arial,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;color:#303030">' +
        '<p>Gerando o certificado…</p></body></html>'
    );

    setEmitindo(matricula.id);

    const codigo = gerarCodigo();
    const aluno = matricula.alunos;
    const turma = matricula.turmas;
    const curso = turma?.cursos;

    const registro = {
      codigo,
      matricula_id: matricula.id,
      aluno_nome: aluno?.nome || '',
      curso_titulo: curso?.titulo || '',
      carga_horaria: curso?.carga_horaria || 16,
      turma_codigo: turma?.codigo || '',
      data_inicio: turma?.data_inicio || null,
      data_fim: turma?.data_fim || null,
      percentual: matricula.percentual,
      emitido_em: hojeISO(),
    };

    const { error } = await supabase.from('certificados').insert(registro);
    setEmitindo('');

    if (error) {
      janela.close();
      setErro(error.message);
      return;
    }

    preencherCertificado(janela, registro);
    carregar();
  }

  function preencherCertificado(janela, registro) {
    const link = window.location.origin + '/validar?codigo=' + encodeURIComponent(registro.codigo);
    const svg = qrSvg(link);
    const fundo = config.fundo_certificado || '';
    const moldura = config.moldura_certificado !== false;

    janela.document.open();
    janela.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Certificado — ${registro.aluno_nome}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #F7F7F7; }
  body { padding: 24px; display: flex; justify-content: center; align-items: flex-start; min-height: 100vh; font-family: 'Inter', -apple-system, sans-serif; }
  .folha { width: 297mm; height: 210mm; background: #FFFFFF; position: relative; overflow: hidden; box-shadow: 0 8px 32px rgba(48,48,48,.12); }
  .fundo-imagem { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; object-position: center; pointer-events: none; z-index: 0; }
  .moldura { position: absolute; top: 14mm; left: 14mm; right: 14mm; bottom: 14mm; border: 1.5px solid #1E3219; pointer-events: none; z-index: 4; }
  .moldura::before { content: ''; position: absolute; top: 3mm; left: 3mm; right: 3mm; bottom: 3mm; border: 1px solid rgba(242,173,13,.65); }
  .canto { position: absolute; width: 10mm; height: 10mm; background: #F2AD0D; z-index: 5; }
  .canto.tl { top: -1.5px; left: -1.5px; } .canto.tr { top: -1.5px; right: -1.5px; }
  .canto.bl { bottom: -1.5px; left: -1.5px; } .canto.br { bottom: -1.5px; right: -1.5px; }
  .faixa-topo { position: absolute; top: 0; left: 0; right: 0; height: 6mm; background: #1E3219; z-index: 5; }
  .faixa-topo::after { content: ''; position: absolute; bottom: -1.5mm; left: 0; right: 0; height: 1.5mm; background: #F2AD0D; }
  .conteudo-cert { position: absolute; top: 26mm; left: 30mm; right: 30mm; bottom: 24mm; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; z-index: 2; }
  .titulo-cert { font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 44px; color: #1E3219; letter-spacing: .04em; }
  .titulo-cert::before, .titulo-cert::after { content: ''; display: inline-block; vertical-align: middle; width: 18mm; height: 1px; background: #F2AD0D; margin: 0 8mm; }
  .subtitulo-cert { font-size: 11px; letter-spacing: .32em; color: #303030; opacity: .65; text-transform: uppercase; margin-top: -2mm; }
  .nome-aluno { font-family: 'Playfair Display', Georgia, serif; font-weight: 600; font-size: 40px; color: #1E3219; line-height: 1.1; }
  .texto-cert { font-size: 13px; color: #303030; line-height: 1.75; max-width: 200mm; }
  .texto-cert strong { color: #1E3219; font-weight: 600; }
  .curso-destaque { font-size: 18px; font-weight: 600; color: #1E3219; margin: 2mm 0; }
  .rodape-cert { width: 100%; display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; }
  .assinatura { text-align: center; width: 72mm; }
  .linha-ass { border-top: 1px solid #303030; margin-bottom: 1.5mm; padding-top: 2mm; font-size: 9.5px; color: #303030; }
  .assinatura .cargo { font-size: 8px; opacity: .6; letter-spacing: .1em; text-transform: uppercase; margin-top: .5mm; }
  .validacao { display: flex; align-items: center; gap: 3mm; flex-shrink: 0; }
  .qr { width: 20mm; height: 20mm; background: #fff; padding: 1mm; border: 1px solid #E5E5E5; }
  .qr svg { width: 100%; height: 100%; display: block; }
  .codigo-validacao { text-align: left; line-height: 1.5; }
  .codigo-validacao .rotulo { font-size: 7px; letter-spacing: .16em; text-transform: uppercase; opacity: .55; }
  .codigo-validacao .codigo { font-family: 'Inter', monospace; font-size: 11px; font-weight: 700; color: #1E3219; letter-spacing: .08em; }
  .codigo-validacao .texto { font-size: 7px; opacity: .55; max-width: 40mm; margin-top: 1mm; }
  .pizza { width: 22mm; height: 22mm; position: relative; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .pizza svg { width: 100%; height: 100%; }
  .pizza-texto { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #1E3219; }
  .pizza-texto strong { font-size: 11px; letter-spacing: .02em; }
  .pizza-texto span { font-size: 6px; letter-spacing: .14em; opacity: .65; margin-top: 1px; }
  .info-registro { font-size: 9px; color: #303030; opacity: .55; text-align: right; line-height: 1.55; }
  @media print {
    @page { size: A4 landscape; margin: 0; }
    html, body { background: #fff; padding: 0; }
    body { display: block; }
    .folha { box-shadow: none; width: 297mm; height: 210mm; page-break-after: avoid; }
  }
</style></head><body>
<div class="folha">
  ${fundo ? `<img class="fundo-imagem" src="${fundo}" alt="">` : ''}
  ${
    moldura
      ? `<div class="faixa-topo"></div>
  <div class="moldura">
    <div class="canto tl"></div><div class="canto tr"></div><div class="canto bl"></div><div class="canto br"></div>
  </div>`
      : ''
  }
  <div class="conteudo-cert">
    <div>
      <div class="titulo-cert">CERTIFICADO</div>
      <div class="subtitulo-cert">de conclusão de curso</div>
    </div>
    <div class="nome-aluno">${registro.aluno_nome}</div>
    <div class="texto-cert">
      Concluiu com aproveitamento o curso
      <div class="curso-destaque">${registro.curso_titulo}</div>
      com carga horária de <strong>${registro.carga_horaria} horas</strong>, turma <strong>${registro.turma_codigo}</strong>,<br>
      realizada no período de <strong>${data(registro.data_inicio)}</strong> a <strong>${data(registro.data_fim)}</strong>.
    </div>
    <div class="rodape-cert">
      <div class="assinatura">
        <div class="linha-ass">Coordenação pedagógica</div>
        <div class="cargo">PIRAMUCLASS</div>
      </div>
      <div class="pizza">
        <svg width="56" height="56" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" fill="none" stroke="#E5E5E5" stroke-width="3"></circle>
          <circle cx="12" cy="12" r="9" fill="none" stroke="#F2AD0D" stroke-width="3"
            stroke-dasharray="${(registro.percentual / 100) * 2 * Math.PI * 9} ${2 * Math.PI * 9}"
            stroke-linecap="round"
            transform="rotate(-90 12 12)"></circle>
        </svg>
        <div class="pizza-texto">
          <strong>${registro.percentual}%</strong>
          <span>FREQ.</span>
        </div>
      </div>
      <div class="validacao">
        <div class="qr">${svg}</div>
        <div class="codigo-validacao">
          <div class="rotulo">Código de validação</div>
          <div class="codigo">${registro.codigo}</div>
          <div class="texto">Confira este certificado em ${window.location.origin}/validar</div>
        </div>
      </div>
      <div class="info-registro">
        Emitido em ${data(hojeISO())}<br>
        Turma ${registro.turma_codigo}
      </div>
    </div>
  </div>
</div>
<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script>
</body></html>`);
    janela.document.close();
  }

  function reimprimir(c) {
    const janela = window.open('', '_blank');
    if (!janela) {
      setErro('O navegador bloqueou a janela do certificado. Libere pop-ups para este site.');
      return;
    }
    preencherCertificado(janela, {
      aluno_nome: c.aluno_nome,
      curso_titulo: c.curso_titulo,
      carga_horaria: c.carga_horaria,
      turma_codigo: c.turma_codigo,
      data_inicio: c.data_inicio,
      data_fim: c.data_fim,
      percentual: c.percentual,
      codigo: c.codigo,
    });
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-[22px] font-semibold texto-titulo">Certificados</h1>
      </div>

      {erro && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {erro}
        </div>
      )}

      <div className="card mb-4">
        <p className="text-sm texto-suave">
          Emissão em A4 paisagem com código de validação e QR Code. Presença mínima exigida: 75%.
        </p>

        {carregando ? (
          <p className="mt-3 text-sm texto-suave">Carregando matrículas…</p>
        ) : lista.length === 0 ? (
          <p className="mt-3 text-sm texto-suave">Nenhuma matrícula ativa.</p>
        ) : (
          <table className="tabela mt-3">
            <thead>
              <tr>
                <th>Aluno</th>
                <th>Turma</th>
                <th>Presença</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => {
                const pode = m.percentual >= 75 && m.totalAulas > 0;
                return (
                  <tr key={m.id}>
                    <td>
                      <strong className="texto-titulo">{m.alunos?.nome || ''}</strong>
                    </td>
                    <td>
                      {(m.turmas?.codigo || 'sem código') + ' — '}
                      <span className="texto-suave">{m.turmas?.cursos?.titulo || ''}</span>
                    </td>
                    <td>
                      <strong
                        className={
                          pode ? 'text-verde-escuro dark:text-limao' : 'text-erro'
                        }
                      >
                        {m.percentual}%
                      </strong>
                      <div className="text-xs texto-suave">
                        {m.totalAulas === 0 ? 'sem aulas geradas' : `${m.totalAulas} aulas`}
                      </div>
                    </td>
                    <td className="text-right">
                      {pode ? (
                        <button
                          onClick={() => emitir(m)}
                          className="btn btn-primario px-3 py-1.5 text-xs"
                          disabled={emitindo === m.id}
                        >
                          {emitindo === m.id ? 'Emitindo…' : 'Emitir'}
                        </button>
                      ) : (
                        <span className="text-xs texto-suave">Presença insuficiente</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {emitidos.length > 0 && (
        <div className="card">
          <strong className="texto-titulo">Certificados emitidos</strong>
          <table className="tabela mt-3">
            <thead>
              <tr>
                <th>Aluno</th>
                <th>Curso</th>
                <th>Código</th>
                <th>Emitido</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {emitidos.map((c) => (
                <tr key={c.id}>
                  <td>{c.aluno_nome}</td>
                  <td>{c.curso_titulo}</td>
                  <td className="font-mono text-xs tracking-widest">{c.codigo}</td>
                  <td>{data(c.emitido_em)}</td>
                  <td className="whitespace-nowrap text-right">
                    <button
                      onClick={() => reimprimir(c)}
                      className="text-xs text-ciano hover:underline"
                    >
                      reimprimir
                    </button>
                    <a
                      href={`/validar?codigo=${encodeURIComponent(c.codigo)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-3 text-xs text-ciano hover:underline"
                    >
                      validar
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}