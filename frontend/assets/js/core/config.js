const API_BASE_PRODUCAO = 'https://caseirosdavovo-backend.vercel.app/api';
const apiBaseConfigurada = globalThis.CASEIRINHOS_CONFIG?.apiBase;
const apiBaseLocal = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)
  ? 'http://localhost:3001/api'
  : API_BASE_PRODUCAO;

export const CONFIG = Object.freeze({
  moeda: 'BRL',
  localidade: 'pt-BR',
  fusoHorario: 'America/Sao_Paulo',
  parcelasSemJuros: 6,
  valorMinimoParcela: 5,
  caminhoParciais: '/partials',
  apiBase: typeof apiBaseConfigurada === 'string' && apiBaseConfigurada.trim()
    ? apiBaseConfigurada.trim().replace(/\/+$/, '')
    : apiBaseLocal,
  upload: Object.freeze({
    tiposAceitos: ['image/jpeg', 'image/png'],
    tamanhoMaximoBytes: 4 * 1024 * 1024, // igual ao backend (a Vercel recusa requisições acima de ~4,5 MB)
  }),
});