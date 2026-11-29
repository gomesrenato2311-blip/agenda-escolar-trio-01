// Tela de cadastro (RN01)
const form = document.getElementById('form-cadastro');
const msg = document.getElementById('msg');
const btn = document.getElementById('btn-cadastrar');

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  limparMensagem(msg);
  btn.disabled = true;
  const r = await api('/api/cadastro', {
    method: 'POST',
    body: { nome: form.nome.value, email: form.email.value, senha: form.senha.value }
  });
  if (r.ok) {
    mostrarMensagem(msg, 'Cadastro realizado com sucesso! Redirecionando para o login...', 'sucesso');
    setTimeout(() => location.replace('index.html?cadastro=ok'), 1500);
  } else {
    btn.disabled = false;
    mostrarMensagem(msg, (r.dados && r.dados.erro) || 'Erro ao cadastrar.', 'erro');
  }
});
