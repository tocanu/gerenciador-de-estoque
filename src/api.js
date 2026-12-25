// Pede dados ao servidor local. Todo erro chega com uma mensagem que dá para mostrar na tela.
export async function api(method, args = {}) {
  let res;
  try {
    const r = await fetch('/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ method, args }) });
    res = await r.json();
  } catch {
    throw new Error('O sistema não respondeu. Veja se a janela "Estoque" ainda está aberta neste computador.');
  }
  if (!res.ok) {
    if (res.loginRequired) window.dispatchEvent(new Event('login-expirado'));
    throw Object.assign(new Error(res.error || 'Erro desconhecido'), { authRequired: !!res.authRequired });
  }
  return res.data;
}
