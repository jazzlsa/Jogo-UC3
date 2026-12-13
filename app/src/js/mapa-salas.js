/* Paredes e móveis dentro dos prédios. */
/* Parede do fundo (as duas primeiras linhas) e móveis de cada tipo de lugar. */
function enfeitarSala(g) {
  const T = TILE, [a, b] = PISOS[lugar];
  mapaAtual().forEach((linha, y) => [...linha].forEach((c, x) => {
    if (c !== "#") {
      pintar(g, (x + y) % 2 ? a : b, x * T, y * T, T, T);
      pintar(g, "rgba(0,0,0,.05)", x * T, y * T + T - 1, T, 1);
      pintar(g, "rgba(0,0,0,.05)", x * T + T - 1, y * T, 1, T);
    }
  }));
  const parede = { icb: "#cfe0d5", fmusp: "#efe3c8", hc: "#d5e5ee", hu: "#e4e9d6", incor: "#efd9d6" }[lugar] || PISOS[lugar][1];
  pintar(g, degrade(g, 0, 0, 0, 2 * T, ["#fbfbf6", parede]), T, 0, 13 * T, 2 * T);
  pintar(g, "#8a6a52", T, 2 * T - 6, 13 * T, 6); // rodapé
  pintar(g, degrade(g, 0, 2 * T, 0, 2 * T + 14, ["rgba(0,0,0,.2)", "rgba(0,0,0,0)"]), T, 2 * T, 13 * T, 14);

  const janela = x => {
    caixa(g, x * T, 22, 2 * T, 46, 3, "#a9d8ee");
    bola(g, "#6cab6d", x * T + 18, 62, 11); bola(g, "#5f9c63", x * T + 36, 64, 9);
    pintar(g, "#fff", x * T + T - 1, 22, 3, 46); pintar(g, "#fff", x * T, 43, 2 * T, 3);
  };
  if (lugar === "fmusp") {
    // Lousa e tela de projeção com uma lâmina.
    caixa(g, 3.6 * T, 24, 4 * T, 46, 3, "#2f5d4a");
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.4;
    [[34, 70], [44, 52], [54, 90]].forEach(([y, w]) => { g.beginPath(); g.moveTo(3.9 * T, y); g.lineTo(3.9 * T + w, y); g.stroke(); });
    g.beginPath(); g.arc(6.7 * T, 47, 14, 0, Math.PI * 2); g.stroke();
    caixa(g, 8.2 * T, 22, 2.6 * T, 48, 2, "#fff");
    [[18, 40, 11, "#c0508a"], [44, 52, 14, "#d978a8"], [72, 38, 12, "#8e4fa3"], [86, 58, 7, "#c0508a"]].forEach(([dx, y, r, cor]) => bola(g, cor, 8.2 * T + dx, y, r));
    janela(1.3); janela(11.7);
  } else if (lugar === "icb") {
    // Prateleiras com vidraria e cartaz de célula.
    [1.4, 9.2].forEach(x => [40, 66].forEach(y => {
      pintar(g, "#8a6a52", x * T, y, 3.4 * T, 4);
      ["#4fb3a9", "#e8708a", "#f2c14e", "#7c8fd6", "#6cab6d"].forEach((cor, i) => {
        const fx = x * T + 10 + i * 26;
        pintar(g, "#e8f4f6", fx + 4, y - 18, 6, 8); caixa(g, fx, y - 12, 14, 12, 4, cor);
      });
    }));
    caixa(g, 5.8 * T, 24, 2.4 * T, 46, 3, "#fff");
    bola(g, "#bfe3d0", 7 * T, 47, 19); bola(g, "#7c8fd6", 7 * T + 4, 45, 7); bola(g, "#e8708a", 7 * T - 9, 54, 3);
  } else {
    // Enfermaria: janelas, relógio e identificação.
    janela(1.4); janela(11.6);
    bola(g, "#fff", 10 * T, 44, 15); g.strokeStyle = "#2f3f45"; g.lineWidth = 2;
    g.beginPath(); g.arc(10 * T, 44, 15, 0, Math.PI * 2); g.moveTo(10 * T, 34); g.lineTo(10 * T, 44); g.lineTo(10 * T + 8, 47); g.stroke();
    if (lugar === "incor") {
      caixa(g, 4.4 * T, 26, 3.4 * T, 42, 4, "#122a24");
      g.strokeStyle = "#5dffa0"; g.lineWidth = 2; g.beginPath(); g.moveTo(4.5 * T, 50);
      [0, 1, 2].forEach(i => [[12, 50], [18, 34], [24, 62], [30, 50], [42, 50]].forEach(([dx, y]) => g.lineTo(4.5 * T + i * 42 + dx, y)));
      g.stroke();
    } else {
      caixa(g, 4.8 * T, 28, 38, 38, 6, "#fff");
      pintar(g, "#d3453f", 4.8 * T + 15, 34, 8, 26); pintar(g, "#d3453f", 4.8 * T + 6, 43, 26, 8);
      caixa(g, 6.4 * T, 30, 1.8 * T, 34, 4, "#1f6fb2");
      g.fillStyle = "#fff"; g.font = "bold 20px sans-serif"; g.textAlign = "center";
      g.fillText(LUGARES[lugar].sigla, 7.3 * T, 54);
    }
  }

  // Móveis.
  const m = mapaAtual();
  m.forEach((linha, y) => [...linha].forEach((c, x) => {
    if (c !== "m") return;
    const px = x * T, py = y * T;
    if (lugar === "fmusp") { // carteira, cadeira e, em algumas, colega assistindo
      caixa(g, px + 3, py + 4, T - 6, 17, 3, "#b98a5a");
      pintar(g, "#fff", px + 10, py + 8, 14, 9); pintar(g, "#7c8fd6", px + 12, py + 11, 10, 1.5);
      caixa(g, px + 9, py + 25, 22, 12, 4, "#4f6d8a");
      if ((x * 3 + y) % 4 === 0) {
        sprite(g, CABECA, px + 12, py + 16, 2, { h: ["#2a2320", "#8a5a2f", "#c9a04e"][x % 3] });
      }
    } else if (lugar === "icb") { // bancada com pia, frascos e microscópio
      pintar(g, "#6e7f86", px, py + 8, T, 24); pintar(g, "#dfe7e9", px, py + 4, T, 14);
      pintar(g, "rgba(0,0,0,.2)", px, py + 18, T, 2);
      if (x % 3 === 0) { caixa(g, px + 8, py - 4, 12, 14, 4, "#4fb3a9"); caixa(g, px + 24, py + 1, 9, 9, 3, "#e8708a"); }
      else if (x % 3 === 1) { caixa(g, px + 8, py + 7, 24, 9, 4, "#9fb7c0"); pintar(g, "#6e7f86", px + 19, py - 2, 3, 10); }
      else sprite(g, MICROSCOPIO, px + 10, py - 12, 2);
      pintar(g, "rgba(255,255,255,.35)", px + 6, py + 23, T - 12, 3);
    } else if (y === 7) { // posto de enfermagem
      pintar(g, "#7f9aa6", px, py + 10, T, 24); pintar(g, "#f2f5f6", px, py + 5, T, 9);
      if (x === 11) { caixa(g, px + 9, py - 8, 22, 15, 2, "#26363d"); pintar(g, "#7fd6c2", px + 12, py - 5, 16, 9); }
    } else { // leito vazio, suporte de soro e biombo
      sombra(g, px + 20, py + 37, 17);
      caixa(g, px + 5, py, 30, 8, 3, "#8fa3ad");
      caixa(g, px + 6, py + 6, 28, 30, 4, "#fff");
      caixa(g, px + 10, py + 8, 20, 8, 3, "#e8eef1");
      caixa(g, px + 7, py + 20, 26, 15, 3, "#b9d8c9");
      pintar(g, "#8fa3ad", px + 37, py - 8, 2, 38); caixa(g, px + 34, py - 12, 8, 11, 3, "#cfeaf3");
    }
  }));
  if (m[5].includes("m") && m[5].indexOf("m") === 4 && lugar !== "fmusp") {
    [4.95, 6.95, 8.95].forEach(x => { pintar(g, "#8fa3ad", x * T - 1, 5 * T - 10, 3, 44); pintar(g, "rgba(143,195,217,.55)", x * T + 1, 5 * T - 8, 7, 34); });
  }

  // Entrada e saída.
  pintar(g, "#2f7d4f", 6.6 * T, 9.55 * T, 1.8 * T, .4 * T);
  pintar(g, "#a9825a", 7 * T + 6, 10 * T + 4, T - 12, T - 4);
  // Plantas nos cantos.
  [[1, 2], [13, 2], [1, 9], [13, 9]].forEach(([x, y]) => {
    pintar(g, "#b96a47", x * T + 12, y * T + 24, 16, 13);
    bola(g, "#4f9a5b", x * T + 20, y * T + 16, 11); bola(g, "#62b06d", x * T + 13, y * T + 22, 7); bola(g, "#62b06d", x * T + 28, y * T + 21, 7);
  });
}
