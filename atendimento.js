
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: atendimento.js
   VERSAO: 3.4.0

   ETAPA 03 - ATUALIZACAO COMERCIAL E FINANCEIRA

   DEPENDENCIAS:
   config.js V3.4.0
   precos.js
   atendimento.html
   comercial.css
   header.js

   FUNCIONALIDADES:
   - Catalogo comercial.
   - Simulacao de honorarios.
   - Gerenciamento do carrinho.
   - Elegibilidade comercial para Pix.
   - Politica de cancelamento.
   - Integracao com checkout.
   - Separacao entre teste e producao.

   A autorizacao financeira pertence ao servidor.
   ========================================================== */

"use strict";

(() => {

    /* ======================================================
       01. CONFIGURACOES
       CORRECOES 03.01 E 03.02
       ====================================================== */

    const VERSAO = "3.4.0";

    const CONFIG = window.CC_CONFIG || null;

    const PRECOS = window.CCPrecos || null;

    const AMBIENTE = CONFIG?.ambiente || "indisponivel";

    const CHAVE = CONFIG?.armazenamento?.carrinho;

    const CHAVE_METADADOS =
        CONFIG?.armazenamento?.carrinhoMetadados;

    const LIMITE_CATALOGO = 28;

    const LIMITE_SERVICOS =
        CONFIG?.comercial?.limiteServicosCarrinho ?? 28;

    const SERVICOS_POR_PAGINA =
        CONFIG?.comercial?.servicosPorPagina ?? 4;

    const LIMITE_VINCULOS = 10000;

    const LIMITE_STORAGE = 262144;

    const LIMITE_VALOR_SERVICO = 1000000000;

    let limiteCatalogo = SERVICOS_POR_PAGINA;

    let iniciando = true;

    let transferindo = false;

    let carrinhoPersistido = true;

    let assinaturaPersistida = null;

    const carrinho = new Map();

    const $ = id => document.getElementById(id);

    const formatador = new Intl.NumberFormat(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    );

    /* ======================================================
       02. FUNCOES AUXILIARES
       ====================================================== */

    function elemento(tag, texto = "") {

        const e = document.createElement(tag);

        e.textContent = texto;

        return e;

    }

    function botao(texto, acao) {

        const b = elemento("button", texto);

        b.type = "button";

        b.addEventListener("click", acao);

        return b;

    }

    function money(centavos) {

        if (
            !Number.isSafeInteger(centavos) ||
            centavos < 0
        ) {

            return "—";

        }

        return formatador.format(centavos / 100);

    }

    function objetoValido(valor) {

        return (
            valor !== null &&
            typeof valor === "object" &&
            !Array.isArray(valor)
        );

    }

    function congelar(objeto) {

        if (
            objeto === null ||
            typeof objeto !== "object" ||
            Object.isFrozen(objeto)
        ) {

            return objeto;

        }

        Object.values(objeto).forEach(congelar);

        return Object.freeze(objeto);

    }

    function definirTexto(id, texto) {

        const destino = $(id);

        if (destino) {

            destino.textContent = texto;

        }

    }

    function definirStatus(texto) {

        const destino = $("status-carrinho");

        if (!destino) return;

        destino.textContent = texto;

        destino.setAttribute("aria-live", "polite");

    }

    /* ======================================================
       03. VALIDACAO DA CONFIGURACAO

       Nenhuma configuracao local autoriza pagamentos.
       ====================================================== */

    function validarConfiguracao() {

        if (!objetoValido(CONFIG)) {

            throw new Error("Configuração central ausente.");

        }

        if (!["teste", "producao"].includes(AMBIENTE)) {

            throw new Error("Ambiente inválido.");

        }

        if (
            CONFIG.homologacao !== (AMBIENTE === "teste") ||
            CONFIG.producao !== (AMBIENTE === "producao") ||
            CONFIG.checkout?.ambiente !== AMBIENTE ||
            CONFIG.pagamento?.ambiente !== AMBIENTE ||
            CONFIG.cancelamento?.ambiente !== AMBIENTE
        ) {

            throw new Error("Ambientes incompatíveis.");

        }

        if (
            typeof CHAVE !== "string" ||
            !CHAVE.trim() ||
            typeof CHAVE_METADADOS !== "string" ||
            !CHAVE_METADADOS.trim() ||
            CHAVE === CHAVE_METADADOS
        ) {

            throw new Error("Armazenamento inválido.");

        }

        if (
            !Number.isSafeInteger(LIMITE_SERVICOS) ||
            LIMITE_SERVICOS < 1 ||
            LIMITE_SERVICOS > LIMITE_CATALOGO ||
            !Number.isSafeInteger(SERVICOS_POR_PAGINA) ||
            SERVICOS_POR_PAGINA < 1 ||
            SERVICOS_POR_PAGINA > LIMITE_CATALOGO
        ) {

            throw new Error("Limites comerciais inválidos.");

        }

        if (
            CONFIG.seguranca?.validarValoresNoServidor !== true ||
            CONFIG.pagamento?.exigirAutorizacaoServidor !== true ||
            CONFIG.pagamento?.confirmarSomentePeloServidor !== true
        ) {

            throw new Error("Configuração financeira insegura.");

        }

        if (
            AMBIENTE === "teste" &&
            (
                CONFIG.pagamento.producaoHabilitada === true ||
                CONFIG.seguranca.permitirPagamentoReal === true
            )
        ) {

            throw new Error("Ambiente financeiro inconsistente.");

        }

        if (
            !Number.isInteger(
                CONFIG.cancelamento?.prazoArrependimentoDias
            ) ||
            CONFIG.cancelamento.prazoArrependimentoDias < 7
        ) {

            throw new Error("Política de cancelamento inválida.");

        }

        obterEnderecoCheckout();

    }

    /* ======================================================
       04. ESTRUTURA DOS SERVICOS
       ====================================================== */

    function servico(
        codigo,
        nome,
        preco,
        tipo,
        consultaPrevia,
        documentos,
        motivo = "",
        ativo = true
    ) {

        return congelar({

            codigo,

            nome,

            preco,

            tipo,

            consultaPrevia,

            documentos,

            motivo,

            ativo,

            quantidade: 1,

            escopoValidado: false,

            pagamentoAntecipado:
                !consultaPrevia &&
                ["fixo", "sessao"].includes(tipo)

        });

    }

    /* ======================================================
       05. CATALOGO COMERCIAL
       CORRECAO 03.09

       Preservados os 28 servicos originais.
       Valores em centavos.
       ====================================================== */

    const CATALOGO = congelar([

        servico(
            "mei-abertura",
            "Formalização de MEI",
            0,
            "gratuito",
            false,
            [
                "Atividade pretendida",
                "Endereço pretendido",
                "Informações cadastrais"
            ]
        ),

        servico(
            "mei-alteracao",
            "Alteração de MEI",
            40000,
            "fixo",
            false,
            [
                "CCMEI",
                "Descrição da alteração"
            ]
        ),

        servico(
            "mei-baixa",
            "Baixa de MEI",
            60000,
            "variavel",
            true,
            [
                "CCMEI",
                "Situação das obrigações",
                "Informações sobre débitos"
            ],
            "Necessária análise das pendências."
        ),

        servico(
            "dasn",
            "Declaração anual DASN-SIMEI",
            25000,
            "fixo",
            false,
            [
                "CNPJ",
                "Receitas anuais",
                "Informações sobre empregados",
                "Ano da declaração"
            ]
        ),

        servico(
            "dirpf",
            "Declaração de Imposto de Renda PF",
            30000,
            "variavel",
            true,
            [
                "Ano-exercício",
                "Comprovantes de rendimentos",
                "Informações de bens e direitos",
                "Informações de dependentes"
            ],
            "O valor depende da complexidade da declaração."
        ),

        servico(
            "ditr",
            "Declaração de ITR",
            35000,
            "variavel",
            true,
            [
                "CIB",
                "Dados do imóvel rural",
                "CCIR, quando aplicável",
                "Informações sobre utilização da terra"
            ],
            "Necessária análise dos dados do imóvel rural."
        ),

        servico(
            "nfse",
            "Emissão de NFS-e",
            5000,
            "fixo",
            false,
            [
                "Dados da operação",
                "Dados do tomador",
                "Inscrição municipal, quando aplicável"
            ]
        ),

        servico(
            "nfe",
            "Emissão de NF-e",
            10000,
            "variavel",
            true,
            [
                "Dados da operação",
                "Dados dos produtos",
                "Inscrição estadual, quando aplicável"
            ],
            "Necessária análise da operação e tributação."
        ),

        servico(
            "cnd",
            "Emissão de certidão",
            20000,
            "fixo",
            false,
            [
                "Identificação do contribuinte",
                "Tipo de certidão solicitada"
            ]
        ),

        servico(
            "consultoria",
            "Consultoria contábil",
            25000,
            "sessao",
            false,
            [
                "Descrição da demanda",
                "Documentos relacionados ao assunto"
            ]
        ),

        servico(
            "tributaria",
            "Consultoria tributária",
            62500,
            "sessao",
            false,
            [
                "Regime tributário",
                "Descrição da demanda",
                "Informações fiscais"
            ]
        ),

        servico(
            "planejamento",
            "Planejamento tributário",
            76000,
            "variavel",
            true,
            [
                "Regime tributário",
                "Faturamento",
                "Atividades empresariais",
                "Informações sobre despesas"
            ],
            "Necessária avaliação técnica."
        ),

        servico(
            "rescisao",
            "Cálculo de rescisão trabalhista",
            10000,
            "variavel",
            true,
            [
                "Dados do vínculo empregatício",
                "Histórico de remuneração",
                "Motivo do desligamento",
                "Convenção coletiva aplicável"
            ],
            "Necessária análise das condições trabalhistas."
        ),

        servico(
            "abertura-sn",
            "Abertura de empresa - Simples Nacional",
            80000,
            "variavel",
            true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social"
            ],
            "Necessária análise de viabilidade."
        ),

        servico(
            "abertura-lp",
            "Abertura de empresa - Lucro Presumido",
            95000,
            "variavel",
            true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social"
            ],
            "Necessária análise societária e tributária."
        ),

        servico(
            "abertura-lr",
            "Abertura de empresa - Lucro Real",
            120000,
            "variavel",
            true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social",
                "Projeção de faturamento"
            ],
            "Necessária análise contábil e fiscal."
        ),

        servico(
            "alteracao",
            "Alteração empresarial",
            60000,
            "variavel",
            true,
            [
                "Contrato social",
                "CNPJ",
                "Descrição da alteração"
            ],
            "Necessária análise dos atos empresariais."
        ),

        servico(
            "baixa",
            "Baixa empresarial",
            80000,
            "variavel",
            true,
            [
                "Contrato social",
                "CNPJ",
                "Situação fiscal",
                "Informações sobre obrigações pendentes"
            ],
            "Necessária análise das obrigações."
        ),

        servico(
            "mensal",
            "Contabilidade mensal",
            40000,
            "mensal",
            true,
            [
                "CNPJ e ato constitutivo",
                "Documentos fiscais",
                "Informações de folha"
            ],
            "Honorários sujeitos à aprovação e contrato."
        ),

        servico(
            "regularizacao",
            "Regularização empresarial",
            35000,
            "diagnostico",
            true,
            [
                "CNPJ",
                "Relatórios de pendências",
                "Notificações recebidas"
            ],
            "Execução orçada separadamente."
        ),

        servico(
            "recuperacao-creditos",
            "Recuperação de créditos tributários",
            50000,
            "diagnostico",
            true,
            [
                "Documentos fiscais",
                "Apurações tributárias",
                "Comprovantes de recolhimento"
            ],
            "Necessária análise dos créditos."
        ),

        servico(
            "balanco-retroativo",
            "Balanço patrimonial retroativo",
            35000,
            "diagnostico",
            true,
            [
                "Balancetes existentes",
                "Extratos bancários",
                "Documentos contábeis"
            ],
            "Valor da execução sujeito à análise."
        ),

        servico(
            "escrituracao-retroativa",
            "Escrituração contábil retroativa",
            40000,
            "diagnostico",
            true,
            [
                "Documentos contábeis",
                "Documentos fiscais",
                "Períodos pendentes"
            ],
            "Necessário avaliar o volume de documentos."
        ),

        servico(
            "revisao-fiscal",
            "Revisão fiscal",
            62500,
            "diagnostico",
            true,
            [
                "Apurações fiscais",
                "Declarações transmitidas",
                "Documentos fiscais"
            ],
            "Necessária definição do escopo."
        ),

        servico(
            "diagnostico-endividamento",
            "Diagnóstico de endividamento",
            35000,
            "diagnostico",
            true,
            [
                "Relação de dívidas",
                "Contratos financeiros",
                "Informações de receitas e despesas"
            ],
            "Necessária análise financeira."
        ),

        servico(
            "reestruturacao",
            "Reestruturação empresarial",
            62500,
            "diagnostico",
            true,
            [
                "Contrato social",
                "Demonstrações contábeis",
                "Descrição dos objetivos empresariais"
            ],
            "Necessária definição individual do projeto."
        ),

        servico(
            "pericia",
            "Perícia contábil",
            50000,
            "diagnostico",
            true,
            [
                "Descrição da demanda",
                "Documentos relacionados ao objeto da perícia"
            ],
            "Sujeito à habilitação profissional.",
            false
        ),

        servico(
            "auditoria",
            "Auditoria contábil",
            75000,
            "diagnostico",
            true,
            [
                "Demonstrações contábeis",
                "Descrição do objeto da auditoria"
            ],
            "Sujeito à habilitação profissional.",
            false
        )

    ]);

    /* ======================================================
       06. VALIDACAO DO CATALOGO
       ====================================================== */

    function validarCatalogo() {

        const tipos = new Set([
            "gratuito",
            "fixo",
            "variavel",
            "sessao",
            "diagnostico",
            "mensal",
            "orcamento"
        ]);

        const codigos = new Set();

        if (CATALOGO.length !== LIMITE_CATALOGO) {

            throw new Error("Quantidade de serviços inválida.");

        }

        for (const item of CATALOGO) {

            if (
                !/^[a-z0-9-]{1,80}$/.test(item.codigo) ||
                codigos.has(item.codigo) ||
                !tipos.has(item.tipo) ||
                !Number.isSafeInteger(item.preco) ||
                item.preco < 0 ||
                item.preco > LIMITE_VALOR_SERVICO ||
                typeof item.nome !== "string" ||
                !item.nome.trim() ||
                typeof item.ativo !== "boolean" ||
                typeof item.consultaPrevia !== "boolean" ||
                typeof item.pagamentoAntecipado !== "boolean" ||
                !Array.isArray(item.documentos) ||
                item.quantidade !== 1 ||
                (
                    item.tipo === "gratuito" &&
                    item.preco !== 0
                )
            ) {

                throw new Error("Catálogo comercial inválido.");

            }

            codigos.add(item.codigo);

        }

    }

    const catalogoPorCodigo = new Map(
        CATALOGO.map(item => [
            item.codigo,
            item
        ])
    );

    /* ======================================================
       07. DISPONIBILIDADE FINANCEIRA
       CORRECOES 03.03 E 03.08
       ====================================================== */

    function pixConfigurado() {

        return (
            CONFIG?.pagamento?.pix?.habilitado === true &&
            CONFIG?.comercial?.permitirPagamentoPix === true &&
            Array.isArray(CONFIG?.pagamento?.metodos) &&
            CONFIG.pagamento.metodos.some(
                metodo =>
                    metodo.id === "pix" &&
                    metodo.ativo === true
            )
        );

    }

    function novasCobrancasDisponiveis() {

        if (!pixConfigurado()) return false;

        if (
            CONFIG?.pagamento?.suspensaoEmergencial === true ||
            CONFIG?.pagamento?.habilitado !== true ||
            CONFIG?.pagamento?.novasCobrancasHabilitadas !== true ||
            CONFIG?.pagamento?.pix?.cobrancaDisponivel !== true
        ) {

            return false;

        }

        if (AMBIENTE === "producao") {

            return (
                CONFIG.pagamento.producaoHabilitada === true &&
                CONFIG.pagamento.pix.producaoHabilitada === true &&
                CONFIG.seguranca.permitirPagamentoReal === true
            );

        }

        return AMBIENTE === "teste";

    }

    function potencialPagamentoDireto(item) {

        if (!objetoValido(item)) return false;

        return (
            item.ativo === true &&
            item.consultaPrevia === false &&
            item.pagamentoAntecipado === true &&
            ["fixo", "sessao"].includes(item.tipo) &&
            Number.isSafeInteger(item.preco) &&
            item.preco > 0 &&
            item.preco <= LIMITE_VALOR_SERVICO &&
            item.quantidade === 1
        );

    }

    function potencialPagamentoPix(item) {

        return (
            pixConfigurado() &&
            potencialPagamentoDireto(item)
        );

    }

    function registroDisponivel() {

        return CONFIG?.checkout?.registroHabilitado === true;

    }

    /* ======================================================
       08. CENTRAL DE HONORARIOS
       ====================================================== */

    const tabelaMensal = Array.isArray(window.PRECOS_MENSAIS)
        ? window.PRECOS_MENSAIS
        : [];

    function obterValorMensal(dados) {

        if (
            !objetoValido(dados) ||
            !Number.isSafeInteger(dados.vinculos) ||
            dados.vinculos < 0 ||
            dados.vinculos > LIMITE_VINCULOS ||
            typeof dados.regime !== "string" ||
            typeof dados.faixa !== "string" ||
            typeof dados.setor !== "string"
        ) {

            return null;

        }

        if (
            PRECOS &&
            typeof PRECOS.simularHonorarios === "function"
        ) {

            try {

                const resultado =
                    PRECOS.simularHonorarios(dados);

                if (
                    !resultado ||
                    resultado.sucesso !== true ||
                    resultado.moeda !== "BRL" ||
                    !Number.isSafeInteger(resultado.totalCentavos) ||
                    resultado.totalCentavos <= 0 ||
                    resultado.totalCentavos > LIMITE_VALOR_SERVICO
                ) {

                    return null;

                }

                return resultado.totalCentavos;

            } catch {

                return null;

            }

        }

        // Compatibilidade com a tabela anterior.

        const linha = tabelaMensal.find(item =>
            item.regime === dados.regime &&
            item.faixa === dados.faixa &&
            item.setor === dados.setor
        );

        if (!linha) return null;

        const base = Math.round(Number(linha.valor) * 100);

        if (
            !Number.isSafeInteger(base) ||
            base <= 0
        ) {

            return null;

        }

        const n = dados.vinculos;

        const unitario =
            n <= 2 ? 16550 :
            n <= 5 ? 14560 :
            n <= 10 ? 12950 :
            n <= 20 ? 11820 :
            n <= 40 ? 10750 :
            8730;

        const total = base + n * unitario;

        return (
            Number.isSafeInteger(total) &&
            total <= LIMITE_VALOR_SERVICO
        )
            ? total
            : null;

    }

    /* ======================================================
       09. NORMALIZACAO DO CARRINHO

       Nao confiar em precos ou autorizacoes
       provenientes do armazenamento local.
       ====================================================== */

    function normalizarItem(salvo) {

        if (
            !objetoValido(salvo) ||
            typeof salvo.codigo !== "string"
        ) {

            return null;

        }

        const base = catalogoPorCodigo.get(salvo.codigo);

        if (!base || !base.ativo) {

            return null;

        }

        const item = {

            ...base,

            documentos: [...base.documentos],

            documentosDisponiveis: [],

            quantidade: 1,

            escopoValidado: false

        };

        if (base.tipo === "mensal") {

            const d = salvo.dadosSimulacao;

            const valor = obterValorMensal(d);

            if (valor === null) {

                return null;

            }

            item.preco = valor;

            item.nome = "Contabilidade mensal — " + d.regime;

            item.dadosSimulacao = {

                regime: d.regime,

                faixa: d.faixa,

                setor: d.setor,

                vinculos: d.vinculos

            };

        }

        return congelar(item);

    }

    function serializarCarrinho() {

        return JSON.stringify(
            Array.from(carrinho.values()).map(item => ({

                ...item,

                documentosDisponiveis: []

            }))
        );

    }

    /* ======================================================
       10. LEITURA SEGURA DO ARMAZENAMENTO
       ====================================================== */

    function lerStorage(tipo, chave) {

        try {

            return window[tipo].getItem(chave);

        } catch {

            return null;

        }

    }

    function interpretarCarrinho(conteudo) {

        if (conteudo === null) return null;

        if (
            typeof conteudo !== "string" ||
            conteudo.length > LIMITE_STORAGE
        ) {

            return null;

        }

        try {

            const itens = JSON.parse(conteudo);

            return Array.isArray(itens)
                ? itens
                : null;

        } catch {

            return null;

        }

    }

    /* ======================================================
       11. METADADOS LOCAIS DO CARRINHO

       Nao armazenar dados pessoais ou financeiros.
       ====================================================== */

    function gerarIdentificador() {

        try {

            return crypto.randomUUID();

        } catch {

            return null;

        }

    }

    function atualizarMetadados() {

        try {

            if (!carrinho.size) {

                localStorage.removeItem(CHAVE_METADADOS);

                return;

            }

            let anterior = null;

            const bruto = lerStorage(
                "localStorage",
                CHAVE_METADADOS
            );

            if (bruto && bruto.length <= 4096) {

                try {

                    anterior = JSON.parse(bruto);

                } catch {

                    anterior = null;

                }

            }

            const agora = new Date().toISOString();

            const uuidValido =
                objetoValido(anterior) &&
                typeof anterior.id === "string" &&
                (
                    anterior.ambiente === AMBIENTE ||
                    (
                        AMBIENTE === "teste" &&
                        anterior.ambiente === undefined
                    )
                ) &&
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                    anterior.id
                );

            const id = uuidValido
                ? anterior.id
                : gerarIdentificador();

            if (!id) return;

            const dataAnterior =
                objetoValido(anterior) &&
                typeof anterior.criadoEm === "string"
                    ? Date.parse(anterior.criadoEm)
                    : NaN;

            const criadoEm =
                uuidValido &&
                Number.isFinite(dataAnterior) &&
                dataAnterior <= Date.now()
                    ? new Date(dataAnterior).toISOString()
                    : agora;

            const metadados = {

                id,

                versao: VERSAO,

                ambiente: AMBIENTE,

                criadoEm,

                atualizadoEm: agora,

                quantidadeServicos: carrinho.size,

                origem: "autoatendimento"

            };

            localStorage.setItem(
                CHAVE_METADADOS,
                JSON.stringify(metadados)
            );

        } catch {

            // Falha de metadados nao impede o carrinho.

        }

    }

    /* ======================================================
       12. SINCRONIZACAO DO CABECALHO
       ====================================================== */

    function atualizarContador() {

        const quantidade = carrinho.size;

        const contador = $("quantidade-carrinho");

        if (contador) {

            contador.textContent = String(quantidade);

        }

        document.querySelectorAll(
            "[data-cart-count]"
        ).forEach(item => {

            item.textContent = String(quantidade);

            item.hidden = quantidade === 0;

        });

        document.dispatchEvent(
            new CustomEvent(
                "cc:carrinho-atualizado",
                {
                    bubbles: true,
                    detail: {

                        quantidade,

                        persistido: carrinhoPersistido,

                        ambiente: AMBIENTE

                    }
                }
            )
        );

    }

    /* ======================================================
       13. PERSISTENCIA AUTOMATICA
       ====================================================== */

    function salvarCarrinho() {

        const conteudo = serializarCarrinho();

        try {

            if (conteudo.length > LIMITE_STORAGE) {

                throw new Error("Limite de armazenamento.");

            }

            localStorage.setItem(CHAVE, conteudo);

            if (localStorage.getItem(CHAVE) !== conteudo) {

                throw new Error("Persistência não confirmada.");

            }

            try {

                sessionStorage.removeItem(CHAVE);

            } catch {

                // O carrinho principal foi salvo.

            }

            const alterado =
                assinaturaPersistida !== conteudo;

            assinaturaPersistida = conteudo;

            carrinhoPersistido = true;

            if (alterado) {

                atualizarMetadados();

            }

            atualizarContador();

            return true;

        } catch {

            carrinhoPersistido = false;

            atualizarContador();

            definirStatus(
                "Não foi possível salvar o carrinho. " +
                "Verifique o armazenamento do navegador."
            );

            return false;

        }

    }

    /* ======================================================
       14. RESTAURACAO DO CARRINHO
       ====================================================== */

    function restaurarCarrinho() {

        const principal = lerStorage(
            "localStorage",
            CHAVE
        );

        const legado = principal === null
            ? lerStorage("sessionStorage", CHAVE)
            : null;

        const conteudo = principal ?? legado;

        const itens = interpretarCarrinho(conteudo);

        carrinho.clear();

        let descartados = 0;

        if (itens) {

            descartados += Math.max(
                0,
                itens.length - LIMITE_SERVICOS
            );

            for (const salvo of itens.slice(0, LIMITE_SERVICOS)) {

                const item = normalizarItem(salvo);

                if (
                    !item ||
                    carrinho.has(item.codigo)
                ) {

                    descartados++;

                    continue;

                }

                carrinho.set(item.codigo, item);

            }

        } else if (conteudo !== null) {

            descartados++;

        }

        assinaturaPersistida = principal;

        carrinhoPersistido =
            principal === serializarCarrinho() ||
            conteudo === null;

        return descartados;

    }

    /* ======================================================
       15. ADICIONAR SERVICOS
       ====================================================== */

    function adicionarServico(dados) {

        if (transferindo) return;

        const item = normalizarItem(dados);

        if (!item) {

            definirStatus("Serviço indisponível ou inválido.");

            return;

        }

        if (
            carrinho.has(item.codigo) &&
            item.tipo !== "mensal"
        ) {

            definirStatus("Este serviço já está no carrinho.");

            return;

        }

        if (
            !carrinho.has(item.codigo) &&
            carrinho.size >= LIMITE_SERVICOS
        ) {

            definirStatus("Limite de serviços atingido.");

            return;

        }

        carrinho.set(item.codigo, item);

        const salvo = salvarCarrinho();

        renderizarCarrinho();

        renderizarCatalogo();

        if (salvo) {

            definirStatus(
                item.nome + " — carrinho atualizado."
            );

        }

    }

    /* ======================================================
       16. REMOVER SERVICOS
       ====================================================== */

    function removerServico(codigo) {

        if (
            transferindo ||
            !carrinho.has(codigo)
        ) {

            return;

        }

        carrinho.delete(codigo);

        const salvo = salvarCarrinho();

        renderizarCarrinho();

        renderizarCatalogo();

        if (salvo) {

            definirStatus("Serviço removido do carrinho.");

        }

    }

    /* ======================================================
       17. LIMPAR CARRINHO
       ====================================================== */

    function limparCarrinho() {

        if (
            transferindo ||
            !carrinho.size
        ) {

            return;

        }

        const confirmado = window.confirm(
            "Deseja remover todos os serviços do carrinho?"
        );

        if (!confirmado) return;

        carrinho.clear();

        const salvo = salvarCarrinho();

        renderizarCarrinho();

        renderizarCatalogo();

        if (salvo) {

            definirStatus("Carrinho limpo.");

        }

    }

    /* ======================================================
       18. APRESENTACAO COMERCIAL
       ====================================================== */

    function apresentarPreco(item) {

        switch (item.tipo) {

            case "gratuito":

                return "Gratuito";

            case "mensal":

                return money(item.preco) + " / mês";

            case "variavel":

                return "A partir de " + money(item.preco);

            case "diagnostico":

                return "Diagnóstico: " + money(item.preco);

            case "sessao":

                return money(item.preco) + " / sessão";

            case "orcamento":

                return "Sob orçamento";

            default:

                return money(item.preco);

        }

    }

    function situacaoServico(item) {

        if (!item.ativo) {

            return "Temporariamente indisponível";

        }

        if (item.tipo === "gratuito") {

            return "Sem cobrança de honorários";

        }

        if (item.tipo === "mensal") {

            return "Sujeito à proposta e contrato";

        }

        if (item.tipo === "diagnostico") {

            return "Diagnóstico sujeito à análise";

        }

        if (potencialPagamentoPix(item)) {

            if (novasCobrancasDisponiveis()) {

                return AMBIENTE === "teste"
                    ? "Pix de teste, sujeito à validação"
                    : "Pagamento via Pix, sujeito à validação";

            }

            return "Preço de referência — contratação online";

        }

        if (potencialPagamentoDireto(item)) {

            return "Preço de referência";

        }

        return "Sujeito à análise profissional";

    }

    /* ======================================================
       19. RENDERIZACAO DO CATALOGO
       ====================================================== */

    function renderizarCatalogo() {

        const destino = $("catalogo");

        if (!destino) return;

        const servicos = CATALOGO.filter(
            item => item.tipo !== "mensal"
        );

        const visiveis = servicos.slice(
            0,
            limiteCatalogo
        );

        const fragmento =
            document.createDocumentFragment();

        for (const item of visiveis) {

            const card = elemento("article");

            card.className = "cc-card";

            card.dataset.servico = item.codigo;

            card.dataset.pagamentoPix = String(
                potencialPagamentoPix(item)
            );

            const titulo = elemento(
                "h3",
                item.nome
            );

            const preco = elemento(
                "strong",
                apresentarPreco(item)
            );

            preco.className = "cc-preco";

            const status = elemento(
                "p",
                situacaoServico(item)
            );

            status.className = "cc-status";

            card.append(
                titulo,
                preco,
                status
            );

            if (item.motivo) {

                const motivo = elemento(
                    "p",
                    item.motivo
                );

                motivo.className = "cc-motivo";

                card.append(motivo);

            }

            const selecionado = carrinho.has(item.codigo);

            const adicionar = botao(
                !item.ativo
                    ? "Indisponível"
                    : selecionado
                        ? "Adicionado"
                        : "Adicionar serviço",
                () => adicionarServico({
                    codigo: item.codigo
                })
            );

            adicionar.className =
                "cc-btn cc-btn-adicionar";

            adicionar.disabled =
                !item.ativo ||
                selecionado ||
                transferindo;

            adicionar.setAttribute(
                "aria-label",
                item.nome + " — " + adicionar.textContent
            );

            card.append(adicionar);

            fragmento.append(card);

        }

        destino.replaceChildren(fragmento);

        const mais = $("ver-mais");

        const menos = $("ver-menos");

        const restantes = Math.max(
            0,
            servicos.length - limiteCatalogo
        );

        if (mais) {

            mais.hidden = restantes === 0;

            mais.disabled = restantes === 0;

            mais.textContent = "Ver mais serviços";

        }

        if (menos) {

            menos.hidden =
                limiteCatalogo <= SERVICOS_POR_PAGINA;

            menos.disabled =
                limiteCatalogo <= SERVICOS_POR_PAGINA;

        }

    }

    /* ======================================================
       20. TOTAIS COMERCIAIS
       CORRECOES 03.04 E 03.05

       Estimativa Pix nao representa cobranca autorizada.

       Carrinhos mistos com servicos sujeitos a analise
       permanecem sujeitos a validacao comercial.
       ====================================================== */

    function calcularTotais() {

        const totais = {

            quantidade: carrinho.size,

            gratuitos: 0,

            avulso: 0,

            analise: 0,

            diagnostico: 0,

            mensal: 0,

            totalReferencia: 0,

            potencialDireto: 0,

            potencialPix: 0,

            pagamentoEstimado: 0,

            exigirAnalisePrevia: false,

            pagamentoAutorizado: false,

            pagavel: 0

        };

        for (const item of carrinho.values()) {

            if (
                !Number.isSafeInteger(item.preco) ||
                item.preco < 0 ||
                item.preco > LIMITE_VALOR_SERVICO
            ) {

                throw new Error("Valor comercial inválido.");

            }

            switch (item.tipo) {

                case "gratuito":

                    totais.gratuitos++;

                    if (item.consultaPrevia) {

                        totais.exigirAnalisePrevia = true;

                    }

                    break;

                case "mensal":

                    totais.mensal += item.preco;

                    totais.exigirAnalisePrevia = true;

                    break;

                case "diagnostico":

                    totais.diagnostico += item.preco;

                    totais.exigirAnalisePrevia = true;

                    break;

                case "variavel":

                case "orcamento":

                    totais.analise += item.preco;

                    totais.exigirAnalisePrevia = true;

                    break;

                default:

                    if (potencialPagamentoDireto(item)) {

                        totais.avulso += item.preco;

                        totais.potencialDireto += item.preco;

                        if (potencialPagamentoPix(item)) {

                            totais.potencialPix += item.preco;

                        }

                    } else {

                        totais.analise += item.preco;

                        totais.exigirAnalisePrevia = true;

                    }

            }

        }

        totais.totalReferencia =
            totais.avulso +
            totais.analise +
            totais.diagnostico;

        totais.pagamentoEstimado =
            !totais.exigirAnalisePrevia &&
            totais.potencialPix === totais.potencialDireto
                ? totais.potencialPix
                : 0;

        // O servidor continua sendo a autoridade financeira.

        totais.pagamentoAutorizado = false;

        totais.pagavel = 0;

        for (const valor of [

            totais.avulso,

            totais.analise,

            totais.diagnostico,

            totais.mensal,

            totais.totalReferencia,

            totais.potencialDireto,

            totais.potencialPix,

            totais.pagamentoEstimado

        ]) {

            if (
                !Number.isSafeInteger(valor) ||
                valor < 0
            ) {

                throw new Error("Total comercial inválido.");

            }

        }

        return congelar(totais);

    }

    /* ======================================================
       21. POLITICA DE CANCELAMENTO
       CORRECOES 03.06 E 03.07

       A informacao comercial nao substitui os termos.

       O prazo legal deve ser apurado no servidor.
       ====================================================== */

    function obterLinkSeguro(endereco) {

        try {

            const url = new URL(
                endereco,
                window.location.href
            );

            if (
                url.protocol !== "https:" ||
                url.username ||
                url.password
            ) {

                return null;

            }

            return url;

        } catch {

            return null;

        }

    }

    function criarPoliticaCancelamento() {

        if (CONFIG?.cancelamento?.habilitado !== true) {

            return null;

        }

        const politica = elemento("div");

        politica.className = "cc-politica-cancelamento";

        politica.id = "politica-cancelamento-carrinho";

        const prazo =
            CONFIG.cancelamento.prazoArrependimentoDias;

        const titulo = elemento(
            "strong",
            "Cancelamento e direito de arrependimento"
        );

        const descricao = elemento(
            "p",
            "Nas contratações em que se aplica o direito " +
            "de arrependimento, o consumidor poderá desistir " +
            "no prazo de " + prazo + " dias, sem necessidade " +
            "de justificativa, com devolução integral dos " +
            "valores legalmente devidos."
        );

        politica.append(
            titulo,
            descricao
        );

        const termos = obterLinkSeguro(
            CONFIG?.paginas?.termos
        );

        if (
            termos &&
            termos.origin === window.location.origin
        ) {

            const link = elemento(
                "a",
                "Consultar termos de contratação"
            );

            link.href = termos.href;

            politica.append(link);

        }

        const atendimento = obterLinkSeguro(
            CONFIG?.cancelamento?.canalAtendimento
        );

        if (
            atendimento &&
            atendimento.hostname === "wa.me"
        ) {

            const contato = elemento(
                "a",
                "Atendimento para cancelamentos"
            );

            atendimento.searchParams.set(
                "text",
                "Olá! Gostaria de informações sobre cancelamento " +
                "e devolução de pagamentos."
            );

            contato.href = atendimento.href;

            contato.target = "_blank";

            contato.rel = "noopener noreferrer";

            const linhaContato = elemento("p");

            linhaContato.append(contato);

            politica.append(linhaContato);

        }

        return politica;

    }

    /* ======================================================
       22. RENDERIZACAO DO RESUMO FINANCEIRO
       ====================================================== */

    function mensagemFinanceira(totais) {

        if (!totais.quantidade) {

            return "Selecione os serviços desejados.";

        }

        if (totais.exigirAnalisePrevia) {

            return (
                "Sua seleção contém serviços que necessitam " +
                "de análise profissional ou proposta. " +
                "Nenhuma cobrança será autorizada pelo carrinho."
            );

        }

        if (totais.totalReferencia === 0) {

            return (
                "Os serviços selecionados não possuem " +
                "cobrança de honorários nesta etapa."
            );

        }

        if (
            CONFIG?.pagamento?.suspensaoEmergencial === true
        ) {

            return (
                "Novas cobranças estão temporariamente suspensas. " +
                "Você poderá registrar sua solicitação, " +
                "se a contratação online estiver disponível."
            );

        }

        if (
            totais.pagamentoEstimado > 0 &&
            novasCobrancasDisponiveis()
        ) {

            return AMBIENTE === "teste"
                ? "Pagamento de homologação via Pix, " +
                  "sujeito à autorização do servidor."
                : "O pagamento via Pix poderá ser realizado " +
                  "no checkout após a validação da solicitação.";

        }

        if (totais.pagamentoEstimado > 0) {

            return (
                "O valor apresentado é uma estimativa. " +
                "O pagamento online ainda está indisponível. " +
                "Você poderá registrar sua solicitação."
            );

        }

        return (
            "A contratação e eventual cobrança dependem " +
            "da validação das condições do serviço."
        );

    }

    function renderizarTotais() {

        const destino = $("total");

        if (!destino) return;

        const totais = calcularTotais();

        const linhas = [

            [
                "Serviços avulsos",
                money(totais.avulso)
            ],

            [
                "Serviços sujeitos à análise",
                money(totais.analise)
            ],

            [
                "Diagnósticos iniciais",
                money(totais.diagnostico)
            ],

            [
                "Total avulso de referência",
                money(totais.totalReferencia)
            ],

            [
                "Honorários mensais estimados",
                money(totais.mensal) + " / mês"
            ],

            [
                "Estimativa para pagamento via Pix",
                money(totais.pagamentoEstimado)
            ]

        ];

        const resumo = elemento("div");

        resumo.className = "cc-resumo-totais";

        resumo.dataset.ambiente = AMBIENTE;

        resumo.dataset.analisePrevia = String(
            totais.exigirAnalisePrevia
        );

        resumo.dataset.pixDisponivel = String(
            novasCobrancasDisponiveis()
        );

        resumo.dataset.pagamentoAutorizado = "false";

        for (const [titulo, valor] of linhas) {

            const linha = elemento("div");

            linha.className = "cc-total-linha";

            linha.append(
                elemento("span", titulo),
                elemento("strong", valor)
            );

            resumo.append(linha);

        }

        const aviso = elemento(
            "p",
            mensagemFinanceira(totais)
        );

        aviso.className = "cc-aviso-financeiro";

        resumo.append(aviso);

        if (AMBIENTE === "teste" && totais.quantidade) {

            const homologacao = elemento(
                "p",
                "Ambiente de homologação. " +
                "Não realize pagamentos reais."
            );

            homologacao.className = "cc-aviso-financeiro";

            homologacao.dataset.ambiente = "teste";

            resumo.append(homologacao);

        }

        if (totais.quantidade) {

            const politica = criarPoliticaCancelamento();

            if (politica) {

                resumo.append(politica);

            }

        }

        destino.replaceChildren(resumo);

    }

    /* ======================================================
       23. RENDERIZACAO DO CARRINHO
       ====================================================== */

    function renderizarCarrinho() {

        const destino = $("carrinho");

        if (!destino) return;

        const fragmento =
            document.createDocumentFragment();

        if (!carrinho.size) {

            const vazio = elemento(
                "p",
                "Nenhum serviço selecionado."
            );

            vazio.className = "cc-carrinho-vazio";

            fragmento.append(vazio);

        } else {

            for (const item of carrinho.values()) {

                const linha = elemento("div");

                linha.className = "cc-carrinho-item";

                const info = elemento("div");

                info.className = "cc-carrinho-info";

                info.append(
                    elemento("strong", item.nome),
                    elemento("p", apresentarPreco(item)),
                    elemento("small", situacaoServico(item))
                );

                const remover = botao(
                    "Remover",
                    () => removerServico(item.codigo)
                );

                remover.className = "cc-btn-remover";

                remover.disabled = transferindo;

                remover.setAttribute(
                    "aria-label",
                    "Remover " + item.nome
                );

                linha.append(
                    info,
                    remover
                );

                fragmento.append(linha);

            }

        }

        destino.replaceChildren(fragmento);

        renderizarTotais();

        atualizarContador();

        atualizarControlesCarrinho();

    }

    /* ======================================================
       24. CONTROLES DO CARRINHO
       ====================================================== */

    function atualizarControlesCarrinho() {

        const continuar = $("continuar");

        const limpar = $("limpar-carrinho");

        if (continuar) {

            continuar.disabled =
                carrinho.size === 0 ||
                transferindo ||
                !registroDisponivel();

            continuar.setAttribute(
                "aria-disabled",
                String(continuar.disabled)
            );

            if (transferindo) {

                continuar.textContent = "Aguarde...";

            } else if (!registroDisponivel()) {

                continuar.textContent =
                    "Contratação indisponível";

            } else {

                continuar.textContent =
                    "Continuar contratação";

            }

        }

        if (limpar) {

            limpar.disabled =
                carrinho.size === 0 ||
                transferindo;

        }

    }

    /* ======================================================
       25. REMOCAO DO CHECKLIST ANTIGO
       ====================================================== */

    function ocultarControlesAntigos() {

        for (const id of [

            "docs",

            "salvar-carrinho",

            "compatibilidade-atendimento"

        ]) {

            const destino = $(id);

            if (!destino) continue;

            destino.hidden = true;

            destino.setAttribute(
                "aria-hidden",
                "true"
            );

            destino.setAttribute(
                "inert",
                ""
            );

            if (id === "docs") {

                destino.replaceChildren();

            }

        }

    }

    /* ======================================================
       26. PREENCHIMENTO DO SIMULADOR
       ====================================================== */

    function preencherOpcoes(id, valores) {

        const destino = $(id);

        if (!destino) return;

        const anterior = destino.value;

        const opcoes = [...new Set(valores)];

        const fragmento =
            document.createDocumentFragment();

        const inicial = elemento(
            "option",
            "Selecione"
        );

        inicial.value = "";

        fragmento.append(inicial);

        for (const valor of opcoes) {

            if (
                typeof valor !== "string" ||
                !valor.length
            ) {

                continue;

            }

            const opcao = elemento(
                "option",
                valor
            );

            opcao.value = valor;

            fragmento.append(opcao);

        }

        destino.replaceChildren(fragmento);

        if (opcoes.includes(anterior)) {

            destino.value = anterior;

        }

    }

    function dadosSimulacao() {

        const texto = $("vinculos").value.trim();

        const vinculos = /^\d{1,5}$/.test(texto)
            ? Number(texto)
            : NaN;

        return {

            regime: $("regime").value,

            faixa: $("faixa").value,

            setor: $("setor").value,

            vinculos

        };

    }

    function calcularMensal() {

        const valor = obterValorMensal(
            dadosSimulacao()
        );

        $("mensal").disabled =
            valor === null ||
            transferindo;

        definirTexto(
            "estimativa",
            valor === null
                ? "Informe os dados para calcular os honorários."
                : "Honorário mensal estimado: " +
                  money(valor) +
                  " / mês. Sujeito à proposta e contrato."
        );

        return valor;

    }

    function sincronizarSetores() {

        const regime = $("regime").value;

        const faixa = $("faixa").value;

        const setores = tabelaMensal.filter(
            item =>
                item.regime === regime &&
                item.faixa === faixa
        ).map(item => item.setor);

        preencherOpcoes(
            "setor",
            setores
        );

        calcularMensal();

    }

    function sincronizarFaixas() {

        const regime = $("regime").value;

        const faixas = tabelaMensal.filter(
            item => item.regime === regime
        ).map(item => item.faixa);

        preencherOpcoes(
            "faixa",
            faixas
        );

        sincronizarSetores();

    }

    function restaurarSimulador() {

        const item = carrinho.get("mensal");

        if (!item?.dadosSimulacao) {

            return;

        }

        const dados = item.dadosSimulacao;

        $("regime").value = dados.regime;

        sincronizarFaixas();

        $("faixa").value = dados.faixa;

        sincronizarSetores();

        $("setor").value = dados.setor;

        $("vinculos").value = String(dados.vinculos);

        calcularMensal();

    }

    function inicializarSimulador() {

        const regimes = tabelaMensal.map(
            item => item.regime
        );

        preencherOpcoes(
            "regime",
            regimes
        );

        $("vinculos").min = "0";

        $("vinculos").max = String(LIMITE_VINCULOS);

        $("vinculos").step = "1";

        if (!$("vinculos").value.trim()) {

            $("vinculos").value = "0";

        }

        $("regime").addEventListener(
            "change",
            sincronizarFaixas
        );

        $("faixa").addEventListener(
            "change",
            sincronizarSetores
        );

        $("setor").addEventListener(
            "change",
            calcularMensal
        );

        $("vinculos").addEventListener(
            "input",
            calcularMensal
        );

        $("mensal").addEventListener(
            "click",
            () => {

                const dados = dadosSimulacao();

                const valor = obterValorMensal(dados);

                if (valor === null) {

                    calcularMensal();

                    return;

                }

                adicionarServico({

                    codigo: "mensal",

                    dadosSimulacao: dados

                });

            }
        );

        sincronizarFaixas();

        restaurarSimulador();

    }

    /* ======================================================
       27. CONTROLES COMERCIAIS
       ====================================================== */

    function configurarControles() {

        $("ver-mais")?.addEventListener(
            "click",
            () => {

                limiteCatalogo = Math.min(
                    limiteCatalogo + SERVICOS_POR_PAGINA,
                    CATALOGO.filter(
                        item => item.tipo !== "mensal"
                    ).length
                );

                renderizarCatalogo();

            }
        );

        $("ver-menos")?.addEventListener(
            "click",
            () => {

                limiteCatalogo = Math.max(
                    SERVICOS_POR_PAGINA,
                    limiteCatalogo - SERVICOS_POR_PAGINA
                );

                renderizarCatalogo();

            }
        );

        $("limpar-carrinho")?.addEventListener(
            "click",
            limparCarrinho
        );

        $("continuar")?.addEventListener(
            "click",
            finalizarContratacao
        );

    }

    /* ======================================================
       28. ENDERECO SEGURO DO CHECKOUT
       CORRECAO 03.10
       ====================================================== */

    function obterEnderecoCheckout() {

        const configurado = CONFIG?.paginas?.checkout;

        if (
            typeof configurado !== "string" ||
            !configurado.trim()
        ) {

            throw new Error("Checkout não configurado.");

        }

        const destino = new URL(configurado);

        const esperado = new URL(
            "checkout.html",
            window.location.href
        );

        if (
            destino.protocol !== "https:" ||
            destino.origin !== window.location.origin ||
            destino.pathname !== esperado.pathname ||
            destino.username ||
            destino.password ||
            destino.search ||
            destino.hash
        ) {

            throw new Error("Endereço de checkout inválido.");

        }

        return destino;

    }

    /* ======================================================
       29. INTEGRACAO COM CHECKOUT

       Nao criar Pix nesta pagina.
       Nao enviar precos como autorizacao financeira.
       Nao armazenar tokens de pagamento.
       ====================================================== */

    function finalizarContratacao(evento) {

        evento?.preventDefault();

        if (transferindo) return;

        if (!carrinho.size) {

            definirStatus(
                "Selecione pelo menos um serviço."
            );

            return;

        }

        if (!registroDisponivel()) {

            definirStatus(
                "A contratação online está temporariamente indisponível."
            );

            return;

        }

        let destino;

        try {

            destino = obterEnderecoCheckout();

        } catch {

            definirStatus(
                "Endereço de contratação indisponível."
            );

            return;

        }

        const validados = new Map();

        for (const item of carrinho.values()) {

            const validado = normalizarItem(item);

            if (!validado) {

                definirStatus(
                    "Existe um serviço inválido no carrinho. " +
                    "Revise sua seleção."
                );

                return;

            }

            validados.set(
                validado.codigo,
                validado
            );

        }

        if (validados.size > LIMITE_SERVICOS) {

            definirStatus(
                "Limite de serviços atingido."
            );

            return;

        }

        carrinho.clear();

        for (const [codigo, item] of validados) {

            carrinho.set(codigo, item);

        }

        if (!salvarCarrinho()) {

            return;

        }

        transferindo = true;

        renderizarCatalogo();

        renderizarCarrinho();

        calcularMensal();

        definirStatus(
            "Preparando sua contratação..."
        );

        try {

            window.location.assign(destino.href);

        } catch {

            transferindo = false;

            renderizarCatalogo();

            renderizarCarrinho();

            calcularMensal();

            definirStatus(
                "Não foi possível abrir o checkout. " +
                "Tente novamente."
            );

        }

    }

    /* ======================================================
       30. SINCRONIZACAO ENTRE ABAS
       ====================================================== */

    function sincronizarCarrinhoExterno() {

        if (
            iniciando ||
            transferindo
        ) {

            return;

        }

        if (
            !carrinhoPersistido &&
            assinaturaPersistida !== serializarCarrinho()
        ) {

            definirStatus(
                "Existem alterações locais não salvas. " +
                "Revise o carrinho antes de continuar."
            );

            return;

        }

        const descartados = restaurarCarrinho();

        renderizarCatalogo();

        renderizarCarrinho();

        restaurarSimulador();

        if (descartados) {

            definirStatus(
                "Alguns serviços antigos ou inválidos " +
                "foram removidos. Revise sua seleção."
            );

        } else {

            definirStatus(
                "Carrinho atualizado."
            );

        }

    }

    function configurarSincronizacao() {

        window.addEventListener(
            "storage",
            evento => {

                if (
                    evento.key === CHAVE ||
                    evento.key === null
                ) {

                    sincronizarCarrinhoExterno();

                }

            }
        );

        window.addEventListener(
            "pageshow",
            evento => {

                transferindo = false;

                if (evento.persisted) {

                    sincronizarCarrinhoExterno();

                }

                renderizarCatalogo();

                renderizarCarrinho();

                calcularMensal();

            }
        );

    }

    /* ======================================================
       31. INICIALIZACAO
       ====================================================== */

    function iniciar() {

        const obrigatorios = [

            "catalogo",

            "regime",

            "faixa",

            "setor",

            "vinculos",

            "estimativa",

            "mensal",

            "carrinho",

            "total",

            "continuar",

            "ver-mais",

            "ver-menos",

            "limpar-carrinho",

            "status-carrinho"

        ];

        const ausentes = obrigatorios.filter(
            id => !$(id)
        );

        if (ausentes.length) {

            console.error(
                "Casa Contábil: elementos ausentes.",
                ausentes
            );

            definirStatus(
                "Não foi possível iniciar o autoatendimento."
            );

            if ($("continuar")) {

                $("continuar").disabled = true;

            }

            if ($("mensal")) {

                $("mensal").disabled = true;

            }

            return;

        }

        try {

            validarConfiguracao();

            validarCatalogo();

            ocultarControlesAntigos();

            const descartados = restaurarCarrinho();

            inicializarSimulador();

            configurarControles();

            configurarSincronizacao();

            renderizarCatalogo();

            renderizarCarrinho();

            iniciando = false;

            if (!registroDisponivel()) {

                definirStatus(
                    "A contratação online está temporariamente indisponível."
                );

            } else if (descartados) {

                definirStatus(
                    "O carrinho foi revisado. " +
                    "Confira os serviços antes de continuar."
                );

            } else if (carrinho.size) {

                definirStatus(
                    "Seu carrinho foi recuperado."
                );

            } else {

                definirStatus(
                    "Selecione os serviços desejados."
                );

            }

            if (!tabelaMensal.length) {

                $("mensal").disabled = true;

                definirTexto(
                    "estimativa",
                    "Simulação indisponível. " +
                    "Entre em contato para obter uma proposta."
                );

            }

        } catch (erro) {

            console.error(
                "Casa Contábil: falha na inicialização.",
                erro.message
            );

            definirStatus(
                "O autoatendimento está temporariamente indisponível."
            );

            $("continuar").disabled = true;

            $("mensal").disabled = true;

        }

    }

    /* ======================================================
       32. CARREGAMENTO DA PAGINA
       ====================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            iniciar,
            { once: true }
        );

    } else {

        iniciar();

    }

})();

/* ==========================================================
   CASA CONTABIL
   FIM DO ARQUIVO atendimento.js
   VERSAO: 3.4.0

   CORRECOES:

   03.01 - Armazenamento centralizado.
   03.02 - Parametros comerciais centralizados.
   03.03 - Elegibilidade para Pix.
   03.04 - Estimativa de pagamento direto.
   03.05 - Separacao entre estimativa e autorizacao.
   03.06 - Politica de cancelamento.
   03.07 - Direito de arrependimento.
   03.08 - Controle emergencial de cobrancas.
   03.09 - Catalogo e honorarios preservados.
   03.10 - Integracao segura com checkout.

   FUNCIONALIDADES PRESERVADAS:

   - 28 servicos comerciais.
   - Simulador de honorarios.
   - Departamento pessoal.
   - Carrinho automatico.
   - Sincronizacao entre abas.
   - Contador do cabecalho.
   - Referencias documentais.
   - Controle de servicos indisponiveis.

   PENDENCIAS BACKEND:

   - Autorizacao financeira.
   - Criacao de cobranca Pix.
   - Confirmacao de recebimento.
   - Registro de cancelamento.
   - Processamento de estorno.
   - Conciliacao financeira.

   NENHUM PAGAMENTO E AUTORIZADO POR ESTE ARQUIVO.

   ========================================================== */
