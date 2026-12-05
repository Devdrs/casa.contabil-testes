
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: config.js
   VERSAO DA ARQUITETURA: 3.3.0

   ETAPA SECUNDARIA 01
   DESBLOQUEIO OPERACIONAL

   OBJETIVOS:

   - Unificar o codigo de testes e producao.
   - Centralizar as configuracoes operacionais.
   - Eliminar bloqueios fixos de homologacao.
   - Permitir integracao financeira.
   - Preservar a seguranca do servidor.
   - Preparar a gestao comercial e administrativa.

   NUNCA INSERIR CREDENCIAIS PRIVADAS NESTE ARQUIVO.
   ========================================================== */

(function () {

    "use strict";


    /* ======================================================
       01. CONFIGURACAO OPERACIONAL

       CORRECAO OPERACIONAL 01.01

       ANTES:
       O ambiente era obrigatoriamente "teste".

       AGORA:
       O mesmo codigo aceita teste e producao.

       Alterar este bloco conforme o ambiente publicado.

       IMPORTANTE:
       A configuracao do frontend nao concede autorizacao
       financeira no servidor.
       ====================================================== */

    const OPERACAO = {

        ambiente: "teste",

        siteUrl:
            "https://devdrs.github.io/casa.contabil-testes/",

        supabaseUrl:
            "https://fxpvnvhwmlmazxqbcgyj.supabase.co",

        supabasePublicKey:
            "sb_publishable_XDw3LhtIM9X8N9sRiDsoEA_mSwv0nzm",

        turnstileSiteKey:
            "0x4AAAAAAGcnYoXwzGw1tVO-",

        registroHabilitado: true,

        /*
         * CORRECAO OPERACIONAL 01.02
         *
         * O suporte a pagamentos deixa de depender
         * obrigatoriamente do ambiente de teste.
         *
         * Manter false enquanto as Edge Functions
         * atuais exigirem pagamentos desabilitados.
         *
         * Apos a revisao do backend e dos consumidores
         * desta configuracao, alterar para true.
         */

        pagamentoHabilitado: false,

        /*
         * Permite pagamentos reais somente quando
         * o ambiente for producao.
         *
         * Nao substitui a autorizacao do servidor.
         */

        pagamentoRealHabilitado: false,

        /*
         * Habilitar depois que o servidor implementar
         * criacao automatizada de cobrancas.
         */

        cobrancaAutomaticaHabilitada: false,

        /*
         * Funcionalidades futuras.
         *
         * Estes controles representam disponibilidade
         * tecnica, nao permissoes de usuarios.
         */

        cadastroClienteHabilitado: false,

        portalClienteHabilitado: false,

        precificacaoDinamicaHabilitada: false,

        descontosHabilitados: false,

        recorrenciaHabilitada: false,

        emissaoFiscalHabilitada: false,

        recuperacaoCarrinhoHabilitada: false

    };


    /* ======================================================
       02. VALIDACAO DA CONFIGURACAO OPERACIONAL

       CORRECAO OPERACIONAL 01.03

       ANTES:
       Qualquer ambiente diferente de teste era rejeitado.

       AGORA:
       Teste e producao sao ambientes validos.

       Sao rejeitadas apenas configuracoes inconsistentes.
       ====================================================== */

    const AMBIENTES_PERMITIDOS = [

        "teste",

        "producao"

    ];

    if (
        !AMBIENTES_PERMITIDOS.includes(
            OPERACAO.ambiente
        )
    ) {

        throw new Error(
            "Casa Contábil: ambiente operacional inválido."
        );

    }

    const IS_TESTE =
        OPERACAO.ambiente === "teste";

    const IS_PRODUCAO =
        OPERACAO.ambiente === "producao";


    /* ======================================================
       03. ENDERECOS CENTRALIZADOS

       CORRECAO OPERACIONAL 01.04

       ANTES:
       Enderecos vinculados ao repositorio de testes.

       AGORA:
       Enderecos derivados da configuracao operacional.
       ====================================================== */

    function normalizarUrl(endereco, barraFinal = false) {

        const url = new URL(endereco);

        if (

            url.protocol !== "https:" ||

            url.username ||

            url.password ||

            url.search ||

            url.hash

        ) {

            throw new Error(
                "Casa Contábil: endereço HTTPS inválido."
            );

        }

        const resultado =
            url.href.replace(/\/+$/, "");

        return barraFinal
            ? resultado + "/"
            : resultado;

    }

    const SITE_URL = normalizarUrl(
        OPERACAO.siteUrl,
        true
    );

    const SUPABASE_URL = normalizarUrl(
        OPERACAO.supabaseUrl
    );

    const FUNCTIONS_URL =
        SUPABASE_URL + "/functions/v1";

    const AUTH_URL =
        SUPABASE_URL + "/auth/v1";

    const REST_URL =
        SUPABASE_URL + "/rest/v1";

    const SITE_HOSTNAME =
        new URL(SITE_URL).hostname;


    /* ======================================================
       04. CONFIGURACAO CENTRAL
       ====================================================== */

    const CONFIG = {

        /*
         * CORRECAO OPERACIONAL 01.05
         *
         * Preservar a versao de compatibilidade
         * enquanto os arquivos antigos estiverem ativos.
         *
         * A arquitetura possui versao independente.
         */

        versao: "2.4.0",

        versaoArquitetura: "3.3.0",

        ambiente: OPERACAO.ambiente,

        homologacao: IS_TESTE,

        producao: IS_PRODUCAO,

        siteUrl: SITE_URL,

        supabaseUrl: SUPABASE_URL,

        supabasePublicKey:
            OPERACAO.supabasePublicKey,

        functionsUrl: FUNCTIONS_URL,

        authUrl: AUTH_URL,

        restUrl: REST_URL,


        /* ==================================================
           05. IDENTIDADE DO ESCRITORIO
           ================================================== */

        empresa: {

            nome: "Casa Contábil",

            responsavel: "Diogo Reis Silva",

            crc: "RO-011266/O-5",

            cidade: "Ji-Paraná",

            estado: "RO",

            pais: "Brasil",

            whatsapp: "5569993842735",

            telefone: "(69) 99384-2735",

            email:
                "diogoreissilva11@gmail.com",

            instagram: "@casa.contabil",

            whatsappUrl:
                "https://wa.me/5569993842735",

            instagramUrl:
                "https://www.instagram.com/casa.contabil/"

        },


        /* ==================================================
           06. IDENTIDADE VISUAL
           ================================================== */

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


        /* ==================================================
           07. ENDPOINTS

           CORRECAO OPERACIONAL 01.06

           Centralizacao dos endpoints existentes.

           Os endpoints nao concedem permissoes.

           Nenhum segredo administrativo deve ser
           utilizado pelo navegador.
           ================================================== */

        endpoints: {

            catalogo:
                REST_URL +
                "/rpc/consultar_catalogo",

            solicitacao:
                FUNCTIONS_URL +
                "/smart-responder",

            criarPagamento:
                FUNCTIONS_URL +
                "/quick-task",

            consultarPagamento:
                FUNCTIONS_URL +
                "/smooth-api",

            administrador:
                FUNCTIONS_URL +
                "/bright-function"

        },


        /* ==================================================
           08. INTEGRACOES
           ================================================== */

        integracoes: {

            supabase: {

                disponivel: true,

                ambiente: OPERACAO.ambiente,

                url: SUPABASE_URL,

                publicKey:
                    OPERACAO.supabasePublicKey

            },

            administrador: {

                disponivel: true,

                endpoint:
                    FUNCTIONS_URL +
                    "/bright-function",

                versaoApi: "1.0.0",

                exigirAutenticacao: true,

                somenteLeitura: true

            },

            precificacao: {

                disponivel:
                    OPERACAO.precificacaoDinamicaHabilitada,

                endpoint: null

            },

            contratos: {

                disponivel: false,

                endpoint: null

            },

            documentos: {

                disponivel: false,

                endpoint: null

            },

            notificacoes: {

                disponivel: false,

                endpoint: null

            },

            fiscal: {

                disponivel:
                    OPERACAO.emissaoFiscalHabilitada,

                endpoint: null

            }

        },


        /* ==================================================
           09. REGISTRO DE SOLICITACOES

           CORRECAO OPERACIONAL 01.07

           ANTES:
           Checkout obrigatoriamente em teste.

           AGORA:
           Checkout utiliza o ambiente central.
           ================================================== */

        checkout: {

            registroHabilitado:
                OPERACAO.registroHabilitado,

            ambiente: OPERACAO.ambiente,

            versaoApi: "2.0.0",

            versaoTermos: "2026-11-30-v1",

            timeoutRequisicaoMs: 30000,

            limiteServicos: 28,

            exigirAceiteTermos: true,

            exigirCaptcha: true,

            exigirIdempotencia: true,

            gerarProtocoloNoServidor: true,

            limparCarrinhoAposConfirmacao: true,

            /*
             * CORRECAO OPERACIONAL 01.08
             *
             * A cobranca automatizada deixa de ser
             * permanentemente desabilitada no codigo.
             *
             * Sua disponibilidade depende da
             * configuracao e do servidor.
             */

            permitirCobrancaAutomatica:
                OPERACAO.cobrancaAutomaticaHabilitada,

            persistirDadosPessoais: false,

            permitirCarrinhoMisto: true,

            exigirValidacaoComercial: true,

            exigirValidacaoFinanceira: true,

            permitirDescontos:
                OPERACAO.descontosHabilitados,

            exibirChecklistDocumentos: false,

            recuperarSolicitacaoInterrompida: true,

            confirmarValoresNoServidor: true

        },


        /* ==================================================
           10. CLOUDFLARE TURNSTILE

           CORRECAO OPERACIONAL 01.09

           O hostname acompanha a URL configurada.

           O dominio correspondente deve estar
           autorizado no painel do Cloudflare.
           ================================================== */

        turnstile: {

            habilitado: true,

            provedor: "Cloudflare",

            siteKey:
                OPERACAO.turnstileSiteKey,

            hostname: SITE_HOSTNAME,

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


        /* ==================================================
           11. PAGAMENTOS

           CORRECAO OPERACIONAL 01.10

           ANTES:
           ambiente: "teste"
           habilitado: false
           producaoHabilitada: false

           AGORA:
           As propriedades dependem da configuracao
           operacional central.

           A autorizacao final continua no servidor.
           ================================================== */

        pagamento: {

            provedor: "Mercado Pago",

            modalidade: "checkout_pro",

            moeda: "BRL",

            ambiente: OPERACAO.ambiente,

            habilitado:
                OPERACAO.pagamentoHabilitado,

            producaoHabilitada:

                IS_PRODUCAO &&

                OPERACAO.pagamentoHabilitado &&

                OPERACAO.pagamentoRealHabilitado,

            consultaPublicaHabilitada: true,

            /*
             * Aprovacao automatizada pelo servidor.
             *
             * Nao significa aprovacao manual do
             * administrador para cada venda.
             */

            exigirAprovacao: true,

            exigirAutorizacaoServidor: true,

            exigirValidacaoComercial: true,

            confirmarSomentePeloServidor: true,

            permitirPagamentoDireto: true,

            permitirPagamentoAposOrcamento: true,

            permitirPagamentoRecorrente:
                OPERACAO.recorrenciaHabilitada,

            exigirIdempotencia: true,

            exigirConciliacao: true,

            exigirWebhookValidado: true,

            permitirEstorno: true,

            permitirNovaTentativa: true,

            armazenarDadosCartao: false,

            intervaloConsultaMs: 5000,

            limiteConsultas: 24,

            timeoutRequisicaoMs: 15000,

            tamanhoToken: 64,

            versaoApiConsulta: "1.2.0",

            urlsAutorizadas: [

                "https://www.mercadopago.com.br",

                "https://mercadopago.com.br"

            ],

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


        /* ==================================================
           12. REGRAS COMERCIAIS
           ================================================== */

        comercial: {

            moeda: "BRL",

            unidadeMonetaria: "centavos",

            limiteServicosCarrinho: 28,

            quantidadeMaximaPorServico: 1,

            servicosPorPagina: 4,

            salvarCarrinhoAutomaticamente: true,

            permitirServicosGratuitos: true,

            permitirServicosAvulsos: true,

            permitirServicosMensais: true,

            permitirServicosSobOrcamento: true,

            validarDisponibilidadeNoServidor: true,

            validarPrecosNoServidor: true,

            permitirPrecoInformadoPeloCliente: false,

            permitirPromocoes:
                OPERACAO.descontosHabilitados,

            permitirCupons:
                OPERACAO.descontosHabilitados

        },


        /* ==================================================
           13. PRECIFICACAO E CONTROLADORIA

           Preparacao para o modulo administrativo.

           As configuracoes abaixo nao implementam
           o cadastro ou a alteracao de precos.
           ================================================== */

        precificacao: {

            habilitada:
                OPERACAO.precificacaoDinamicaHabilitada,

            fonteAtual: "catalogo_local",

            fonteDefinitiva: "servidor",

            moeda: "BRL",

            usarCentavos: true,

            permitirTabelasVersionadas: true,

            permitirReajustesAnuais: true,

            permitirCentrosCustos: true,

            permitirPromocoes:
                OPERACAO.descontosHabilitados,

            preservarPrecosContratados: true,

            exigirVigencia: true,

            exigirHistoricoAlteracoes: true,

            exigirValidacaoServidor: true,

            exporCustosInternos: false,

            exporMargensInternas: false

        },


        /* ==================================================
           14. ARMAZENAMENTO

           CORRECAO OPERACIONAL 01.11

           Preservar as chaves atuais em homologacao.

           Separar as chaves de producao para evitar
           compartilhamento indevido entre ambientes.

           GitHub Pages pode utilizar a mesma origem
           para repositorios diferentes.
           ================================================== */

        armazenamento: {

            carrinho:

                IS_TESTE

                  
// ======================================================
// CORRECAO OPERACIONAL 02.01
// Integracao com a configuracao central.
//
// Antes: armazenamento fixo.
// Agora: armazenamento conforme o ambiente operacional.
// ======================================================

const CONFIG = window.CC_CONFIG || null;

const CHAVE =
    CONFIG?.armazenamento?.carrinho ||
    "cc_carrinho_v2";

const SERVICOS_POR_PAGINA =
    CONFIG?.comercial?.servicosPorPagina || 4;

            carrinhoMetadados:

                IS_TESTE

                    ? "cc_carrinho_metadados_v1"

                    : "cc_carrinho_metadados_producao_v1",

            sessaoPagamento:

                IS_TESTE

                    ? "cc_pagamento_sessao_v1"

                    : "cc_pagamento_sessao_producao_v1",

            sessaoAdministrador:

                IS_TESTE

                    ? "cc_admin_sessao_teste_v1"

                    : "cc_admin_sessao_producao_v1",

            sessaoCliente:

                IS_TESTE

                    ? "cc_cliente_sessao_teste_v1"

                    : "cc_cliente_sessao_producao_v1",

            persistirCarrinho: true,

            persistirDadosPessoais: false,

            usarSessionStoragePagamento: true,

            usarLocalStorageToken: false

        },


        /* ==================================================
           15. PAGINAS

           CORRECAO OPERACIONAL 01.12

           Todas as paginas utilizam a URL central.

           Nao utilizar caminhos absolutos fixos
           nos demais arquivos.
           ================================================== */

        paginas: {

            inicio:
                SITE_URL + "index.html",

            atendimento:
                SITE_URL + "atendimento.html",

            checkout:
                SITE_URL + "checkout.html",

            pagamento:
                SITE_URL + "pagamento.html",

            termos:
                SITE_URL + "termos.html",

            privacidade:
                SITE_URL + "privacidade.html",

            login:
                SITE_URL + "login.html",

            cadastro:
                SITE_URL + "cadastro.html",

            recuperarSenha:
                SITE_URL + "recuperar-senha.html",

            cliente:
                SITE_URL + "cliente.html",

            documentos:
                SITE_URL + "documentos.html",

            administrador:
                SITE_URL + "admin.html"

        },


        /* ==================================================
           16. AUTENTICACAO
           ================================================== */

        autenticacao: {

            provedor: "Supabase Auth",

            administradorHabilitado: true,

            cadastroClienteHabilitado:
                OPERACAO.cadastroClienteHabilitado,

            portalClienteHabilitado:
                OPERACAO.portalClienteHabilitado,

            exigirConfirmacaoEmail: true,

            exigirValidacaoServidor: true,

            permitirRecuperacaoSenha: true,

            permitirCadastroAdministradorPublico: false,

            permitirAlteracaoPapelPeloCliente: false,

            exigirPermissoesServidor: true,

            permitirVinculoEmpresaSemValidacao: false

        },


        /* ==================================================
           17. CONTRATACAO
           ================================================== */

        contrato: {

            aceiteObrigatorio: true,

            assinaturaAutomatica: false,

            elaboracaoManual: true,

            analiseProfissionalObrigatoria: true,

            preservarVersaoAceita: true,

            preservarValorContratado: true,

            exigirRegistroAceite: true,

            exigirIdentificacaoCliente: true

        },


        /* ==================================================
           18. GESTAO FINANCEIRA

           Configuracao de funcionalidades planejadas.
           Nao cria registros financeiros.
           ================================================== */

        financeiro: {

            moeda: "BRL",

            contasReceber: true,

            conciliacaoObrigatoria: true,

            registrarTaxasProvedor: true,

            registrarValorBruto: true,

            registrarValorLiquido: true,

            registrarEstornos: true,

            registrarContestacoes: true,

            recorrenciaHabilitada:
                OPERACAO.recorrenciaHabilitada,

            exigirAceiteRecorrencia: true,

            permitirCobrancaSemContrato: false,

            permitirCobrancaCarrinhoAbandonado: false,

            permitirBloqueioAutomaticoCliente: false

        },


        /* ==================================================
           19. DOCUMENTOS E EMISSAO FISCAL
           ================================================== */

        documentos: {

            envioClienteHabilitado: false,

            downloadClienteHabilitado: false,

            exigirAutenticacao: true,

            exigirValidacaoTitularidade: true,

            permitirLinksPublicos: false,

            tamanhoMaximoBytes: 10485760,

            tiposPermitidos: [

                "application/pdf",

                "image/jpeg",

                "image/png"

            ]

        },

        fiscal: {

            emissaoAutomaticaHabilitada:
                OPERACAO.emissaoFiscalHabilitada,

            tipoDocumento: "NFSe",

            emissaoManual: true,

            municipio: "Ji-Paraná",

            uf: "RO",

            exigirConfirmacaoEmissor: true,

            emitirReciboFicticio: false,

            confirmarNotaSemEmissao: false

        },


        /* ==================================================
           20. CARRINHOS ABANDONADOS

           Preparacao para futura integracao comercial.
           ================================================== */

        recuperacaoCarrinho: {

            habilitada:
                OPERACAO.recuperacaoCarrinhoHabilitada,

            considerarAbandonadoAposMinutos: 60,

            intervalosContatoHoras: [

                1,

                24,

                72

            ],

            exigirBaseLegalContato: true,

            permitirDescadastramento: true,

            interromperAposContratacao: true,

            gerarDivida: false,

            gerarCobrancaAutomatica: false

        },


        /* ==================================================
           21. SEGURANCA

           CORRECAO OPERACIONAL 01.13

           ANTES:
           Pagamentos reais permanentemente proibidos.

           AGORA:
           Pagamentos reais podem ser configurados
           no ambiente de producao.

           A autorizacao individual de homologacao
           sera substituida no fluxo real por uma
           autorizacao comercial automatizada.

           Enquanto o backend atual estiver ativo,
           preservar a exigencia existente em testes.
           ================================================== */

        seguranca: {

            permitirPagamentoReal:

                IS_PRODUCAO &&

                OPERACAO.pagamentoHabilitado &&

                OPERACAO.pagamentoRealHabilitado,

            confiarEmStatusDaUrl: false,

            exigirAutorizacaoIndividual: IS_TESTE,

            exigirAutorizacaoFinanceiraServidor: true,

            exigirValidacaoTitularidade: true,

            armazenarDadosPessoaisLocalmente: false,

            permitirTokenNaUrl: false,

            permitirCredenciaisAdministrativas: false,

            exigirHTTPS: true,

            validarValoresNoServidor: true,

            permitirConfirmacaoManualNoFrontend: false,

            exibirErrosInternos: false,

            exigirCaptchaRegistro: true,

            validarCaptchaNoServidor: true,

            exigirIdempotencia: true,

            exigirAuditoriaFinanceira: true,

            permitirChavePrivadaFrontend: false,

            permitirSegredoWebhookFrontend: false

        },


        /* ==================================================
           22. ATENDIMENTO
           ================================================== */

        atendimento: {

            whatsappHabilitado: true,

            contatoPorEmail: true,

            atendimentoOnline: true,

            analiseDocumental: true,

            mensagemInicial:

                "Olá! Gostaria de informações sobre os serviços da Casa Contábil."

        }

    };


    /* ======================================================
       23. VALIDAR TIPOS DAS CONFIGURACOES
       ====================================================== */

    const controlesBooleanos = [

        "registroHabilitado",

        "pagamentoHabilitado",

        "pagamentoRealHabilitado",

        "cobrancaAutomaticaHabilitada",

        "cadastroClienteHabilitado",

        "portalClienteHabilitado",

        "precificacaoDinamicaHabilitada",

        "descontosHabilitados",

        "recorrenciaHabilitada",

        "emissaoFiscalHabilitada",

        "recuperacaoCarrinhoHabilitada"

    ];

    for (const controle of controlesBooleanos) {

        if (
            typeof OPERACAO[controle] !== "boolean"
        ) {

            throw new Error(
                "Casa Contábil: configuração operacional inválida."
            );

        }

    }


    /* ======================================================
       24. VALIDAR HTTPS
       ====================================================== */

    const urls = [

        CONFIG.siteUrl,

        CONFIG.supabaseUrl,

        CONFIG.authUrl,

        CONFIG.restUrl,

        CONFIG.turnstile.scriptUrl,

        ...Object.values(CONFIG.endpoints),

        ...Object.values(CONFIG.paginas),

        ...CONFIG.pagamento.urlsAutorizadas

    ];

    for (const endereco of urls) {

        const url = new URL(endereco);

        if (

            url.protocol !== "https:" ||

            url.username ||

            url.password

        ) {

            throw new Error(
                "Casa Contábil: configuração HTTPS inválida."
            );

        }

    }


    /* ======================================================
       25. VALIDAR AMBIENTE FINANCEIRO

       CORRECAO OPERACIONAL 01.14

       PRINCIPAL CORRECAO DESTE ARQUIVO.

       ANTES:
       A validacao exigia ambiente de teste e todas
       as funcionalidades financeiras desabilitadas.

       AGORA:
       A validacao aceita os dois ambientes.

       Pagamentos podem ser habilitados.

       Apenas combinacoes inconsistentes sao rejeitadas.
       ====================================================== */

    if (

        CONFIG.checkout.ambiente !== CONFIG.ambiente ||

        CONFIG.pagamento.ambiente !== CONFIG.ambiente ||

        CONFIG.homologacao === CONFIG.producao

    ) {

        throw new Error(
            "Casa Contábil: ambientes operacionais inconsistentes."
        );

    }

    /*
     * Impedir pagamentos reais no ambiente de teste.
     */

    if (

        IS_TESTE &&

        OPERACAO.pagamentoRealHabilitado

    ) {

        throw new Error(
            "Casa Contábil: pagamento real incompatível com homologação."
        );

    }

    /*
     * Em producao, a habilitacao financeira
     * precisa ser explicitamente configurada.
     */

    if (

        IS_PRODUCAO &&

        OPERACAO.pagamentoHabilitado &&

        !OPERACAO.pagamentoRealHabilitado

    ) {

        throw new Error(
            "Casa Contábil: configuração financeira de produção inconsistente."
        );

    }

    /*
     * Nao habilitar pagamento real quando
     * o modulo financeiro estiver desabilitado.
     */

    if (

        OPERACAO.pagamentoRealHabilitado &&

        !OPERACAO.pagamentoHabilitado

    ) {

        throw new Error(
            "Casa Contábil: módulo financeiro indisponível."
        );

    }

    /*
     * A cobranca automatizada depende
     * da disponibilidade do modulo financeiro.
     */

    if (

        OPERACAO.cobrancaAutomaticaHabilitada &&

        !OPERACAO.pagamentoHabilitado

    ) {

        throw new Error(
            "Casa Contábil: cobrança automática inconsistente."
        );

    }

    /*
     * O servidor continua sendo responsavel
     * pela autorizacao e confirmacao financeira.
     */

    if (

        CONFIG.pagamento.confirmarSomentePeloServidor
            !== true ||

        CONFIG.seguranca.validarValoresNoServidor
            !== true ||

        CONFIG.seguranca.exigirAutorizacaoFinanceiraServidor
            !== true ||

        CONFIG.seguranca.confiarEmStatusDaUrl
            !== false

    ) {

        throw new Error(
            "Casa Contábil: validação financeira insegura."
        );

    }


    /* ======================================================
       26. VALIDAR TURNSTILE

       CORRECAO OPERACIONAL 01.15

       O hostname e validado conforme o ambiente.

       A protecao contra registros automatizados
       permanece obrigatoria.
       ====================================================== */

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


    /* ======================================================
       27. CONGELAR CONFIGURACOES

       Evita alteracoes acidentais durante a execucao.

       Object.freeze nao constitui uma barreira
       de seguranca contra adulteracao do navegador.

       O servidor deve validar todas as operacoes.
       ====================================================== */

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


    /* ======================================================
       28. DISPONIBILIZAR CONFIGURACAO

       Preservar o identificador utilizado pelos
       arquivos existentes.
       ====================================================== */

    window.CC_CONFIG = congelar(CONFIG);

})();


/* ==========================================================
   CASA CONTABIL
   FIM DO ARQUIVO CONFIG.JS

   VERSAO COMPATIBILIDADE: 2.4.0
   VERSAO ARQUITETURA: 3.3.0

   CORRECOES OPERACIONAIS:

   01.01 - Ambiente configuravel.
   01.02 - Modulo financeiro configuravel.
   01.03 - Validacao dos ambientes.
   01.04 - Enderecos centralizados.
   01.05 - Compatibilidade de versoes.
   01.06 - Endpoints centralizados.
   01.07 - Checkout multiambiente.
   01.08 - Cobranca automatizada configuravel.
   01.09 - Turnstile por ambiente.
   01.10 - Pagamentos multiambiente.
   01.11 - Armazenamento separado.
   01.12 - Paginas centralizadas.
   01.13 - Autorizacao financeira.
   01.14 - Remocao da restricao fixa de homologacao.
   01.15 - Validacao Turnstile.

   NUNCA INSERIR:

   - TURNSTILE_SECRET_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - CC_TEST_SECRET
   - MERCADO PAGO ACCESS TOKEN
   - SEGREDO DO WEBHOOK
   - SENHAS
   - TOKENS INDIVIDUAIS DOS CLIENTES

   ========================================================== */
