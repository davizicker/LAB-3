import { AuthService, urlDaRaiz } from '../services/AuthService.js';

const form = document.getElementById('form-login');
const alerta = document.getElementById('alerta');
const botao = document.getElementById('btn-entrar');

function irParaPaginaInicial(usuario) {
  window.location.replace(urlDaRaiz(usuario.paginaInicial()));
}

// Se já houver sessão ativa, entra direto.
AuthService.usuarioAtual().then((u) => u && irParaPaginaInicial(u)).catch(() => {});

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  alerta.classList.add('d-none');
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;

  const textoOriginal = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Entrando...';
  try {
    const usuario = await AuthService.login(form.email.value, form.senha.value);
    irParaPaginaInicial(usuario);
  } catch (e) {
    alerta.textContent = e.message;
    alerta.classList.remove('d-none');
    botao.disabled = false;
    botao.innerHTML = textoOriginal;
  }
});
