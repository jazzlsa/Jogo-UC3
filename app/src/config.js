/* Configuração do jogo que muda conforme onde ele está publicado.
   pesquisaApi: endereço que recebe os registros do modo pesquisa.
   - "" (vazio): registros ficam só no aparelho (dá pra baixar em .json
     pela tela "Pesquisa").
   - URL completa do servidor no Cloudflare Pages (app/functions/): usada
     por todas as versões (Cloudflare, GitHub Pages, desktop e Android), já
     que o servidor aceita pedidos de qualquer origem.
   Só quem digita um código de participante envia algo, e os códigos só são
   distribuídos depois do TCLE assinado. */
window.UC3_CONFIG = {
  googleClientId: "1034071660002-lrh4sn0vm7057f0ob0a9hiqv8ngcs2mt.apps.googleusercontent.com",
  contaApi: "https://grand-round-uc3.pages.dev/api/conta",
  pesquisaApi: "https://grand-round-uc3.pages.dev/api/registro",
  versao: "0.9.66",
};
