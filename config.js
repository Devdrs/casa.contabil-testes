"use strict";

// ============================================
// CASA CONTABIL
// CONFIGURACAO CENTRAL DO SISTEMA
// VERSAO 2.2.0
// AMBIENTE DE HOMOLOGACAO
// ============================================

window.CASA_CONFIG = Object.freeze({

    versao: "2.2.0",

    ambiente: "teste",

    modoTeste: true,

    siteUrl:
        "https://devdrs.github.io/casa.contabil-testes/",

    supabaseUrl:
        "https://fxpvnvhwmlmazxqbcgyj.supabase.co",

    endpoints: Object.freeze({

        solicitacao:
            "/functions/v1/smart-responder",

        criarPagamento:
            "/functions/v1/quick-task",

        consultarPagamento:
            "/functions/v1/consultar-pagamento"

    }),

    empresa: Object.freeze({

        nome: "Casa Contábil",

        email: "diogoreissilva11@gmail.com",

        whatsapp: "5569993842735",

        instagram: "casa.contabil",

        crc: "RO-011266/O-5",

        cidade: "Ji-Paraná",

        estado: "RO"

    }),

    pagamento: Object.freeze({

        provedor: "mercadopago",

        moeda: "BRL",

        habilitado: false,

        producaoHabilitada: false,

        consultaPublicaHabilitada: false,

        exigirAprovacao: true,

        confirmarSomentePeloServidor: true,

        intervaloConsultaMs: 5000,

        limiteConsultas: 24,

        metodos: Object.freeze([

            "pix",

            "cartao",

            "boleto"

        ])

    }),

    armazenamento: Object.freeze({

        carrinho: "cc_carrinho_v2",

        sessaoPagamento: "cc_pagamento_sessao_v1"

    }),

    paginas: Object.freeze({

        inicio: "index.html",

        atendimento: "atendimento.html",

        checkout: "checkout.html",

        pagamento: "pagamento.html",

        termos: "termos.html",

        privacidade: "privacidade.html"

    }),

    contrato: Object.freeze({

        automatico: false,

        elaboracaoManual: true

    }),

    seguranca: Object.freeze({

        permitirPagamentoReal: false,

        confiarEmStatusDaUrl: false,

        exigirAutorizacaoIndividual: true,

        armazenarDadosPessoaisLocalmente: false

    })

});

// ============================================
// FIM - CASA CONTABIL
// CONFIG.JS - VERSAO 2.2.0
//
// NUNCA INSERIR NESTE ARQUIVO:
//
// SERVICE_ROLE_KEY
// MP_ACCESS_TOKEN
// MP_WEBHOOK_SECRET
// CC_TEST_SECRET
// SENHAS DO BANCO
//
// ============================================
