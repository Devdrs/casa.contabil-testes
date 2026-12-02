
/* ==================================================
   CASA CONTABIL
   ARQUIVO: config.js
   VERSAO: 2.4.0
   AMBIENTE: HOMOLOGACAO
   ================================================== */

(function () {

    "use strict";

    const SITE_URL =
        "https://devdrs.github.io/casa.contabil-testes/";

    const SUPABASE_URL =
        "https://fxpvnvhwmlmazxqbcgyj.supabase.co";

    const FUNCTIONS_URL =
        SUPABASE_URL + "/functions/v1";

    const CONFIG = {

        versao: "2.4.0",

        ambiente: "teste",

        homologacao: true,

        producao: false,

        siteUrl: SITE_URL,

        supabaseUrl: SUPABASE_URL,

        /* 01. IDENTIDADE DO ESCRITORIO */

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

        /* 02. IDENTIDADE VISUAL */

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

        /* 03. ENDPOINTS DO SUPABASE */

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

        /* 04. REGISTRO DE SOLICITACOES */

        checkout: {

            registroHabilitado: true,

            ambiente: "teste",

            versaoApi: "2.0.0",

            versaoTermos: "2026-11-30-v1",

            timeoutRequisicaoMs: 30000,

            limiteServicos: 28,

            exigirAceiteTermos: true,

            exigirCaptcha: true,

            exigirIdempotencia: true,

            gerarProtocoloNoServidor: true,

            limparCarrinhoAposConfirmacao: true,

            permitirCobrancaAutomatica: false,

            persistirDadosPessoais: false

        },

        /* 05. CLOUDFLARE TURNSTILE */

        turnstile: {

            habilitado: true,

            provedor: "Cloudflare",

            siteKey:
                "0x4AAAAAAGcnYoXwzGw1tVO-",

            hostname: "devdrs.github.io",

            action: "checkout_registro",

            scriptUrl:
                "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",

            tema: "light",

            idioma: "pt-br",

            tamanho: "flexible",

            modoRenderizacao: "explicit",

            validadeTokenMs: 300000,

            timeoutCarregamentoMs: 20000,

            renovarTokenExpirado: true,

            validarNoServidor: true,

            bloquearSemValidacao: true

        },

        /* 06. PAGAMENTOS */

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

        /* 07. ARMAZENAMENTO */

        armazenamento: {

            carrinho: "cc_carrinho_v2",

            sessaoPagamento:
                "cc_pagamento_sessao_v1",

            persistirCarrinho: true,

            persistirDadosPessoais: false,

            usarSessionStoragePagamento: true,

            usarLocalStorageToken: false

        },

        /* 08. PAGINAS */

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

        /* 09. CONTRATACAO */

        contrato: {

            aceiteObrigatorio: true,

            assinaturaAutomatica: false,

            elaboracaoManual: true,

            analiseProfissionalObrigatoria: true

        },

        /* 10. SEGURANCA */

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

            exibirErrosInternos: false,

            exigirCaptchaRegistro: true,

            validarCaptchaNoServidor: true

        },

        /* 11. ATENDIMENTO */

        atendimento: {

            whatsappHabilitado: true,

            contatoPorEmail: true,

            atendimentoOnline: true,

            analiseDocumental: true,

            mensagemInicial:
                "Olá! Gostaria de informações sobre os serviços da Casa Contábil."

        }

    };

    /* 12. CONGELAR CONFIGURACOES */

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

    /* 13. VALIDAR HTTPS */

    const urls = [

        CONFIG.siteUrl,

        CONFIG.supabaseUrl,

        CONFIG.turnstile.scriptUrl,

        ...Object.values(CONFIG.endpoints)

    ];

    for (const endereco of urls) {

        const url = new URL(endereco);

        if (url.protocol !== "https:") {

            throw new Error(
                "Casa Contábil: configuração HTTPS inválida."
            );

        }

    }

    /* 14. VALIDAR AMBIENTE FINANCEIRO */

    if (

        CONFIG.ambiente !== "teste" ||

        CONFIG.homologacao !== true ||

        CONFIG.producao !== false ||

        CONFIG.pagamento.ambiente !== "teste" ||

        CONFIG.pagamento.habilitado !== false ||

        CONFIG.pagamento.producaoHabilitada !== false ||

        CONFIG.seguranca.permitirPagamentoReal !== false ||

        CONFIG.checkout.permitirCobrancaAutomatica !== false

    ) {

        throw new Error(
            "Casa Contábil: ambiente financeiro bloqueado."
        );

    }

    /* 15. VALIDAR TURNSTILE */

    if (

        CONFIG.checkout.registroHabilitado &&

        (

            CONFIG.turnstile.habilitado !== true ||

            CONFIG.checkout.exigirCaptcha !== true ||

            CONFIG.turnstile.validarNoServidor !== true ||

            CONFIG.turnstile.bloquearSemValidacao !== true ||

            !/^[A-Za-z0-9_-]{10,100}$/.test(
                CONFIG.turnstile.siteKey
            ) ||

            CONFIG.turnstile.hostname !==
                new URL(CONFIG.siteUrl).hostname ||

            CONFIG.turnstile.action !==
                "checkout_registro" ||

            CONFIG.turnstile.scriptUrl !==
                "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

        )

    ) {

        throw new Error(
            "Casa Contábil: configuração Turnstile inválida."
        );

    }

    /* 16. DISPONIBILIZAR CONFIGURACAO */

    window.CC_CONFIG = congelar(CONFIG);

})();

/* ==================================================
   FIM - CONFIG.JS

   CASA CONTABIL
   VERSAO: 2.4.0

   AMBIENTE: HOMOLOGACAO

   TURNSTILE: CONFIGURADO NO FRONTEND

   PAGAMENTOS REAIS: DESATIVADOS

   NUNCA INSERIR NESTE ARQUIVO:

   - TURNSTILE_SECRET_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - CC_TEST_SECRET
   - MERCADO PAGO ACCESS TOKEN
   - SEGREDO DO WEBHOOK
   - TOKENS INDIVIDUAIS DOS CLIENTES

   ================================================== */
