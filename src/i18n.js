// Idioma da interface: EN (padrão) ou PT. A escolha vale para o app inteiro e fica salva no navegador.
// `?lang=pt` ou `?lang=en` na URL tem prioridade sobre a escolha salva.
//
// Uso: L('Overview', 'Visão geral'). O App re-renderiza quando o idioma muda, então basta chamar L()
// dentro do render de cada componente.

const KEY = 'lang';

function initialLang() {
  if (typeof window === 'undefined') return 'en'; // scripts de exportação rodam no Node
  const q = new URLSearchParams(window.location.search).get('lang');
  if (q === 'pt' || q === 'en') return q;
  try {
    return localStorage.getItem(KEY) === 'pt' ? 'pt' : 'en';
  } catch {
    return 'en';
  }
}

let current = initialLang();

export const getLang = () => current;

export function setLang(lang) {
  current = lang === 'pt' ? 'pt' : 'en';
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* navegador sem armazenamento: o idioma vale só nesta sessão */
  }
}

export const L = (en, pt) => (current === 'pt' ? pt : en);

/** Locale para números e datas (ex.: 'en-US' ou 'pt-BR'). */
export const locale = () => (current === 'pt' ? 'pt-BR' : 'en-US');

/** Escolhe o texto do idioma atual de um objeto { en, pt }. */
export const pick = (o) => (o && typeof o === 'object' ? (current === 'pt' ? o.pt : o.en) : o);
