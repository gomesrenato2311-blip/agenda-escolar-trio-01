// Tela da agenda (RN03, RN04, RN05, RN06)
const form = document.getElementById('form-tarefa');
const tituloForm = document.getElementById('titulo-form');
const msg = document.getElementById('msg');
const lista = document.getElementById('lista');
const vazio = document.getElementById('vazio');
const btnSalvar = document.getElementById('btn-salvar');
const btnCancelar = document.getElementById('btn-cancelar');
const saudacao = document.getElementById('saudacao');

let tarefas = [];
let editandoId = null;

const irParaLogin = () => location.replace('index.html');

// "2026-12-05" -> "05/12/2026" (sem usar Date, para não sofrer com fuso horário)
const formatarData = (iso) => iso.split('-').reverse().join('/');

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto; // textContent evita injeção de HTML
  return el;
}

function montarCartao(t) {
  const li = criar('li', 'cartao tarefa');

  const cab = criar('div', 'tarefa-cabecalho');
  cab.append(criar('h3', '', t.titulo), criar('span', 'tipo', t.tipo));
  li.append(cab);

  li.append(criar('p', '', 'Entrega: ' + formatarData(t.dataEntrega)));
  if (t.descricao) li.append(criar('p', '', t.descricao));

  if (t.lembrete && t.previaLembrete) {
    li.append(criar('p', 'lembrete-status', 'Lembrete solicitado'));
    const previa = criar('div', 'previa');
    previa.append(
      criar('p', '', 'Para: ' + t.previaLembrete.destinatario),
      criar('p', '', 'Título: ' + t.previaLembrete.titulo),
      criar('p', '', 'Data: ' + formatarData(t.previaLembrete.data))
    );
    li.append(previa);
  }

  const acoes = criar('div', 'tarefa-acoes');
  const editar = criar('button', 'btn btn-secundario', 'Editar');
  editar.type = 'button';
  editar.addEventListener('click', () => iniciarEdicao(t));
  const excluir = criar('button', 'btn btn-excluir', 'Excluir');
  excluir.type = 'button';
  excluir.addEventListener('click', () => excluirTarefa(t));
  acoes.append(editar, excluir);
  li.append(acoes);
  return li;
}

function desenharLista() {
  lista.replaceChildren(...tarefas.map(montarCartao));
  vazio.hidden = tarefas.length > 0; // RN04: mensagem para agenda vazia
}

async function carregarTarefas() {
  const r = await api('/api/tarefas');
  if (r.status === 401) return irParaLogin();
  if (!r.ok) return mostrarMensagem(msg, (r.dados && r.dados.erro) || 'Erro ao carregar tarefas.', 'erro');
  tarefas = r.dados; // o servidor já devolve em ordem crescente de data
  desenharLista();
}

function sairDaEdicao() {
  editandoId = null;
  form.reset();
  tituloForm.textContent = 'Nova tarefa';
  btnCancelar.hidden = true;
}

function iniciarEdicao(t) {
  editandoId = t.id;
  form.titulo.value = t.titulo;
  form.tipo.value = t.tipo;
  form.data.value = t.dataEntrega;
  form.descricao.value = t.descricao;
  form.lembrete.checked = t.lembrete;
  tituloForm.textContent = 'Editar tarefa';
  btnCancelar.hidden = false;
  limparMensagem(msg);
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  form.titulo.focus();
}

async function excluirTarefa(t) {
  // RN05: pede confirmação; se cancelar, a tarefa é mantida
  if (!confirm('Deseja realmente excluir a tarefa "' + t.titulo + '"?')) return;
  const r = await api('/api/tarefas/' + t.id, { method: 'DELETE' });
  if (r.status === 401) return irParaLogin();
  if (!r.ok) return mostrarMensagem(msg, (r.dados && r.dados.erro) || 'Erro ao excluir.', 'erro');
  if (editandoId === t.id) sairDaEdicao();
  mostrarMensagem(msg, 'Tarefa excluída.', 'sucesso');
  await carregarTarefas();
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  limparMensagem(msg);
  btnSalvar.disabled = true;
  const corpo = {
    titulo: form.titulo.value,
    tipo: form.tipo.value,
    dataEntrega: form.data.value,
    descricao: form.descricao.value,
    lembrete: form.lembrete.checked
  };
  const r = editandoId
    ? await api('/api/tarefas/' + editandoId, { method: 'PUT', body: corpo })
    : await api('/api/tarefas', { method: 'POST', body: corpo });
  btnSalvar.disabled = false;
  if (r.status === 401) return irParaLogin();
  if (!r.ok) return mostrarMensagem(msg, (r.dados && r.dados.erro) || 'Erro ao salvar.', 'erro');

  const foiEdicao = editandoId !== null;
  sairDaEdicao();
  mostrarMensagem(msg, foiEdicao ? 'Tarefa atualizada com sucesso.' : 'Tarefa salva com sucesso.', 'sucesso');
  await carregarTarefas();
});

btnCancelar.addEventListener('click', () => {
  sairDaEdicao();
  limparMensagem(msg);
});

document.getElementById('btn-sair').addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  irParaLogin();
});

async function iniciar() {
  const r = await api('/api/me'); // sem login, volta para a tela de entrada
  if (!r.ok) return irParaLogin();
  saudacao.textContent = 'Olá, ' + r.dados.nome;
  await carregarTarefas();
}

// Ao voltar pelo histórico (cache do navegador), confere o login de novo
window.addEventListener('pageshow', (ev) => {
  if (ev.persisted) iniciar();
});

iniciar();
