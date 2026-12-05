
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: config.js

   ARQUITETURA: 3.0.0
   COMPATIBILIDADE: 2.4.0

   CONFIGURACOES CENTRALIZADAS
   COMERCIAL | FINANCEIRO | FISCAL | ADMINISTRATIVO

   IMPORTANTE:
   Este arquivo contem somente configuracoes publicas.
   Nenhuma permissao financeira e concedida pelo frontend.
   ========================================================== */

(function () {

    "use strict";

    /* ======================================================
       01. IDENTIFICACAO DA APLICACAO
       ====================================================== */

    const SITE_URL =
        "https://devdrs.github.io/casa.contabil-testes/";

    const SUPABASE_URL =
        "https://fxpvnvhwmlmazxqbcgyj.supabase.co";

    const SUPABASE_PUBLIC_KEY =
        "sb_publishable_XDw3LhtIM9X8N9sRiDsoEA_mSwv0nzm";

    const FUNCTIONS_URL =
        SUPABASE_URL + "/functions/v1";

    const AMBIENTE = "teste";

    const VERSAO_COMPATIBILIDADE = "2.4.0";

    const VERSAO_ARQUITETURA = "3.0.0";

    /* ======================================================
       02. CONFIGURACOES PRINCIPAIS
       ====================================================== */

    const CONFIG = {

        versao: VERSAO_COMPATIBILIDADE,

        versaoArquitetura: VERSAO_ARQUITETURA,

        ambiente: AMBIENTE,

        homologacao: AMBIENTE === "teste",

        producao: AMBIENTE === "producao",

        siteUrl: SITE_URL,

        supabaseUrl: SUPABASE_URL,

        supabasePublicKey: SUPABASE_PUBLIC_KEY,

        aplicacao: {

            nome: "Casa Contábil",

            identificador: "casa-contabil",

            idioma: "pt-BR",

            moeda: "BRL",

            fusoHorario: "America/Porto_Velho",

            versaoArquitetura: VERSAO_ARQUITETURA,

            ambienteControladoPeloServidor: true,

            autorizacoesControladasPeloServidor: true

        },

        /* ==================================================
           03. IDENTIDADE DO ESCRITORIO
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
                "https://www.instagram.com/casa.contabil/",

            dadosFiscais: {

                cnpj: null,

                inscricaoMunicipal: null,

                razaoSocial: null,

                regimeTributario: null,

                codigoMunicipioIBGE: "1100122",

                dadosValidados: false,

                origem:
                    "cadastro_administrativo_servidor"

            }

        },

        /* ==================================================
           04. IDENTIDADE VISUAL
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
           05. ENDPOINTS EXISTENTES

           Preservar os nomes reais das Edge Functions.
           ================================================== */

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

        /* ==================================================
           06. CONTRATOS DE INTEGRACAO

           Endpoints ainda nao implementados ficam nulos.

           Nunca enviar requisicoes para um endpoint nulo.
           ================================================== */

        integracoes: {

            controleOperacional: {

                endpoint: null,

                disponivel: false,

                versaoApi: null,

                exigirAutenticacao: true

            },

            catalogoOficial: {

                endpoint: null,

                disponivel: false,

                validarPrecoNoServidor: true,

                validarEscopoNoServidor: true

            },

            autenticacao: {

                provedor: "supabase-auth",

                disponivel: false,

                cadastroPublico: false

            },

            administracao: {

                endpoint:
                    FUNCTIONS_URL +
                    "/bright-function",

                versaoApi: "1.0.0",

                disponivel: true,

                exigirAutenticacao: true,

                ambiente: "teste",

                somenteLeitura: true

            },

            cliente: {

                endpoint: null,

                disponivel: false,

                exigirAutenticacao: true

            },

            financeiro: {

                endpoint: null,

                disponivel: false,

                exigirAutenticacao: true

            },

            fiscal: {

                endpoint: null,

                disponivel: false,

                exigirAutenticacao: true

            },

            documentos: {

                endpoint: null,

                disponivel: false,

                exigirAutenticacao: true

            },

            carrinhos: {

                endpoint: null,

                disponivel: false

            },

            notificacoes: {

                endpoint: null,

                disponivel: false

            },

            contratos: {

                endpoint: null,

                disponivel: false

            }

        },

        /* ==================================================
           07. CHECKOUT E CONTRATACAO
           ================================================== */

        checkout: {

            registroHabilitado: true,

            ambiente: AMBIENTE,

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

            persistirDadosPessoais: false,

            permitirCarrinhoMisto: true,

            exibirChecklistDocumental: false,

            solicitarDocumentosAposRegistro: true,

            exigirValidacaoComercial: true,

            exigirValidacaoDePreco: true,

            exigirValidacaoDeEscopo: true,

            permitirRevisaoDosDados: true,

            permitirCorrecaoAntesDoAceite: true,

            exigirContaNaVersaoAtual: false,

            arquiteturaAutenticada: {

                implementada: false,

                exigirContaParaContratacao: true,

                exigirEmailConfirmado: true,

                vincularPedidoAoUsuario: true,

                vincularPedidoAoCliente: true,

                validarRepresentacaoEmpresarial: true,

                recuperarPedidoPendente: true,

                preservarIdempotenciaAposRecarga: true,

                permitirRetomarPagamento: true

            },

            etapas: [

                {
                    id: "identificacao",
                    nome: "Identificação"
                },

                {
                    id: "proposta",
                    nome: "Proposta comercial"
                },

                {
                    id: "contrato",
                    nome: "Contrato"
                },

                {
                    id: "pagamento",
                    nome: "Pagamento"
                },

                {
                    id: "confirmacao",
                    nome: "Confirmação"
                }

            ]

        },

        /* ==================================================
           08. CATALOGO E PRECIFICACAO
           ================================================== */

        comercial: {

            moeda: "BRL",

            unidadeMonetaria: "centavos",

            limiteServicos: 28,

            quantidadePorServico: 1,

            servicosPorPagina: 4,

            salvarCarrinhoAutomaticamente: true,

            precosDoNavegadorSaoEstimativas: true,

            precosDefinitivosNoServidor: true,

            exigirEscopoValidado: true,

            exigirHabilitacaoProfissional: true,

            incluirTaxasPublicasAutomaticamente: false,

            modalidades: [

                "gratuito",

                "fixo",

                "variavel",

                "sessao",

                "diagnostico",

                "mensal",

                "orcamento"

            ],

            regras: {

                gratuito: {

                    exigirPagamento: false,

                    exigirRegistro: true

                },

                fixo: {

                    candidatoPagamentoDireto: true,

                    exigirEscopoValidado: true

                },

                sessao: {

                    candidatoPagamentoDireto: true,

                    exigirEscopoValidado: true

                },

                variavel: {

                    exigirAnalise: true,

                    exigirOrcamento: true

                },

                diagnostico: {

                    exigirAnalise: true,

                    execucaoOrcadaSeparadamente: true

                },

                mensal: {

                    exigirContrato: true,

                    exigirAprovacao: true,

                    gerarCobrancaPorCompetencia: true

                },

                orcamento: {

                    exigirAnalise: true,

                    exigirAprovacao: true

                }

            }

        },

        /* ==================================================
           09. CLOUDFLARE TURNSTILE

           Somente a chave publica pode ficar aqui.
           ================================================== */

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

        /* ==================================================
           10. AUTENTICACAO E CADASTRO
           ================================================== */

        autenticacao: {

            provedor: "supabase-auth",

            habilitada: false,

            exigirEmailConfirmado: true,

            exigirMfaAdministradores: true,

            exigirReautenticacaoOperacoesSensiveis: true,

            permitirCadastroPublico: false,

            permitirRecuperacaoSenha: false,

            permitirLoginCompartilhado: true,

            determinarPerfilNoServidor: true,

            impedirAutoatribuicaoDePermissoes: true,

            verificarSessaoNoServidor: true,

            timeoutRequisicaoMs: 15000,

            armazenamentoSessao: "sessionStorage",

            chaveSessaoCliente:
                "cc_cliente_sessao_teste_v1",

            chaveSessaoAdministrativa:
                "cc_admin_sessao_teste_v1",

            perfisPrevistos: [

                "administrador",

                "financeiro",

                "comercial",

                "operacional",

                "cliente"

            ],

            cadastro: {

                validarNome: true,

                validarEmail: true,

                validarWhatsApp: true,

                validarCPFQuandoNecessario: true,

                validarCNPJQuandoNecessario: true,

                aceitarCNPJAlfanumericoQuandoAplicavel: true,

                verificarRepresentacaoLegal: true,

                impedirDuplicidadeNoServidor: true,

                coletarSomenteDadosNecessarios: true,

                registrarVersaoAvisoPrivacidade: true

            }

        },

        /* ==================================================
           11. PAGAMENTOS

           Campos antigos preservados por compatibilidade.

           A autorizacao real depende do backend.
           ================================================== */

        pagamento: {

            provedor: "Mercado Pago",

            moeda: "BRL",

            ambiente: AMBIENTE,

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

            ],

            arquiteturaFinanceira: {

                implementada: false,

                modalidade: "checkout_pro",

                autorizacao: "servidor",

                exigirUsuarioAutenticado: true,

                exigirTitularidadeDaCobranca: true,

                exigirValorValidadoNoServidor: true,

                exigirEscopoValidado: true,

                exigirContratoQuandoAplicavel: true,

                exigirIdempotencia: true,

                exigirReferenciaExternaUnica: true,

                impedirCobrancaDuplicada: true,

                permitirRetomarCobrancaExistente: true,

                permitirNovaTentativaControlada: true,

                permitirEstornoParcial: true,

                permitirEstornoIntegral: true,

                controlarContestacoes: true,

                controlarTaxasDoProvedor: true,

                controlarValorLiquido: true,

                confirmarPorWebhookOuConciliacao: true,

                validarAssinaturaWebhookNoServidor: true,

                validarContaRecebedoraNoServidor: true,

                validarMoedaNoServidor: true,

                validarValorNoServidor: true,

                validarReferenciaNoServidor: true,

                separarTesteDeProducao: true,

                coletarDadosCartaoNoSite: false,

                armazenarDadosCartaoNoSite: false

            },

            redirecionamento: {

                exigirHTTPS: true,

                dominiosPermitidos: [

                    "www.mercadopago.com.br",

                    "mercadopago.com.br"

                ],

                caminhosPermitidos: [

                    "/checkout/v1/redirect"

                ],

                exigirPreferenciaValida: true,

                confiarEmParametrosDeRetorno: false

            }

        },

        /* ==================================================
           12. CONTROLE FINANCEIRO CENTRALIZADO

           Estado inicial fechado.

           A futura API retornara as capacidades
           autorizadas para o usuario e para o pedido.

           Estas configuracoes nao concedem permissoes.
           ================================================== */

        controleFinanceiro: {

            implementado: false,

            origemDaAutorizacao: "servidor",

            estadoInicial: "bloqueado",

            negarNaAusenciaDeResposta: true,

            negarRespostaInvalida: true,

            negarAutorizacaoExpirada: true,

            negarAmbienteDivergente: true,

            permitirCriacaoDeCobranca: false,

            permitirPagamentoReal: false,

            permitirPagamentoTestePublico: false,

            permitirCobrancaRecorrente: false,

            permitirEstornoPublico: false,

            permitirConciliacaoAutomatica: false,

            capacidadesPrevistas: [

                "registrar_solicitacao",

                "consultar_pedido",

                "criar_cobranca",

                "retomar_cobranca",

                "consultar_pagamento",

                "solicitar_cancelamento",

                "solicitar_reembolso",

                "consultar_recibo",

                "consultar_nota_fiscal",

                "consultar_honorarios"

            ]

        },

        /* ==================================================
           13. HONORARIOS E RECORRENCIA
           ================================================== */

        honorarios: {

            implementado: false,

            moeda: "BRL",

            exigirContratoAtivo: true,

            exigirValorContratado: true,

            exigirDataVencimento: true,

            controlarCompetencia: true,

            impedirDuplicidadePorCompetencia: true,

            permitirPagamentoAvulso: true,

            permitirPagamentoAntecipado: true,

            permitirRenegociacao: true,

            permitirDescontoAutorizado: true,

            gerarCobrancasAutomaticamente: false,

            debitoAutomaticoHabilitado: false,

            exigirAutorizacaoEspecificaDebito: true,

            jurosAutomaticosHabilitados: false,

            multaAutomaticaHabilitada: false,

            aplicarEncargosConformeContrato: true,

            registrarHistoricoDeAlteracoes: true,

            reajuste: {

                automatico: false,

                exigirPrevisaoContratual: true,

                registrarValorAnterior: true,

                registrarNovoValor: true,

                comunicarCliente: true

            }

        },

        /* ==================================================
           14. DOCUMENTACAO FISCAL

           NFS-e e recibo sao documentos distintos.
           O pagamento nao determina sozinho a emissao.
           ================================================== */

        fiscal: {

            implementado: false,

            tipoDocumentoPrincipal: "NFSE",

            emissaoAutomaticaHabilitada: false,

            permitirRegistroDeEmissaoExterna: true,

            provedor: null,

            ambienteFiscal: null,

            exigirCadastroFiscalValidado: true,

            exigirRegimeTributarioValidado: true,

            exigirCodigoServicoValidado: true,

            exigirMunicipioIncidenciaValidado: true,

            exigirAnaliseDeRetencoes: true,

            exigirCompetenciaFiscal: true,

            exigirConfirmacaoDoEmissor: true,

            emitirSomenteComFatoGeradorValidado: true,

            impedirDuplicidadeDeEmissao: true,

            controlarCancelamento: true,

            controlarSubstituicao: true,

            controlarFalhaDeEmissao: true,

            disponibilizarPDFQuandoExistente: true,

            disponibilizarXMLQuandoExistente: true,

            disponibilizarCodigoVerificacao: true,

            portalNacional:
                "https://www.gov.br/nfse/pt-br",

            portalMunicipal:
                "https://nfse.ji-parana.ro.gov.br/issweb/home",

            statusPrevistos: [

                "nao_aplicavel",

                "aguardando_analise",

                "pendente_emissao",

                "processando",

                "emitida",

                "erro_emissao",

                "cancelamento_pendente",

                "cancelada",

                "substituida"

            ]

        },

        /* ==================================================
           15. RECIBOS E COMPROVANTES
           ================================================== */

        recibos: {

            implementado: false,

            emissaoAutomatica: false,

            exigirPagamentoConfirmado: true,

            exigirIdentificacaoDoCredor: true,

            exigirIdentificacaoDoPagador: true,

            exigirIdentificacaoDaObrigacao: true,

            exigirValorRecebido: true,

            exigirDataRecebimento: true,

            exigirIdentificadorUnico: true,

            permitirQuitacaoParcial: true,

            controlarEstornos: true,

            registrarHistorico: true,

            disponibilizarPDF: true,

            disponibilizarNaAreaCliente: true,

            substituirNotaFiscal: false

        },

        /* ==================================================
           16. CONTRATOS E PROPOSTAS
           ================================================== */

        contrato: {

            aceiteObrigatorio: true,

            assinaturaAutomatica: false,

            elaboracaoManual: true,

            analiseProfissionalObrigatoria: true,

            exigirEscopoDefinido: true,

            exigirResponsabilidadesDefinidas: true,

            exigirHonorariosDefinidos: true,

            exigirCondicoesPagamento: true,

            exigirPrazosDefinidos: true,

            exigirCondicoesCancelamento: true,

            exigirVersaoDoDocumento: true,

            registrarAceiteNoServidor: true,

            preservarDocumentoAceito: true,

            permitirDownloadPeloCliente: true,

            impedirAlteracaoRetroativaDoAceite: true,

            exigirNovaAceitacaoQuandoNecessario: true

        },

        /* ==================================================
           17. AREA DO CLIENTE

           Recursos previstos para a futura implementacao.
           ================================================== */

        areaCliente: {

            implementada: false,

            exigirAutenticacao: true,

            exigirTitularidade: true,

            permitirMultiplasEmpresas: true,

            modulos: [

                "painel",

                "meus_dados",

                "minhas_empresas",

                "solicitacoes",

                "propostas",

                "contratos",

                "servicos",

                "honorarios",

                "pagamentos",

                "recibos",

                "notas_fiscais",

                "documentos",

                "negociacoes",

                "cancelamentos",

                "atendimento",

                "privacidade"

            ],

            documentosFinanceiros: {

                exigirAutenticacao: true,

                exigirTitularidade: true,

                permitirDownload: true,

                usarLinksTemporarios: true,

                disponibilizarSomenteDocumentosValidos: true

            }

        },

        /* ==================================================
           18. ADMINISTRACAO
           ================================================== */

        administracao: {

            exigirAutenticacao: true,

            exigirPermissaoNoServidor: true,

            exigirMfaParaOperacoesSensiveis: true,

            registrarAuditoria: true,

            tamanhoPagina: 50,

            modulosPrevistos: [

                "dashboard",

                "usuarios",

                "clientes",

                "empresas",

                "solicitacoes",

                "orcamentos",

                "contratos",

                "ordens_servico",

                "financeiro",

                "contas_receber",

                "contas_pagar",

                "honorarios",

                "conciliacao",

                "estornos",

                "inadimplencia",

                "documentos_fiscais",

                "recibos",

                "carrinhos_abandonados",

                "leads",

                "notificacoes",

                "pos_venda",

                "relatorios",

                "auditoria",

                "configuracoes"

            ]

        },

        /* ==================================================
           19. CARRINHOS ABANDONADOS

           Um carrinho nao constitui uma divida.

           Prazos propostos para configuracao futura.
           ================================================== */

        recuperacaoCarrinho: {

            implementada: false,

            habilitada: false,

            salvarCarrinhoNoServidor: false,

            vincularAoUsuarioQuandoAutenticado: true,

            exigirBaseLegalParaContato: true,

            respeitarPreferenciasDeComunicacao: true,

            permitirDescadastramento: true,

            considerarCarrinhoAbandonadoAposMinutos: 60,

            lembretesPropostosHoras: [

                1,

                24,

                72

            ],

            limiteLembretes: 3,

            interromperAposContratacao: true,

            interromperAposRecusaDeContato: true,

            gerarDividaPorAbandono: false,

            registrarHistoricoDeComunicacoes: true

        },

        /* ==================================================
           20. COBRANCAS E INADIMPLENCIA

           Politica proposta, ainda nao executada.
           ================================================== */

        cobranca: {

            implementada: false,

            automacaoHabilitada: false,

            exigirObrigacaoFinanceiraValida: true,

            exigirContratoQuandoAplicavel: true,

            verificarPagamentoAntesDeEnviar: true,

            interromperAposQuitacao: true,

            interromperAposCancelamento: true,

            suspenderQuandoEmContestacao: true,

            respeitarAcordoFinanceiro: true,

            impedirCobrancaConstrangedora: true,

            registrarHistorico: true,

            lembretesPropostosDias: [

                -5,

                0,

                3,

                10,

                30

            ],

            inadimplencia: {

                notificarAposHonorariosVencidos: 2,

                revisarAposHonorariosVencidos: 3,

                bloqueioAutomaticoHabilitado: false,

                exigirRevisaoHumana: true,

                exigirPrevisaoContratual: true,

                preservarAcessoFinanceiro: true,

                preservarAcessoAosDocumentos: true,

                preservarAcessoAoContrato: true,

                preservarCanalDeAtendimento: true,

                permitirNegociacao: true

            }

        },

        /* ==================================================
           21. NOTIFICACOES
           ================================================== */

        notificacoes: {

            implementadas: false,

            automacaoHabilitada: false,

            usarFilaNoServidor: true,

            impedirEnviosDuplicados: true,

            registrarTentativas: true,

            registrarFalhas: true,

            respeitarPreferencias: true,

            canais: {

                painel: true,

                email: false,

                whatsapp: false

            },

            eventosPrevistos: [

                "cadastro_confirmado",

                "solicitacao_registrada",

                "proposta_aprovada",

                "contrato_aceito",

                "cobranca_criada",

                "pagamento_confirmado",

                "pagamento_recusado",

                "pagamento_estornado",

                "pagamento_contestado",

                "nota_fiscal_emitida",

                "falha_emissao_fiscal",

                "documento_solicitado",

                "documento_recebido",

                "honorario_a_vencer",

                "honorario_vencido",

                "acordo_aprovado",

                "servico_concluido",

                "carrinho_abandonado"

            ]

        },

        /* ==================================================
           22. DOCUMENTOS
           ================================================== */

        documentos: {

            implementado: false,

            exigirAutenticacao: true,

            exigirTitularidade: true,

            armazenamentoPrivado: true,

            permitirBucketPublico: false,

            usarLinksTemporarios: true,

            validadeLinkDownloadSegundos: 300,

            validarTipoNoServidor: true,

            validarTamanhoNoServidor: true,

            verificarConteudoDoArquivo: true,

            registrarUpload: true,

            registrarDownloadQuandoNecessario: true,

            permitirRevogacaoDeAcesso: true,

            gerarChecklistNoServidor: true,

            solicitarDocumentosDuranteCheckout: false,

            tiposPermitidosPropostos: [

                "application/pdf",

                "image/jpeg",

                "image/png"

            ],

            limiteArquivoPropostoBytes:

                10 * 1024 * 1024

        },

        /* ==================================================
           23. ARMAZENAMENTO

           Mantem as chaves originais.
           ================================================== */

        armazenamento: {

            carrinho: "cc_carrinho_v2",

            sessaoPagamento:
                "cc_pagamento_sessao_v1",

            persistirCarrinho: true,

            persistirDadosPessoais: false,

            usarSessionStoragePagamento: true,

            usarLocalStorageToken: false,

            persistirDadosCartao: false,

            persistirCredenciaisAdministrativas: false,

            persistirDocumentosPessoais: false

        },

        /* ==================================================
           24. PAGINAS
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

            cliente:
                SITE_URL + "cliente.html",

            admin:
                SITE_URL + "admin.html",

            documentos:
                SITE_URL + "documentos.html",

            recuperarSenha:
                SITE_URL + "recuperar-senha.html"

        },

        /* ==================================================
           25. SEGURANCA
           ================================================== */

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

            validarCaptchaNoServidor: true,

            exigirRLS: true,

            exigirControleDeTitularidade: true,

            exigirMenorPrivilegio: true,

            exigirValidacaoDeEntrada: true,

            exigirIdempotenciaFinanceira: true,

            exigirAuditoriaFinanceira: true,

            exigirLimiteDeRequisicoes: true,

            exigirSeparacaoDeAmbientes: true,

            exigirValidacaoDeWebhook: true,

            exigirProtecaoContraDuplicidade: true,

            exigirValidacaoDeRedirecionamento: true,

            confiarEmPermissaoDoNavegador: false,

            confiarEmPrecoDoNavegador: false,

            confiarEmPerfilDoNavegador: false

        },

        /* ==================================================
           26. PRIVACIDADE E LGPD
           ================================================== */

        privacidade: {

            minimizarColetaDeDados: true,

            registrarFinalidadeDoTratamento: true,

            registrarBaseLegalQuandoAplicavel: true,

            respeitarDireitosDoTitular: true,

            separarComunicacaoComercialDeContratual: true,

            permitirRevogacaoDeConsentimento: true,

            exigirPoliticaDeRetencao: true,

            preservarObrigacoesLegaisDeGuarda: true,

            permitirSolicitacaoDeAcesso: true,

            permitirSolicitacaoDeCorrecao: true,

            permitirSolicitacaoDeExclusao: true,

            permitirRevisaoDeDecisaoAutomatizada: true,

            registrarIncidentesDeSeguranca: true,

            enviarDadosSensiveisEmNotificacoes: false

        },

        /* ==================================================
           27. ATENDIMENTO
           ================================================== */

        atendimento: {

            whatsappHabilitado: true,

            contatoPorEmail: true,

            atendimentoOnline: true,

            analiseDocumental: true,

            mensagemInicial:
                "Olá! Gostaria de informações sobre os serviços da Casa Contábil.",

            enviarDadosPessoaisNaUrlWhatsApp: false,

            enviarDocumentosNaUrlWhatsApp: false

        }

    };

    /* ======================================================
       28. CONGELAMENTO RECURSIVO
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
       29. VALIDACAO DAS URLS
       ====================================================== */

    function validarHTTPS(endereco) {

        if (typeof endereco !== "string") {

            throw new Error(
                "Casa Contábil: endereço inválido."
            );

        }

        const url = new URL(endereco);

        if (

            url.protocol !== "https:" ||

            url.username !== "" ||

            url.password !== ""

        ) {

            throw new Error(
                "Casa Contábil: configuração HTTPS inválida."
            );

        }

        return url;

    }

    const urls = [

        CONFIG.siteUrl,

        CONFIG.supabaseUrl,

        CONFIG.turnstile.scriptUrl,

        ...Object.values(CONFIG.endpoints),

        ...Object.values(CONFIG.paginas)

    ];

    for (const endereco of urls) {

        validarHTTPS(endereco);

    }

    const origemSupabase =
        new URL(SUPABASE_URL).origin;

    for (

        const endereco of

        Object.values(CONFIG.endpoints)

    ) {

        const url = validarHTTPS(endereco);

        if (url.origin !== origemSupabase) {

            throw new Error(
                "Casa Contábil: endpoint não autorizado."
            );

        }

    }

    for (

        const integracao of

        Object.values(CONFIG.integracoes)

    ) {

        if (integracao.endpoint == null) {

            continue;

        }

        const url =
            validarHTTPS(integracao.endpoint);

        if (url.origin !== origemSupabase) {

            throw new Error(
                "Casa Contábil: integração inválida."
            );

        }

    }

    /* ======================================================
       30. VALIDACAO DA CHAVE PUBLICA
       ====================================================== */

    if (

        !/^sb_publishable_[A-Za-z0-9_-]+$/.test(

            CONFIG.supabasePublicKey

        )

    ) {

        throw new Error(
            "Casa Contábil: chave pública inválida."
        );

    }

    /* ======================================================
       31. VALIDACAO DO AMBIENTE

       Trava de compatibilidade com o backend atual.

       A migracao para producao sera feita somente
       apos a implementacao das APIs financeiras.
       ====================================================== */

    if (

        CONFIG.ambiente !== "teste" ||

        CONFIG.homologacao !== true ||

        CONFIG.producao !== false ||

        CONFIG.pagamento.ambiente !== "teste" ||

        CONFIG.pagamento.habilitado !== false ||

        CONFIG.pagamento.producaoHabilitada !== false ||

        CONFIG.seguranca.permitirPagamentoReal !== false ||

        CONFIG.checkout.permitirCobrancaAutomatica !== false ||

        CONFIG.controleFinanceiro.permitirPagamentoReal !== false

    ) {

        throw new Error(
            "Casa Contábil: ambiente financeiro incompatível."
        );

    }

    /* ======================================================
       32. VALIDACAO DO TURNSTILE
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
       33. VALIDACAO DAS CONFIGURACOES CRITICAS
       ====================================================== */

    if (

        CONFIG.checkout.limiteServicos !==

            CONFIG.comercial.limiteServicos ||

        CONFIG.comercial.quantidadePorServico !== 1 ||

        CONFIG.pagamento.moeda !== "BRL" ||

        CONFIG.seguranca.validarValoresNoServidor !== true ||

        CONFIG.pagamento.confirmarSomentePeloServidor !== true ||

        CONFIG.armazenamento.usarLocalStorageToken !== false ||

        CONFIG.documentos.armazenamentoPrivado !== true

    ) {

        throw new Error(
            "Casa Contábil: configuração crítica inválida."
        );

    }

    /* ======================================================
       34. COMPATIBILIDADE COM O HEADER

       Alias para os scripts de navegacao.
       ====================================================== */

    CONFIG.storage = {

        carrinho:
            CONFIG.armazenamento.carrinho

    };

    /* ======================================================
       35. DISPONIBILIZACAO GLOBAL
       ====================================================== */

    const configuracaoFinal =
        congelar(CONFIG);

    window.CC_CONFIG =
        configuracaoFinal;

})();

/* ==========================================================
   FIM DO CONFIG.JS

   ARQUITETURA: 3.0.0
   COMPATIBILIDADE: 2.4.0

   NUNCA INSERIR NESTE ARQUIVO:

   - SUPABASE_SERVICE_ROLE_KEY
   - SUPABASE_SECRET_KEY
   - TURNSTILE_SECRET_KEY
   - CC_TEST_SECRET
   - MERCADO PAGO ACCESS TOKEN
   - SEGREDO DO WEBHOOK
   - SENHAS ADMINISTRATIVAS
   - TOKENS INDIVIDUAIS
   - CERTIFICADOS DIGITAIS
   - SENHAS DE CERTIFICADOS

   ========================================================== */
