
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: config.js
   VERSAO COMPATIBILIDADE: 2.4.0
   VERSAO ARQUITETURA: 3.4.0

   ETAPA 02 - ATUALIZACAO FINANCEIRA

   OBJETIVOS:
   - Corrigir armazenamento.
   - Preparar pagamento via Pix.
   - Preparar cancelamento e estorno.
   - Centralizar configuracoes financeiras.
   - Preservar consultas financeiras.
   - Preparar integracao com Supabase.
   - Preservar seguranca e compatibilidade.

   NUNCA INSERIR CREDENCIAIS PRIVADAS.
   ========================================================== */

(function () {

    "use strict";

    /* ======================================================
       01. CONFIGURACAO OPERACIONAL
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

        /* ==================================================
           CORRECAO 02.02
           CONTROLE DE PAGAMENTOS

           Alterar somente apos validar o backend.

           O frontend nao concede autorizacao financeira.
           ================================================== */

        pagamentoHabilitado: false,

        pagamentoRealHabilitado: false,

        cobrancaAutomaticaHabilitada: false,

        /* ==================================================
           CORRECAO 02.03
           MODALIDADES FINANCEIRAS

           Pix sera a primeira modalidade comercial.

           Cartao e boleto poderao ser habilitados
           posteriormente.
           ================================================== */

        pixHabilitado: true,

        cartaoHabilitado: false,

        boletoHabilitado: false,

        /* ==================================================
           CORRECAO 02.04 A 02.07
           CANCELAMENTO E ESTORNO

           A politica de cancelamento permanece disponivel.

           O processamento online depende da implantacao
           das respectivas funcoes no Supabase.
           ================================================== */

        cancelamentoHabilitado: true,

        solicitacaoEstornoOnlineHabilitada: false,

        processamentoEstornoHabilitado: false,

        estornoAutomaticoHabilitado: false,

        prazoArrependimentoDias: 7,

        /* ==================================================
           CORRECAO 02.08
           CONTROLE EMERGENCIAL

           Suspender novas cobrancas sem impedir
           consultas ou cancelamentos.
           ================================================== */

        suspenderNovasCobrancas: false,

        /* ==================================================
           FUNCIONALIDADES COMPLEMENTARES
           ================================================== */

        cadastroClienteHabilitado: false,

        portalClienteHabilitado: false,

        precificacaoDinamicaHabilitada: false,

        descontosHabilitados: false,

        recorrenciaHabilitada: false,

        emissaoFiscalHabilitada: false,

        recuperacaoCarrinhoHabilitada: false

    };


    /* ======================================================
       02. VALIDACAO DO AMBIENTE
       ====================================================== */

    const AMBIENTES_PERMITIDOS = [
        "teste",
        "producao"
    ];

    if (!AMBIENTES_PERMITIDOS.includes(OPERACAO.ambiente)) {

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

    const SITE_URL =
        normalizarUrl(OPERACAO.siteUrl, true);

    const SUPABASE_URL =
        normalizarUrl(OPERACAO.supabaseUrl);

    const FUNCTIONS_URL =
        SUPABASE_URL + "/functions/v1";

    const AUTH_URL =
        SUPABASE_URL + "/auth/v1";

    const REST_URL =
        SUPABASE_URL + "/rest/v1";

    const SITE_HOSTNAME =
        new URL(SITE_URL).hostname;


    /* ======================================================
       04. DISPONIBILIDADE FINANCEIRA

       CORRECAO 02.08 E 02.09

       Suspender novas cobrancas nao suspende consultas,
       cancelamentos ou devolucoes existentes.
       ====================================================== */

    const NOVAS_COBRANCAS_HABILITADAS =

        OPERACAO.pagamentoHabilitado &&

        !OPERACAO.suspenderNovasCobrancas;


    const PAGAMENTO_REAL_HABILITADO =

        IS_PRODUCAO &&

        NOVAS_COBRANCAS_HABILITADAS &&

        OPERACAO.pagamentoRealHabilitado;


    const COBRANCA_AUTOMATICA_HABILITADA =

        NOVAS_COBRANCAS_HABILITADAS &&

        OPERACAO.cobrancaAutomaticaHabilitada;


    /* ======================================================
       05. CONFIGURACAO CENTRAL

       CORRECAO 02.12
       Preservar a versao de compatibilidade.
       ====================================================== */

    const CONFIG = {

        versao: "2.4.0",

        versaoArquitetura: "3.4.0",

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
           06. IDENTIDADE DO ESCRITORIO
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

            email: "diogoreissilva11@gmail.com",

            instagram: "@casa.contabil",

            whatsappUrl:
                "https://wa.me/5569993842735",

            instagramUrl:
                "https://www.instagram.com/casa.contabil/"

        },


        /* ==================================================
           07. IDENTIDADE VISUAL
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
           08. ENDPOINTS

           CORRECAO 02.06

           Novo endpoint proposto para cancelamentos.

           A declaracao do endereco nao cria a funcao.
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
                "/bright-function",

            solicitarEstorno:
                FUNCTIONS_URL +
                "/solicitar-estorno"

        },


        /* ==================================================
           09. INTEGRACOES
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

            pagamentos: {

                provedor: "Mercado Pago",

                modalidade: "checkout_pro",

                disponivel:
                    NOVAS_COBRANCAS_HABILITADAS,

                producaoHabilitada:
                    PAGAMENTO_REAL_HABILITADO,

                endpointCriacao:
                    FUNCTIONS_URL +
                    "/quick-task",

                endpointConsulta:
                    FUNCTIONS_URL +
                    "/smooth-api",

                confirmarNoServidor: true,

                exigirWebhookValidado: true

            },

            cancelamentos: {

                disponivel:
                    OPERACAO.cancelamentoHabilitado &&

                    OPERACAO.solicitacaoEstornoOnlineHabilitada,

                endpoint:
                    FUNCTIONS_URL +
                    "/solicitar-estorno",

                versaoApi: "1.0.0",

                exigirAutorizacao: true,

                exigirIdempotencia: true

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
           10. REGISTRO DE SOLICITACOES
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

            permitirCobrancaAutomatica:
                COBRANCA_AUTOMATICA_HABILITADA,

            persistirDadosPessoais: false,

            permitirCarrinhoMisto: true,

            exigirValidacaoComercial: true,

            exigirValidacaoFinanceira: true,

            permitirDescontos:
                OPERACAO.descontosHabilitados,

            exibirChecklistDocumentos: false,

            recuperarSolicitacaoInterrompida: true,

            confirmarValoresNoServidor: true,

            /* CORRECAO 02.02 */

            metodoPagamentoPreferencial: "pix",

            exibirPoliticaCancelamento: true,

            informarPrazoArrependimento: true,

            exigirAutorizacaoAntesDaCobranca: true

        },


        /* ==================================================
           11. CLOUDFLARE TURNSTILE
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
           12. PAGAMENTOS

           CORRECAO 02.02 E 02.03

           Pix como modalidade inicial.

           A disponibilidade real depende do servidor.
           ================================================== */

        pagamento: {

            provedor: "Mercado Pago",

            modalidade: "checkout_pro",

            moeda: "BRL",

            ambiente: OPERACAO.ambiente,

            habilitado:
                NOVAS_COBRANCAS_HABILITADAS,

            producaoHabilitada:
                PAGAMENTO_REAL_HABILITADO,

            consultaPublicaHabilitada: true,

            novasCobrancasHabilitadas:
                NOVAS_COBRANCAS_HABILITADAS,

            cobrancaAutomaticaHabilitada:
                COBRANCA_AUTOMATICA_HABILITADA,

            suspensaoEmergencial:
                OPERACAO.suspenderNovasCobrancas,

            metodoPreferencial: "pix",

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

            permitirEstorno:
                OPERACAO.cancelamentoHabilitado,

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

                    nome: "Pix",

                    ativo:
                        OPERACAO.pixHabilitado

                },

                {

                    id: "cartao",

                    nome: "Cartão",

                    ativo:
                        OPERACAO.cartaoHabilitado

                },

                {

                    id: "boleto",

                    nome: "Boleto bancário",

                    ativo:
                        OPERACAO.boletoHabilitado

                }

            ],

            /* ==============================================
               CONFIGURACAO ESPECIFICA DO PIX

               O Mercado Pago gera a cobranca.

               O servidor define valor e vencimento.
               ============================================== */

            pix: {

                habilitado:
                    OPERACAO.pixHabilitado,

                cobrancaDisponivel:

                    OPERACAO.pixHabilitado &&

                    NOVAS_COBRANCAS_HABILITADAS,

                producaoHabilitada:

                    OPERACAO.pixHabilitado &&

                    PAGAMENTO_REAL_HABILITADO,

                provedor: "Mercado Pago",

                identificadorProvedor: "pix",

                modalidade: "checkout_pro",

                gerarCobrancaNoServidor: true,

                definirVencimentoNoServidor: true,

                permitirNovaCobrancaAposValidacao: true,

                permitirChavePixManual: false,

                aceitarComprovanteComoConfirmacao: false,

                confirmarPorWebhookValidado: true,

                consultarProvedorAntesDaConfirmacao: true,

                exigirConciliacao: true,

                permitirDevolucao: true,

                devolverPeloProvedorOriginal: true

            },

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
           13. CANCELAMENTO E DIREITO DE ARREPENDIMENTO

           CORRECAO 02.04 A 02.07

           COMPATIBILIDADE:
           pagamento.js V1.2.0

           O prazo legal deve ser apurado no servidor.

           A politica nao limita outros direitos legais.
           ================================================== */

        cancelamento: {

            habilitado:
                OPERACAO.cancelamentoHabilitado,

            solicitacaoOnline:

                OPERACAO.cancelamentoHabilitado &&

                OPERACAO.solicitacaoEstornoOnlineHabilitada,

            processamentoHabilitado:
                OPERACAO.processamentoEstornoHabilitado,

            processamentoAutomatico:
                OPERACAO.estornoAutomaticoHabilitado,

            ambiente: OPERACAO.ambiente,

            versaoApi: "1.0.0",

            endpoint:
                FUNCTIONS_URL +
                "/solicitar-estorno",

            prazoArrependimentoDias:
                OPERACAO.prazoArrependimentoDias,

            aplicarDireitoArrependimentoQuandoCabivel: true,

            calcularPrazoNoServidor: true,

            definirTermoInicialNoServidor: true,

            usarHorarioServidor: true,

            motivoObrigatorio: false,

            motivoMaximoCaracteres: 500,

            exigirConfirmacaoCliente: true,

            exigirAutorizacaoCliente: true,

            exigirValidacaoTitularidade: true,

            exigirIdempotencia: true,

            gerarProtocoloNoServidor: true,

            registrarDataSolicitacao: true,

            confirmarRecebimentoSolicitacao: true,

            preservarDataSolicitacaoOriginal: true,

            permitirSolicitacaoAposPrazo: true,

            permitirCancelamentoSemPagamento: true,

            permitirCancelamentoPagamentoPendente: true,

            bloquearAutomaticamenteAposInicioServico: false,

            suspenderExecucaoParaAnalise: true,

            permitirAtendimentoManual: true,

            manterAtendimentoSemSessao: true,

            manterAtendimentoComCobrancasSuspensas: true,

            manterConsultaComCobrancasSuspensas: true,

            notificarAdministrador: true,

            notificarCliente: true,

            exigirHistorico: true,

            exigirAuditoria: true,

            canalAtendimento:
                "https://wa.me/5569993842735",

            emailAtendimento:
                "diogoreissilva11@gmail.com",

            mensagemPolitica:

                "Nas contratações em que se aplica o direito de arrependimento, o consumidor poderá desistir no prazo legal de sete dias, sem necessidade de justificativa, com devolução integral dos valores devidos.",

            mensagemAposPrazo:

                "Entre em contato com a Casa Contábil para solicitar o cancelamento e verificar os direitos e condições aplicáveis.",

            mensagemSolicitacaoIndisponivel:

                "Caso a solicitação online esteja indisponível, utilize nosso atendimento para registrar o cancelamento."

        },


        /* ==================================================
           14. ESTORNOS E DEVOLUCOES

           CORRECAO 02.05

           A devolucao financeira deve ser executada
           pelo servidor, junto ao provedor original.
           ================================================== */

        estorno: {

            habilitado:
                OPERACAO.processamentoEstornoHabilitado,

            automatico:
                OPERACAO.estornoAutomaticoHabilitado,

            consultaHabilitada: true,

            ambiente: OPERACAO.ambiente,

            moeda: "BRL",

            provedor: "Mercado Pago",

            versaoApi: "1.0.0",

            permitirEstornoPix: true,

            permitirEstornoCartao: true,

            permitirEstornoBoleto: true,

            permitirEstornoIntegral: true,

            permitirEstornoParcial: false,

            devolverIntegralQuandoLegalmenteDevido: true,

            descontarTaxaDoConsumidorNoArrependimento: false,

            definirValorNoServidor: true,

            validarPagamentoOriginal: true,

            validarSaldoDisponivelParaDevolucao: true,

            devolverPeloProvedorOriginal: true,

            permitirValorInformadoPeloCliente: false,

            permitirDevolucaoDiretaFrontend: false,

            exigirAutorizacaoServidor: true,

            exigirAutenticacaoAdministrador: true,

            exigirPermissaoFinanceira: true,

            exigirIdempotencia: true,

            exigirControleTransacional: true,

            impedirEstornoDuplicado: true,

            preservarChaveIdempotencia: true,

            exigirConfirmacaoProvedor: true,

            confirmarSomentePeloServidor: true,

            exigirConciliacao: true,

            registrarHistorico: true,

            registrarFalhas: true,

            manterProcessamentoComCobrancasSuspensas: true,

            manterConsultaComCobrancasSuspensas: true,

            manterAtendimentoAposPrazo: true,

            intervaloConsultaMs: 5000,

            limiteConsultas: 24,

            timeoutRequisicaoMs: 15000,

            statusPermitidos: [

                "solicitado",

                "em_analise",

                "aprovado",

                "processando",

                "concluido",

                "recusado",

                "falha",

                "revisao"

            ],

            statusEmAndamento: [

                "solicitado",

                "em_analise",

                "aprovado",

                "processando",

                "falha",

                "revisao"

            ],

            statusFinais: [

                "concluido",

                "recusado"

            ]

        },


        /* ==================================================
           15. REGRAS COMERCIAIS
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
                OPERACAO.descontosHabilitados,

            permitirPagamentoPix:
                OPERACAO.pixHabilitado,

            informarPoliticaCancelamento: true

        },


        /* ==================================================
           16. PRECIFICACAO E CONTROLADORIA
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
           17. ARMAZENAMENTO

           CORRECAO 02.01

           Removido o trecho incorreto de atendimento.js.

           Restaurada a expressao condicional do carrinho.

           Preservadas as chaves anteriores.
           ================================================== */

        armazenamento: {

            carrinho:

                IS_TESTE

                    ? "cc_carrinho_v2"

                    : "cc_carrinho_producao_v2",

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

            prefixoIdempotenciaEstorno:
                "cc_estorno_v1:" +
                OPERACAO.ambiente +
                ":",

            persistirCarrinho: true,

            persistirDadosPessoais: false,

            usarSessionStoragePagamento: true,

            usarSessionStorageEstorno: true,

            usarLocalStorageToken: false,

            armazenarCredenciaisFinanceiras: false

        },


        /* ==================================================
           18. PAGINAS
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
           19. AUTENTICACAO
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

            permitirVinculoEmpresaSemValidacao: false,

            exigirAutorizacaoParaEstorno: true,

            exigirPermissaoFinanceiraAdministrador: true

        },


        /* ==================================================
           20. CONTRATACAO
           ================================================== */

        contrato: {

            aceiteObrigatorio: true,

            assinaturaAutomatica: false,

            elaboracaoManual: true,

            analiseProfissionalObrigatoria: true,

            preservarVersaoAceita: true,

            preservarValorContratado: true,

            exigirRegistroAceite: true,

            exigirIdentificacaoCliente: true,

            informarDireitoArrependimento: true,

            preservarDireitosLegaisConsumidor: true,

            registrarCancelamento: true,

            preservarHistoricoContratual: true

        },


        /* ==================================================
           21. GESTAO FINANCEIRA

           CORRECAO 02.07 E 02.09

           Preparacao dos controles administrativos.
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

            registrarRecebimentosPix: true,

            registrarEstornosSolicitados: true,

            registrarEstornosPendentes: true,

            registrarEstornosConcluidos: true,

            registrarFalhasDevolucao: true,

            registrarTaxasDevolucao: true,

            controlarSaldoDisponivel: true,

            controlarReservaDevolucoes: true,

            separarReceitasTesteProducao: true,

            impedirDuplicidadeRecebimento: true,

            impedirDuplicidadeEstorno: true,

            recorrenciaHabilitada:
                OPERACAO.recorrenciaHabilitada,

            exigirAceiteRecorrencia: true,

            permitirCobrancaSemContrato: false,

            permitirCobrancaCarrinhoAbandonado: false,

            permitirBloqueioAutomaticoCliente: false,

            preservarConsultaFinanceira: true,

            preservarDevolucoesDuranteSuspensao: true

        },


        /* ==================================================
           22. DOCUMENTOS E EMISSAO FISCAL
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

            confirmarNotaSemEmissao: false,

            revisarDocumentoFiscalAposEstorno: true,

            cancelarNotaAutomaticamente: false

        },


        /* ==================================================
           23. CARRINHOS ABANDONADOS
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
           24. SEGURANCA

           CORRECAO 02.11

           Nenhuma configuracao do navegador substitui
           as permissoes e validacoes do servidor.
           ================================================== */

        seguranca: {

            permitirPagamentoReal:
                PAGAMENTO_REAL_HABILITADO,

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

            permitirSegredoWebhookFrontend: false,

            exigirValidacaoWebhook: true,

            exigirValidacaoAmbienteFinanceiro: true,

            exigirAutorizacaoEstornoServidor: true,

            exigirValidacaoPrazoServidor: true,

            exigirValidacaoValorEstornoServidor: true,

            exigirIdempotenciaEstorno: true,

            permitirEstornoDiretoFrontend: false,

            permitirConfirmacaoEstornoPeloCliente: false,

            permitirAlteracaoValorPeloCliente: false,

            permitirCompartilhamentoSessaoEntreAmbientes: false

        },


        /* ==================================================
           25. ATENDIMENTO
           ================================================== */

        atendimento: {

            whatsappHabilitado: true,

            contatoPorEmail: true,

            atendimentoOnline: true,

            analiseDocumental: true,

            atendimentoCancelamento: true,

            atendimentoEstorno: true,

            atendimentoFinanceiro: true,

            mensagemInicial:

                "Olá! Gostaria de informações sobre os serviços da Casa Contábil.",

            mensagemCancelamento:

                "Olá! Gostaria de solicitar o cancelamento da minha contratação.",

            mensagemEstorno:

                "Olá! Gostaria de consultar a situação da devolução do meu pagamento."

        }

    };


    /* ======================================================
       26. VALIDAR TIPOS DAS CONFIGURACOES
       ====================================================== */

    const controlesBooleanos = [

        "registroHabilitado",

        "pagamentoHabilitado",

        "pagamentoRealHabilitado",

        "cobrancaAutomaticaHabilitada",

        "pixHabilitado",

        "cartaoHabilitado",

        "boletoHabilitado",

        "cancelamentoHabilitado",

        "solicitacaoEstornoOnlineHabilitada",

        "processamentoEstornoHabilitado",

        "estornoAutomaticoHabilitado",

        "suspenderNovasCobrancas",

        "cadastroClienteHabilitado",

        "portalClienteHabilitado",

        "precificacaoDinamicaHabilitada",

        "descontosHabilitados",

        "recorrenciaHabilitada",

        "emissaoFiscalHabilitada",

        "recuperacaoCarrinhoHabilitada"

    ];

    for (const controle of controlesBooleanos) {

        if (typeof OPERACAO[controle] !== "boolean") {

            throw new Error(
                "Casa Contábil: configuração operacional inválida."
            );

        }

    }


    /* ======================================================
       27. VALIDAR ENDERECOS HTTPS
       ====================================================== */

    const urls = [

        CONFIG.siteUrl,

        CONFIG.supabaseUrl,

        CONFIG.authUrl,

        CONFIG.restUrl,

        CONFIG.turnstile.scriptUrl,

        CONFIG.cancelamento.canalAtendimento,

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
       28. VALIDAR AMBIENTE FINANCEIRO
       ====================================================== */

    if (

        CONFIG.checkout.ambiente !== CONFIG.ambiente ||

        CONFIG.pagamento.ambiente !== CONFIG.ambiente ||

        CONFIG.cancelamento.ambiente !== CONFIG.ambiente ||

        CONFIG.estorno.ambiente !== CONFIG.ambiente ||

        CONFIG.homologacao === CONFIG.producao

    ) {

        throw new Error(
            "Casa Contábil: ambientes operacionais inconsistentes."
        );

    }


    if (
        IS_TESTE &&
        OPERACAO.pagamentoRealHabilitado
    ) {

        throw new Error(
            "Casa Contábil: pagamento real incompatível com homologação."
        );

    }


    if (

        IS_PRODUCAO &&

        OPERACAO.pagamentoHabilitado &&

        !OPERACAO.pagamentoRealHabilitado

    ) {

        throw new Error(
            "Casa Contábil: configuração financeira de produção inconsistente."
        );

    }


    if (

        OPERACAO.pagamentoRealHabilitado &&

        !OPERACAO.pagamentoHabilitado

    ) {

        throw new Error(
            "Casa Contábil: módulo financeiro indisponível."
        );

    }


    if (

        OPERACAO.cobrancaAutomaticaHabilitada &&

        !OPERACAO.pagamentoHabilitado

    ) {

        throw new Error(
            "Casa Contábil: cobrança automática inconsistente."
        );

    }


    /* ======================================================
       29. VALIDAR MODALIDADES DE PAGAMENTO
       ====================================================== */

    const metodosAtivos =
        CONFIG.pagamento.metodos.filter(
            metodo => metodo.ativo === true
        );

    if (

        NOVAS_COBRANCAS_HABILITADAS &&

        metodosAtivos.length === 0

    ) {

        throw new Error(
            "Casa Contábil: nenhuma modalidade financeira habilitada."
        );

    }


    if (

        NOVAS_COBRANCAS_HABILITADAS &&

        !metodosAtivos.some(

            metodo =>
                metodo.id ===
                CONFIG.pagamento.metodoPreferencial

        )

    ) {

        throw new Error(
            "Casa Contábil: modalidade preferencial indisponível."
        );

    }


    /* ======================================================
       30. VALIDAR CANCELAMENTO E ESTORNO

       CORRECAO 02.10

       Compatibilidade com pagamento.js V1.2.0.
       ====================================================== */

    if (

        !Number.isInteger(
            CONFIG.cancelamento.prazoArrependimentoDias
        ) ||

        CONFIG.cancelamento.prazoArrependimentoDias < 7

    ) {

        throw new Error(
            "Casa Contábil: prazo de arrependimento inválido."
        );

    }


    if (

        OPERACAO.solicitacaoEstornoOnlineHabilitada &&

        !OPERACAO.cancelamentoHabilitado

    ) {

        throw new Error(
            "Casa Contábil: configuração de cancelamento inconsistente."
        );

    }


    if (

        OPERACAO.estornoAutomaticoHabilitado &&

        !OPERACAO.processamentoEstornoHabilitado

    ) {

        throw new Error(
            "Casa Contábil: processamento de estorno indisponível."
        );

    }


    if (

        CONFIG.cancelamento.versaoApi !== "1.0.0" ||

        CONFIG.pagamento.versaoApiConsulta !== "1.2.0" ||

        CONFIG.cancelamento.endpoint !==
            CONFIG.endpoints.solicitarEstorno

    ) {

        throw new Error(
            "Casa Contábil: integração de estorno incompatível."
        );

    }


    const endpointEstorno =
        new URL(CONFIG.endpoints.solicitarEstorno);

    if (

        endpointEstorno.origin !==
            new URL(CONFIG.supabaseUrl).origin ||

        endpointEstorno.pathname !==
            "/functions/v1/solicitar-estorno" ||

        endpointEstorno.search ||

        endpointEstorno.hash

    ) {

        throw new Error(
            "Casa Contábil: endpoint de estorno inválido."
        );

    }


    /* ======================================================
       31. VALIDAR SEGURANCA FINANCEIRA
       ====================================================== */

    if (

        CONFIG.pagamento.confirmarSomentePeloServidor
            !== true ||

        CONFIG.seguranca.validarValoresNoServidor
            !== true ||

        CONFIG.seguranca.exigirAutorizacaoFinanceiraServidor
            !== true ||

        CONFIG.seguranca.confiarEmStatusDaUrl
            !== false ||

        CONFIG.estorno.definirValorNoServidor
            !== true ||

        CONFIG.estorno.exigirIdempotencia
            !== true ||

        CONFIG.estorno.confirmarSomentePeloServidor
            !== true ||

        CONFIG.estorno.permitirDevolucaoDiretaFrontend
            !== false ||

        CONFIG.cancelamento.calcularPrazoNoServidor
            !== true ||

        CONFIG.cancelamento.motivoObrigatorio
            !== false

    ) {

        throw new Error(
            "Casa Contábil: validação financeira insegura."
        );

    }


    /* ======================================================
       32. VALIDAR PARAMETROS DE CONSULTA
       ====================================================== */

    if (

        CONFIG.pagamento.consultaPublicaHabilitada
            !== true ||

        !Number.isInteger(
            CONFIG.pagamento.intervaloConsultaMs
        ) ||

        CONFIG.pagamento.intervaloConsultaMs < 5000 ||

        CONFIG.pagamento.intervaloConsultaMs > 60000 ||

        !Number.isInteger(
            CONFIG.pagamento.limiteConsultas
        ) ||

        CONFIG.pagamento.limiteConsultas < 1 ||

        CONFIG.pagamento.limiteConsultas > 24 ||

        !Number.isInteger(
            CONFIG.pagamento.timeoutRequisicaoMs
        ) ||

        CONFIG.pagamento.timeoutRequisicaoMs < 1000 ||

        CONFIG.pagamento.timeoutRequisicaoMs > 30000 ||

        CONFIG.pagamento.tamanhoToken !== 64

    ) {

        throw new Error(
            "Casa Contábil: parâmetros de consulta inválidos."
        );

    }


    /* ======================================================
       33. VALIDAR ARMAZENAMENTO
       ====================================================== */

    const chavesArmazenamento = [

        CONFIG.armazenamento.carrinho,

        CONFIG.armazenamento.carrinhoMetadados,

        CONFIG.armazenamento.sessaoPagamento,

        CONFIG.armazenamento.sessaoAdministrador,

        CONFIG.armazenamento.sessaoCliente

    ];

    for (const chave of chavesArmazenamento) {

        if (

            typeof chave !== "string" ||

            chave.trim().length === 0

        ) {

            throw new Error(
                "Casa Contábil: chave de armazenamento inválida."
            );

        }

    }

    if (

        new Set(chavesArmazenamento).size !==
        chavesArmazenamento.length

    ) {

        throw new Error(
            "Casa Contábil: chaves de armazenamento duplicadas."
        );

    }


    /* ======================================================
       34. VALIDAR TURNSTILE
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
       35. CONGELAR CONFIGURACOES

       Protecao contra alteracoes acidentais.

       Object.freeze nao constitui uma barreira
       de seguranca financeira.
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
       36. DISPONIBILIZAR CONFIGURACAO
       ====================================================== */

    window.CC_CONFIG = congelar(CONFIG);

})();


/* ==========================================================
   CASA CONTABIL
   FIM DO ARQUIVO CONFIG.JS

   VERSAO COMPATIBILIDADE: 2.4.0
   VERSAO ARQUITETURA: 3.4.0

   CORRECOES:

   02.01 - Armazenamento corrigido.
   02.02 - Pix como modalidade preferencial.
   02.03 - Cartao e boleto configuraveis.
   02.04 - Direito de arrependimento.
   02.05 - Configuracao de estorno.
   02.06 - Endpoint solicitar-estorno.
   02.07 - Cancelamento independente de novas cobrancas.
   02.08 - Suspensao emergencial.
   02.09 - Preservacao de consultas financeiras.
   02.10 - Integracao pagamento.js V1.2.0.
   02.11 - Validacoes de seguranca.
   02.12 - Arquitetura V3.4.0.

   PENDENCIAS BACKEND:

   - Criacao de cobranca Pix.
   - Autorizacao de pagamentos reais.
   - Registro de cancelamentos.
   - Processamento de devolucoes.
   - Confirmacao de estornos.
   - Conciliacao financeira.
   - Controle administrativo.
   - Isolamento efetivo dos ambientes.

   NUNCA INSERIR:

   - TURNSTILE_SECRET_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - CC_TEST_SECRET
   - MERCADO PAGO ACCESS TOKEN
   - SEGREDO DO WEBHOOK
   - SENHAS
   - TOKENS INDIVIDUAIS DOS CLIENTES

   ========================================================== */
