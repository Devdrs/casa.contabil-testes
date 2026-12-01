
/* ==================================================
   CASA CONTABIL
   CONFIGURACAO CENTRAL DO SISTEMA
   ARQUIVO: config.js
   VERSAO: 2.3.0
   AMBIENTE: HOMOLOGACAO
   ================================================== */

(function () {

    "use strict";

    // ==============================================
    // 01. CONFIGURACOES PRINCIPAIS
    // ==============================================

    const SITE_URL =
        "https://devdrs.github.io/casa.contabil-testes/";

    const SUPABASE_URL =
        "https://fxpvnvhwmlmazxqbcgyj.supabase.co";

    const FUNCTIONS_URL =
        SUPABASE_URL + "/functions/v1";

    // ==============================================
    // 02. CONFIGURACAO DO SISTEMA
    // ==============================================

    const CONFIG = {

        versao: "2.3.0",

        ambiente: "teste",

        homologacao: true,

        producao: false,

        siteUrl: SITE_URL,

        supabaseUrl: SUPABASE_URL,

        // ==========================================
        // 03. IDENTIDADE DO ESCRITORIO
        // ==========================================

        empresa: {

            nome: "Casa Contábil",

            responsavel: "Diogo Reis Silva",

            crc: "RO-011266/O-5",

            cidade: "Ji-Paraná",

            estado: "RO",

            pais: "Brasil",

            whatsapp: "5569993842735",

            telefone: "(69) 99384-2735",

            email: "diogoreissilva11@gmail.com",

            instagram: "@casa.contabil",

            whatsappUrl:
                "https://wa.me/5569993842735",

            instagramUrl:
                "https://www.instagram.com/casa.contabil/"

        },

        // ==========================================
        // 04. IDENTIDADE VISUAL
        // ==========================================

        identidadeVisual: {

            corPrimaria: "#0A2540",

            corSecundaria: "#B8935B",

            corFundo: "#F5F7FA",

            corTexto: "#1F2937",

            corSucesso: "#218653",

            corAlerta: "#B7791F",

            corErro: "#DC2626",

            fonteTitulos: "Montserrat",

            fonteTexto: "Inter"

        },

        // ==========================================
        // 05. ENDPOINTS DO SUPABASE
        // ==========================================

        endpoints: {

            catalogo:
                SUPABASE_URL +
                "/rest/v1/rpc/consultar_catalogo",

            solicitacao:
                FUNCTIONS_URL +
                "/smart-responder",

            criarPagamento:
                FUNCTIONS_URL +
                "/quick-task",

            consultarPagamento:
                FUNCTIONS_URL +
                "/smooth-api"

        },

        // ==========================================
        // 06. PAGAMENTOS
        // ==========================================

        pagamento: {

            provedor: "Mercado Pago",

            moeda: "BRL",

            ambiente: "teste",

            habilitado: false,

            producaoHabilitada: false,

            consultaPublicaHabilitada: true,

            exigirAprovacao: true,

            confirmarSomentePeloServidor: true,

            intervaloConsultaMs: 5000,

            limiteConsultas: 24,

            timeoutRequisicaoMs: 15000,

            tamanhoToken: 64,

            versaoApiConsulta: "1.2.0",

            metodos: [

                {

                    id: "pix",

                    nome: "PIX",

                    ativo: true

                },

                {

                    id: "cartao",

                    nome: "Cartão",

                    ativo: true

                },

                {

                    id: "boleto",

                    nome: "Boleto bancário",

                    ativo: true

                }

            ],

            statusPermitidos: [

                "criando",

                "pendente",

                "confirmado",

                "recusado",

                "cancelado",

                "estornado",

                "revisao"

            ],

            statusFinais: [

                "confirmado",

                "recusado",

                "cancelado",

                "estornado"

            ]

        },

        // ==========================================
        // 07. ARMAZENAMENTO
        // ==========================================

        armazenamento: {

            carrinho: "cc_carrinho_v2",

            sessaoPagamento:
                "cc_pagamento_sessao_v1",

            persistirCarrinho: true,

            persistirDadosPessoais: false,

            usarSessionStoragePagamento: true,

            usarLocalStorageToken: false

        },

        // ==========================================
        // 08. PAGINAS DO SISTEMA
        // ==========================================

        paginas: {

            inicio: SITE_URL + "index.html",

            atendimento:
                SITE_URL + "atendimento.html",

            checkout:
                SITE_URL + "checkout.html",

            pagamento:
                SITE_URL + "pagamento.html",

            termos:
                SITE_URL + "termos.html",

            privacidade:
                SITE_URL + "privacidade.html"

        },

        // ==========================================
        // 09. CONTRATACAO
        // ==========================================

        contrato: {

            aceiteObrigatorio: true,

            assinaturaAutomatica: false,

            elaboracaoManual: true,

            analiseProfissionalObrigatoria: true

        },

        // ==========================================
        // 10. SEGURANCA
        // ==========================================

        seguranca: {

            permitirPagamentoReal: false,

            confiarEmStatusDaUrl: false,

            exigirAutorizacaoIndividual: true,

            armazenarDadosPessoaisLocalmente: false,

            permitirTokenNaUrl: false,

            permitirCredenciaisAdministrativas: false,

            exigirHTTPS: true,

            validarValoresNoServidor: true,

            permitirConfirmacaoManualNoFrontend: false,

            exibirErrosInternos: false

        },

        // ==========================================
        // 11. ATENDIMENTO
        // ==========================================

        atendimento: {

            whatsappHabilitado: true,

            contatoPorEmail: true,

            atendimentoOnline: true,

            analiseDocumental: true,

            mensagemInicial:

                "Olá! Gostaria de informações sobre os serviços da Casa Contábil."

        }

    };

    // ==============================================
    // 12. CONGELAR CONFIGURACOES
    // Evita alteracoes acidentais durante a execucao.
    // Nao substitui a seguranca do servidor.
    // ==============================================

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

    // ==============================================
    // 13. VALIDAR CONFIGURACAO
    // ==============================================

    if (

        !CONFIG.siteUrl.startsWith("https://") ||

        !CONFIG.supabaseUrl.startsWith("https://")

    ) {

        throw new Error(

            "Casa Contábil: configuração HTTPS inválida."

        );

    }

    if (

        CONFIG.ambiente === "teste" &&

        (

            CONFIG.pagamento.habilitado ||

            CONFIG.pagamento.producaoHabilitada ||

            CONFIG.seguranca.permitirPagamentoReal

        )

    ) {

        throw new Error(

            "Casa Contábil: pagamentos reais bloqueados durante a homologação."

        );

    }

    // ==============================================
    // 14. DISPONIBILIZAR CONFIGURACAO
    // ==============================================

    window.CC_CONFIG = congelar(CONFIG);

})();

/* ==================================================
   FIM - CONFIG.JS

   CASA CONTABIL

   VERSAO: 2.3.0

   AMBIENTE: HOMOLOGACAO

   PAGAMENTOS REAIS: DESATIVADOS

   CONSULTA INDIVIDUAL: HABILITADA NA CONFIGURACAO

   API DE CONSULTA: smooth-api

   NUNCA INSERIR NESTE ARQUIVO:

   - SERVICE ROLE KEY
   - CC_TEST_SECRET
   - MERCADO PAGO ACCESS TOKEN
   - SEGREDO DO WEBHOOK
   - TOKENS INDIVIDUAIS DOS CLIENTES

   ================================================== */
