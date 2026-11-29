// Função de apoio: chama a API do servidor e devolve { ok, status, dados }.
async function api(url, opcoes = {}) {
  const config = { method: opcoes.method || 'GET', credentials: 'same-origin' };
  if (opcoes.body !== undefined) {
    config.headers = { 'Content-Type': 'application/json' };
    config.body = JSON.stringify(opcoes.body);
  }
  try {
    const resp = await fetch(url, config);
    let dados = null;
    try { dados = await resp.json(); } catch (e) { /* resposta sem corpo */ }
    return { ok: resp.ok, status: resp.status, dados };
  } catch (e) {
    return { ok: false, status: 0, dados: { erro: 'Não foi possível falar com o servidor.' } };
  }
}

// Mostra uma mensagem de erro ou sucesso em um elemento da página.
function mostrarMensagem(el, texto, tipo) {
  el.textContent = texto;
  el.className = 'msg ' + (tipo === 'sucesso' ? 'msg-sucesso' : 'msg-erro');
  el.hidden = false;
}

function limparMensagem(el) {
  el.textContent = '';
  el.hidden = true;
}
