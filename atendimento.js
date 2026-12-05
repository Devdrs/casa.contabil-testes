
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: atendimento.js
   VERSAO: 3.1.0

   CATALOGO COMERCIAL
   SIMULACAO DE HONORARIOS
   GERENCIAMENTO DO CARRINHO
   INTEGRACAO COM CHECKOUT

   Dependencias:
   config.js
   precos.js
   atendimento.html
   comercial.css
   header.js

   Os valores apresentados sao referencias comerciais.
   Nenhum pagamento e autorizado por este arquivo.
   ========================================================== */

"use strict";

(() => {

    /* ======================================================
       01. CONFIGURACOES
       ====================================================== */

    const VERSAO = "3.1.0";

    const CONFIG = window.CC_CONFIG || null;

    const PRECOS = window.CCPrecos || null;

    const CHAVE = "cc_carrinho_v2";

    const CHAVE_METADADOS =
        "cc_carrinho_metadados_v1";

    const LIMITE_SERVICOS = 28;

    const SERVICOS_POR_PAGINA = 4;

    const LIMITE_VINCULOS = 10000;

    const LIMITE_STORAGE = 262144;

    let limiteCatalogo = SERVICOS_POR_PAGINA;

    let iniciando = true;

    let transferindo = false;

    let carrinhoPersistido = true;

    let assinaturaPersistida = null;

    const carrinho = new Map();

    const $ = id =>
        document.getElementById(id);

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

        destino.setAttribute(

            "aria-live",

            "polite"

        );

    }

    /* ======================================================
       03. ESTRUTURA DOS SERVICOS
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
       04. CATALOGO COMERCIAL

       Valores originais em centavos.

       Os documentos permanecem como referencias
       de compatibilidade com o checkout.

       Nao sao exibidos nem solicitados nesta pagina.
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
       05. VALIDACAO DO CATALOGO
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

        if (CATALOGO.length !== LIMITE_SERVICOS) {

            throw new Error(

                "Quantidade de serviços inválida."

            );

        }

        for (const item of CATALOGO) {

            if (

                !/^[a-z0-9-]{1,80}$/.test(item.codigo) ||

                codigos.has(item.codigo) ||

                !tipos.has(item.tipo) ||

                !Number.isSafeInteger(item.preco) ||

                item.preco < 0 ||

                typeof item.nome !== "string" ||

                item.nome.length === 0 ||

                typeof item.ativo !== "boolean" ||

                !Array.isArray(item.documentos) ||

                item.quantidade !== 1 ||

                (

                    item.tipo === "gratuito" &&

                    item.preco !== 0

                )

            ) {

                throw new Error(

                    "Catálogo comercial inválido."

                );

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
       06. CENTRAL DE HONORARIOS
       ====================================================== */

    const tabelaMensal =

        Array.isArray(window.PRECOS_MENSAIS)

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

                    !Number.isSafeInteger(

                        resultado.totalCentavos

                    ) ||

                    resultado.totalCentavos <= 0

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

        const base = Math.round(

            Number(linha.valor) * 100

        );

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

        return Number.isSafeInteger(total)

            ? total

            : null;

    }

    /* ======================================================
       07. NORMALIZACAO DO CARRINHO

       Nunca reutilizar precos ou autorizacoes
       armazenados pelo navegador.
       ====================================================== */

    function normalizarItem(salvo) {

        if (!objetoValido(salvo)) {

            return null;

        }

        if (typeof salvo.codigo !== "string") {

            return null;

        }

        const base = catalogoPorCodigo.get(

            salvo.codigo

        );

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

            item.nome =

                "Contabilidade mensal — " +

                d.regime;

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
       08. LEITURA SEGURA DO ARMAZENAMENTO
       ====================================================== */

    function lerStorage(tipo, chave) {

        try {

            return window[tipo].getItem(chave);

        } catch {

            return null;

        }

    }

    function interpretarCarrinho(conteudo) {

        if (conteudo === null) {

            return null;

        }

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
       09. METADADOS LOCAIS DO CARRINHO

       Nao armazenar CPF, CNPJ, email, telefone,
       nome, senha ou token de autenticacao.

       Nao enviar informacoes ao servidor nesta etapa.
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

                localStorage.removeItem(

                    CHAVE_METADADOS

                );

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

            // Falha de metadados nao impede
            // o funcionamento do carrinho.

        }

    }

    /* ======================================================
       10. SINCRONIZACAO DO CABECALHO
       ====================================================== */

    function atualizarContador() {

        const quantidade = carrinho.size;

        const contador = $("quantidade-carrinho");

        if (contador) {

            contador.textContent =

                String(quantidade);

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

                        persistido: carrinhoPersistido

                    }

                }

            )

        );

    }

    /* ======================================================
       11. PERSISTENCIA AUTOMATICA
       ====================================================== */

    function salvarCarrinho() {

        const conteudo = serializarCarrinho();

        try {

            localStorage.setItem(

                CHAVE,

                conteudo

            );

            if (

                localStorage.getItem(CHAVE) !==

                conteudo

            ) {

                throw new Error(

                    "Persistência não confirmada."

                );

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
       12. RESTAURACAO DO CARRINHO
       ====================================================== */

    function restaurarCarrinho() {

        const principal = lerStorage(

            "localStorage",

            CHAVE

        );

        const legado = principal === null

            ? lerStorage(

                "sessionStorage",

                CHAVE

            )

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

            for (

                const salvo of

                itens.slice(0, LIMITE_SERVICOS)

            ) {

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
       13. ADICIONAR SERVICOS
       ====================================================== */

    function adicionarServico(dados) {

        if (transferindo) return;

        const item = normalizarItem(dados);

        if (!item) {

            definirStatus(

                "Serviço indisponível ou inválido."

            );

            return;

        }

        if (

            carrinho.has(item.codigo) &&

            item.tipo !== "mensal"

        ) {

            definirStatus(

                "Este serviço já está no carrinho."

            );

            return;

        }

        if (

            !carrinho.has(item.codigo) &&

            carrinho.size >= LIMITE_SERVICOS

        ) {

            definirStatus(

                "Limite de serviços atingido."

            );

            return;

        }

        carrinho.set(item.codigo, item);

        const salvo = salvarCarrinho();

        renderizarCarrinho();

        renderizarCatalogo();

        if (salvo) {

            definirStatus(

                item.nome +

                " — carrinho atualizado."

            );

        }

    }

    /* ======================================================
       14. REMOVER SERVICOS
       ====================================================== */

    function removerServico(codigo) {

        if (transferindo) return;

        if (!carrinho.has(codigo)) {

            return;

        }

        carrinho.delete(codigo);

        const salvo = salvarCarrinho();

        renderizarCarrinho();

        renderizarCatalogo();

        if (salvo) {

            definirStatus(

                "Serviço removido do carrinho."

            );

        }

    }

    /* ======================================================
       15. LIMPAR CARRINHO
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

            definirStatus(

                "Carrinho limpo."

            );

        }

    }

    /* ======================================================
       16. APRESENTACAO COMERCIAL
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

   
// ======================================================
// CORRECAO OPERACIONAL 02.02
// Elegibilidade comercial para pagamento direto.
//
// Removida a dependencia de bloqueios de homologacao.
//
// Esta funcao calcula elegibilidade estimada.
// A autorizacao definitiva pertence ao servidor.
// ======================================================

function potencialPagamentoDireto(item) {

    if (!item || typeof item !== "object") {

        return false;

    }

    return (

        item.ativo === true &&

        item.consultaPrevia === false &&

        item.pagamentoAntecipado === true &&

        ["fixo", "sessao"].includes(item.tipo) &&

        Number.isSafeInteger(item.preco) &&

        item.preco > 0 &&

        item.preco <= 1000000000 &&

        item.quantidade === 1

    );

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

        if (potencialPagamentoDireto(item)) {

            return "Preço de referência";

        }

        return "Sujeito à análise profissional";

    }

    /* ======================================================
       17. RENDERIZACAO DO CATALOGO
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

            const selecionado =

                carrinho.has(item.codigo);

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

                item.nome +

                " — " +

                adicionar.textContent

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

            mais.textContent =

                "Ver mais serviços";

        }

        if (menos) {

            menos.hidden =

                limiteCatalogo <= SERVICOS_POR_PAGINA;

            menos.disabled =

                limiteCatalogo <= SERVICOS_POR_PAGINA;

        }

    }

    /* ======================================================
       18. TOTAIS COMERCIAIS

       Nenhum valor local constitui divida,
       contrato aprovado ou pagamento autorizado.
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

            pagavel: 0

        };

        for (const item of carrinho.values()) {

            if (

                !Number.isSafeInteger(item.preco) ||

                item.preco < 0

            ) {

                throw new Error(

                    "Valor comercial inválido."

                );

            }

            switch (item.tipo) {

                case "gratuito":

                    totais.gratuitos++;

                    break;

                case "mensal":

                    totais.mensal += item.preco;

                    break;

                case "diagnostico":

                    totais.diagnostico += item.preco;

                    break;

                case "variavel":

                case "orcamento":

                    totais.analise += item.preco;

                    break;

                default:

                    if (item.consultaPrevia) {

                        totais.analise += item.preco;

                    } else {

                        totais.avulso += item.preco;

                    }

            }

        }

        totais.totalReferencia =

            totais.avulso +

            totais.analise +

            totais.diagnostico;

        return congelar(totais);

    }

    /* ======================================================
       19. RENDERIZACAO DO RESUMO
       ====================================================== */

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

                "Pagamento autorizado nesta etapa",

                money(totais.pagavel)

            ]

        ];

        const resumo = elemento("div");

        resumo.className = "cc-resumo-totais";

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

            "Os valores apresentados são referências. " +

            "A contratação e eventual cobrança dependem " +

            "da validação das condições do serviço."

        );

        aviso.className = "cc-aviso-financeiro";

        resumo.append(aviso);

        destino.replaceChildren(resumo);

    }

    /* ======================================================
       20. RENDERIZACAO DO CARRINHO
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

                linha.append(info, remover);

                fragmento.append(linha);

            }

        }

        destino.replaceChildren(fragmento);

        renderizarTotais();

        atualizarContador();

        atualizarControlesCarrinho();

    }

    /* ======================================================
       21. CONTROLES DO CARRINHO
       ====================================================== */

    function atualizarControlesCarrinho() {

        const continuar = $("continuar");

        const limpar = $("limpar-carrinho");

        if (continuar) {

            continuar.disabled =

                carrinho.size === 0 ||

                transferindo;

            continuar.setAttribute(

                "aria-disabled",

                String(continuar.disabled)

            );

        }

        if (limpar) {

            limpar.disabled =

                carrinho.size === 0 ||

                transferindo;

        }

    }

    /* ======================================================
       22. REMOCAO DO CHECKLIST ANTIGO
       ====================================================== */

    function ocultarControlesAntigos() {

        for (

            const id of [

                "docs",

                "salvar-carrinho",

                "compatibilidade-atendimento"

            ]

        ) {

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
       23. PREENCHIMENTO DO SIMULADOR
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

        const vinculos =

            /^\d{1,5}$/.test(texto)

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

            valor === null || transferindo;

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

        $("vinculos").value = String(

            dados.vinculos

        );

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

        $("vinculos").max = String(

            LIMITE_VINCULOS

        );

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
       24. CONTROLES COMERCIAIS
       ====================================================== */

    function configurarControles() {

        $("ver-mais")?.addEventListener(

            "click",

            () => {

                limiteCatalogo = Math.min(

                    limiteCatalogo +

                        SERVICOS_POR_PAGINA,

                    CATALOGO.length

                );

                renderizarCatalogo();

            }

        );

        $("ver-menos")?.addEventListener(

            "click",

            () => {

                limiteCatalogo = Math.max(

                    SERVICOS_POR_PAGINA,

                    limiteCatalogo -

                        SERVICOS_POR_PAGINA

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
       25. INTEGRACAO COM CHECKOUT

       O cadastro, contrato e pagamento
       serao processados nas etapas seguintes.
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

        if (

            CONFIG?.checkout?.registroHabilitado === false

        ) {

            definirStatus(

                "A contratação online está temporariamente indisponível."

            );

            return;

        }

        // Revalida todos os itens antes da transferencia.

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

        carrinho.clear();

        for (const [codigo, item] of validados) {

            carrinho.set(codigo, item);

        }

        if (!salvarCarrinho()) {

            return;

        }

        const destino = new URL(

            "checkout.html",

            window.location.href

        );

        if (

            destino.origin !==

            window.location.origin

        ) {

            definirStatus(

                "Endereço de contratação inválido."

            );

            return;

        }

        transferindo = true;

        atualizarControlesCarrinho();

        definirStatus(

            "Preparando sua contratação..."

        );

        try {

            window.location.assign(

                destino.href

            );

        } catch {

            transferindo = false;

            atualizarControlesCarrinho();

            definirStatus(

                "Não foi possível abrir o checkout. " +

                "Tente novamente."

            );

        }

    }

    /* ======================================================
       26. SINCRONIZACAO ENTRE ABAS

       Nao gravar novamente durante a leitura.
       Evita ciclos de eventos entre abas.
       ====================================================== */

    function sincronizarCarrinhoExterno() {

        if (iniciando || transferindo) {

            return;

        }

        // Preserva alteracoes ainda nao salvas.

        if (

            !carrinhoPersistido &&

            assinaturaPersistida !==

                serializarCarrinho()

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

                atualizarControlesCarrinho();

            }

        );

    }

    /* ======================================================
       27. INICIALIZACAO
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

            return;

        }

        try {

            validarCatalogo();

            ocultarControlesAntigos();

            const descartados = restaurarCarrinho();

            inicializarSimulador();

            configurarControles();

            configurarSincronizacao();

            renderizarCatalogo();

            renderizarCarrinho();

            iniciando = false;

            if (descartados) {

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

        } catch {

            console.error(

                "Casa Contábil: falha na inicialização."

            );

            definirStatus(

                "O autoatendimento está temporariamente indisponível."

            );

            $("continuar").disabled = true;

            $("mensal").disabled = true;

        }

    }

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
   FIM DO ARQUIVO atendimento.js
   VERSAO 3.1.0

   CATALOGO PRESERVADO
   CARRINHO AUTOMATICO
   HONORARIOS CENTRALIZADOS
   DOCUMENTACAO FORA DO CHECKOUT
   PREPARACAO PARA AREA DO CLIENTE

   A AUTORIZACAO FINANCEIRA E EXCLUSIVA DO SERVIDOR.
   ========================================================== */
