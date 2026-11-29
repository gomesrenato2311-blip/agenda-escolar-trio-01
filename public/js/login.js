// Tela de login (RN02)
const form = document.getElementById('form-login');
const msg = document.getElementById('msg');
const btn = document.getElementById('btn-entrar');

// Mensagem de sucesso vinda do cadastro
if (new URLSearchParams(location.search).get('cadastro') === 'ok') {
  mostrarMensagem(msg, 'Conta criada com sucesso! Entre com seu e-mail e senha.', 'sucesso');
}

// Se já houver sessão ativa, vai direto para a agenda
api('/api/me').then((r) => {
  if (r.ok) location.replace('agenda.html');
});

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  limparMensagem(msg);
  btn.disabled = true;
  const r = await api('/api/login', {
    method: 'POST',
    body: { email: form.email.value, senha: form.senha.value }
  });
  btn.disabled = false;
  if (r.ok) {
    location.replace('agenda.html');
  } else {
    mostrarMensagem(msg, (r.dados && r.dados.erro) || 'Erro ao entrar.', 'erro');
    form.senha.value = '';
  }
});
