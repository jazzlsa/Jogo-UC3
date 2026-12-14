/* "Como se faz": boneco com os pontos de cada manobra e o passo a passo.
   Aparece junto do achado no exame físico. */

// Pontos num boneco de 200 x 300 visto de frente (o lado direito do paciente fica à esquerda).
const PULMAO = [[80, 80], [120, 80], [78, 104], [122, 104], [78, 128], [122, 128]];

const TECNICAS = [
  [/ausculta pulmonar/i, PULMAO, ["Paciente sentado, respirando fundo pela boca.", "Estetoscópio direto na pele, de cima para baixo.", "Compare sempre um lado com o outro no mesmo nível, na frente e nas costas."]],
  [/ausculta cardíaca/i, [[91, 88], [109, 88], [108, 102], [106, 122], [124, 130]], ["Focos: aórtico, pulmonar, aórtico acessório, tricúspide e mitral (nesta ordem).", "Diafragma para B1 e B2; campânula, de leve, para B3 e B4.", "Palpe o pulso carotídeo para identificar a B1."]],
  [/percussão do tórax|percussão torácica/i, PULMAO, ["Apoie o dedo médio de uma mão no espaço intercostal.", "Bata com a ponta do outro dedo médio, movendo só o punho.", "Compare os lados: claro pulmonar, maciço ou timpânico."]],
  [/jobert|loja hepática/i, [[80, 112], [79, 128], [78, 144]], ["Paciente deitado.", "Percuta a linha hemiclavicular e axilar direita, sobre o fígado.", "O normal é maciço; timpanismo ali sugere ar livre."]],
  [/frêmito/i, PULMAO, ["Encoste a borda ulnar da mão no tórax.", "Peça para o paciente falar “trinta e três”.", "Compare a vibração dos dois lados."]],
  [/murphy/i, [[80, 146]], ["Dedos sob o rebordo costal direito, na linha hemiclavicular.", "Peça uma inspiração profunda.", "Positivo se a dor interromper a inspiração."]],
  [/descompressão|blumberg/i, [[84, 176]], ["Comprima devagar e fundo o abdome.", "Retire a mão de uma vez.", "Dor maior na retirada indica irritação do peritônio."]],
  [/hidroaéreos/i, [[82, 144], [118, 144], [82, 174], [118, 174]], ["Ausculte antes de palpar.", "Estetoscópio de leve em cada quadrante.", "Conte os ruídos por pelo menos um minuto antes de dizer que não há."]],
  [/palpação (do |de )?abdo|palpação abdominal|fossa ilíaca|hipocôndrio/i, [[80, 144], [100, 140], [120, 144], [80, 174], [100, 180], [120, 174]], ["Paciente deitado, pernas semifletidas, mãos aquecidas.", "Palpação superficial e depois profunda.", "Comece longe da dor e deixe o ponto dolorido por último."]],
  [/giordano/i, [[76, 162], [124, 162]], ["Paciente sentado, de costas para você.", "Punho-percussão leve na região lombar, um lado de cada vez.", "Positivo se provocar dor aguda."]],
  [/linfonod|virchow/i, [[84, 50], [116, 50], [76, 68], [124, 68], [56, 100], [144, 100]], ["Use as polpas dos dedos, em movimentos circulares.", "Cervicais, supraclaviculares e axilares.", "Anote tamanho, consistência, mobilidade e dor."]],
  [/rigidez de nuca|meníng/i, [[100, 52]], ["Paciente deitado, sem travesseiro.", "Flexione a cabeça em direção ao peito.", "Resistência ou dor sugerem irritação meníngea."]],
  [/pupila/i, [[93, 30], [107, 30]], ["Ambiente com pouca luz.", "Compare o tamanho das duas pupilas.", "Ilumine um olho de cada vez e veja a contração dos dois."]],
  [/glasgow/i, [[100, 28]], ["Abertura ocular: 1 a 4.", "Resposta verbal: 1 a 5.", "Resposta motora: 1 a 6. Some: de 3 a 15."]],
  [/jugular/i, [[88, 54]], ["Cabeceira a 45°.", "Olhe o pulso venoso no pescoço, do lado direito.", "Meça a altura acima do ângulo esternal."]],
  [/panturrilha|homans/i, [[82, 262], [118, 262]], ["Compare as duas panturrilhas: volume, calor, cor.", "Palpe com cuidado buscando dor e empastamento.", "Meça a circunferência no mesmo nível. Homans sozinho é pouco confiável."]],
  [/derrame articular|periarticular|calor, rubor/i, [[84, 248]], ["Compare com o joelho do outro lado.", "Pressione acima da patela para empurrar o líquido.", "Toque a patela: se ela afundar e bater, há derrame (sinal da tecla)."]],
  [/força|reflexos/i, [[46, 150], [154, 150], [84, 248], [116, 248]], ["Peça movimentos contra a sua resistência, comparando os lados.", "Gradue a força de 0 a 5.", "Teste os reflexos com o martelo, membro relaxado."]],
  [/pulsos/i, [[88, 56], [46, 164], [154, 164], [86, 204], [118, 290]], ["Use o indicador e o médio.", "Carótida, radial, femoral e pediosos.", "Compare ritmo e amplitude dos dois lados."]],
  [/hidratação|turgor/i, [[100, 38], [44, 172]], ["Olhe mucosa oral e língua: úmidas ou secas.", "Pince a pele e solte: veja quanto demora para voltar.", "No idoso, prefira a pele sobre o esterno."]],
  [/escara|pressão \(/i, [[100, 212], [82, 288], [118, 288]], ["Mude o paciente de decúbito.", "Examine sacro, calcâneos e trocânteres.", "Anote vermelhidão que não clareia à pressão e feridas."]],
  [/raspagem/i, [[86, 96]], ["Passe a unha ou uma lâmina de leve sobre a mancha.", "Observe se aparece descamação fina.", "É o sinal de Zileri (sinal da unhada)."]],
  [/sensibilidade/i, [[86, 96]], ["Paciente de olhos fechados.", "Toque com algodão e com ponta romba, dentro e fora da mancha.", "Compare as respostas: perda sugere hanseníase."]],
  [/nervos periféricos/i, [[44, 128], [86, 250]], ["Ulnar: no sulco atrás do cotovelo.", "Fibular: atrás da cabeça da fíbula.", "Procure espessamento e dor, comparando os lados."]],
  [/distribuição e bordas|lesões/i, [[86, 90], [114, 90], [100, 150]], ["Exponha tronco e membros com boa luz.", "Veja onde estão as lesões e se são simétricas.", "Descreva cor, tamanho, bordas e relevo."]],
  [/fundo de olho/i, [[93, 30]], ["Sala escura, paciente olhando um ponto distante.", "Oftalmoscópio no seu olho do mesmo lado do olho examinado.", "Siga o reflexo vermelho até a papila: borrada sugere hipertensão intracraniana."]],
  [/cranianos/i, [[93, 30], [107, 30], [100, 42]], ["Pupilas e movimentos dos olhos (II, III, IV e VI).", "Face e sensibilidade (V e VII).", "Audição, deglutição, ombros e língua (VIII a XII)."]],
  [/palidez|icterícia|mucocutânea/i, [[93, 30], [100, 42]], ["Use luz natural.", "Puxe a pálpebra inferior para ver a conjuntiva.", "Procure amarelo na esclera e embaixo da língua."]],
  [/toque retal/i, [], ["Explique o exame e peça consentimento.", "Paciente em decúbito lateral esquerdo, dedo enluvado e lubrificado.", "Avalie esfíncter, paredes, próstata ou massas e olhe a luva."]],
  [/orofaringe|waldeyer/i, [[100, 42]], ["Boa luz e abaixador de língua.", "Peça para o paciente dizer “aaa”.", "Olhe amígdalas, úvula e mucosa."]],
  [/temperatura/i, [[56, 100]], ["Axila seca.", "Termômetro por tempo suficiente.", "Observe também o estado geral e o nível de consciência."]],
  [/perfusão|sudorese/i, [[44, 176], [156, 176]], ["Aperte a polpa do dedo por 5 segundos e solte.", "A cor deve voltar em até 3 segundos.", "Sinta a temperatura e o suor da pele."]],
  [/couro cabeludo|temporal/i, [[82, 24]], ["Inspecione e palpe todo o couro cabeludo.", "Procure hematoma, ferida e afundamento.", "Na suspeita de trauma cervical, não mexa o pescoço."]],
  [/edema/i, [[82, 268], [118, 268]], ["Pressione com o polegar sobre a tíbia por alguns segundos.", "Veja se fica uma depressão (cacifo).", "Anote até que altura vai e compare os lados."]],
  [/tofos/i, [[44, 176], [82, 290], [44, 128]], ["Olhe mãos, pés, cotovelos e orelhas.", "Procure nódulos firmes, às vezes esbranquiçados.", "Sua ausência não afasta gota."]],
];

function bonecoSVG(pontos) {
  const pele = "#f2d3b8", traco = "#a9785a";
  const membro = d => `<path d="${d}" stroke="${traco}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${pele}" stroke-width="17" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 200 300" width="130" height="195" role="img" aria-label="Pontos da manobra" style="flex:none">
    ${membro("M66 76L46 132L44 176")}${membro("M134 76L154 132L156 176")}
    ${membro("M86 196L82 248L80 290")}${membro("M114 196L118 248L120 290")}
    <path d="M62 68Q100 56 138 68L128 150L134 206Q100 222 66 206L72 150Z" fill="${pele}" stroke="${traco}"/>
    <rect x="91" y="44" width="18" height="22" fill="${pele}"/>
    <circle cx="100" cy="30" r="22" fill="${pele}" stroke="${traco}"/>
    <circle cx="100" cy="160" r="2.5" fill="${traco}"/>
    ${pontos.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="#0f7a66"/><text x="${x}" y="${y + 3.5}" fill="#fff" font-size="10" font-weight="bold" text-anchor="middle">${i + 1}</text>`).join("")}
  </svg>`;
}

function comoFazerHTML(nome) {
  if (/cardíaca e pulmonar/i.test(nome)) return comoFazerHTML("Ausculta cardíaca") + comoFazerHTML("Ausculta pulmonar");
  const t = TECNICAS.find(([re]) => re.test(nome));
  if (!t) return "";
  return `<div style="display:flex;gap:12px;align-items:center;margin-top:10px;padding:10px;border:1px solid #cfe0da;border-radius:8px;background:#fff">
    ${bonecoSVG(t[1])}
    <div style="font-size:12.5px"><strong>Como se faz: ${nome.toLowerCase()}</strong><ol style="margin:6px 0 0;padding-left:18px">${t[2].map(p => `<li>${p}</li>`).join("")}</ol></div>
  </div>`;
}
