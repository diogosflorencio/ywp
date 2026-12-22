// Só o que usamos do D1, para não depender dos tipos da Cloudflare.
export type Comando = {
  bind(...valores: unknown[]): Comando;
  run(): Promise<{ meta?: { changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
};
export type Banco = { prepare(sql: string): Comando };

export type Env = {
  DB?: Banco;
  GOOGLE_CLIENT_ID?: string;
  OPERADOR_EMAIL?: string;
  SESSAO_SEGREDO?: string;
  CRON_SEGREDO?: string;
  /** Certificado A1 para a conexão com o governo (binding mtls_certificates). */
  NFSE_MTLS?: { fetch: typeof fetch };
  /** O mesmo certificado, em PEM, para assinar o XML. A chave é Secret. */
  NFSE_CHAVE_PRIVADA?: string;
  NFSE_CERTIFICADO?: string;
  NFSE_AMBIENTE?: string;
  NFSE_CNPJ?: string;
  NFSE_IM?: string;
  NFSE_MUNICIPIO?: string;
  NFSE_SERIE?: string;
  NFSE_CODIGO_SERVICO?: string;
  NFSE_ALIQUOTA_ISS?: string;
  NFSE_OPCAO_SIMPLES?: string;
  NFSE_PERCENTUAL_SIMPLES?: string;
  NFSE_ASSINATURA?: string;
  /** IBS e CBS (Simples: a partir de 2027). Valores definidos com a contabilidade. */
  NFSE_IBSCBS_CST?: string;
  NFSE_IBSCBS_CLASSE?: string;
  NFSE_INDICADOR_OPERACAO?: string;
  NFSE_NBS?: string;
  /** CHAVE_<SISTEMA> e, se o endereço mudar, URL_<SISTEMA>. */
  [chave: string]: unknown;
};

export type Cliente = {
  nome: string | null;
  documento: string | null;
  email: string | null;
  endereco: {
    logradouro: string | null;
    numero: string | null;
    complemento: string | null;
    bairro: string | null;
    cidade: string | null;
    uf: string | null;
    cep: string | null;
  } | null;
};

export type Pagamento = {
  id: string;
  sistema: string;
  data: string;
  valor: number;
  estornado: number;
  taxa: number | null;
  metodo: string;
  plano: string | null;
  cliente: Cliente;
  teste: boolean;
};

export type Nota = {
  pagamento_id: string;
  status: "processando" | "emitida" | "testada" | "erro" | "cancelada" | "dispensada";
  ambiente: string;
  ref: string | null;
  numero_dps: number | null;
  numero: string | null;
  url: string | null;
  erro: string | null;
  atualizado: string;
};

export type Custo = {
  id: number;
  nome: string;
  categoria: string;
  valor: number;
  periodo: "mensal" | "anual" | "unico";
  inicio: string;
  fim: string | null;
  detalhes?: string | null;
  /** Cobranças confirmadas: mês (AAAA-MM) para o valor pago. */
  confirmados?: Record<string, number>;
};

export type Resumo = {
  sistema: string;
  geradoEm: string;
  usuarios: { total: number; novos30d: number; porPlano: Record<string, number> };
  assinaturas: {
    ativas: number;
    mensais: number;
    anuais: number;
    mrrCentavos: number;
    atrasadas: number;
    cancelamentoAgendado: number;
    novas30d: number;
    canceladas30d: number;
    porMes: { mes: string; novas: number; canceladas: number }[];
  };
};
