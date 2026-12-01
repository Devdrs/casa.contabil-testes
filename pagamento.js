
/* ==================================================
   CASA CONTABIL
   GERENCIADOR DE CONSULTA FINANCEIRA
   ARQUIVO: pagamento.js
   VERSAO: 1.0.0
   AMBIENTE: HOMOLOGACAO

   DEPENDENCIAS:
   config.js - v2.3.0
   pagamento.html - v1.0.0
   smooth-api - v1.2.0
   ================================================== */

(function () {

    "use strict";

    const CONFIG = window.CC_CONFIG;

    const VERSAO = "1.0.0";

    const UUID_REGEX =
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

    const TOKEN_REGEX =
        /^[a-f0-9]{64}$/;

    // ==============================================
    // 01. ESTADO DA APLICACAO
    // ==============================================

    const estado = {

        sessao: null,

        resultado: null,

        consultando: false,

        consultas: 0,

        temporizador: null,

        controlador: null,

        encerrado: false,

        suspenso: false

    };

    const elementos = {};

    const ids = [

        "aviso-ambiente",
        "pagamento-card",
        "carregamento",
        "carregamento-texto",
        "status-titulo",
        "status-mensagem",
        "pagamento-valor",
        "dados-pagamento",
        "pagamento-protocolo",
        "pagamento-status",
        "pagamento-metodo",
        "pagamento-data",
        "pagamento-provedor",
        "pagamento-ambiente",
        "atendimento-status",
        "mensagem-erro",
        "erro-titulo",
        "erro-descricao",
        "mensagem-aviso",
        "aviso-titulo",
        "aviso-descricao",
        "btn-atualizar",
        "btn-imprimir",
        "btn-copiar-protocolo",
        "btn-nota-fiscal",
        "ultima-atualizacao",
        "consulta-automatica",
        "feedback-acao",
        "etapa-pagamento",
        "etapa-pagamento-texto",
        "etapa-analise",
        "etapa-documentos",
        "etapa-execucao",
        "link-whatsapp"

    ];

    // ==============================================
    // 02. SITUACOES FINANCEIRAS
    // ==============================================

    const STATUS = {

        criando: {

            titulo: "Preparando pagamento",

            mensagem:
                "Aguarde a atualização da situação financeira.",

            rotulo: "Em processamento"

        },

        pendente: {

            titulo: "Pagamento pendente",

            mensagem:
                "Ainda não recebemos a confirmação financeira. Não realize outro pagamento antes de verificar a situação.",

            rotulo: "Pendente"

        },

        confirmado: {

            titulo: "Pagamento aprovado",

            mensagem:
                "Pagamento confirmado. Aguarde as orientações da Casa Contábil.",

            rotulo: "Confirmado"

        },

        recusado: {

            titulo: "Pagamento recusado",

            mensagem:
                "O pagamento não foi aprovado. Entre em contato antes de realizar uma nova tentativa.",

            rotulo: "Recusado"

        },

        cancelado: {

            titulo: "Pagamento cancelado",

            mensagem:
                "O pagamento foi cancelado. Entre em contato para receber orientações.",

            rotulo: "Cancelado"

        },

        estornado: {

            titulo: "Pagamento estornado",

            mensagem:
                "O servidor registrou o estorno do pagamento. Consulte também sua instituição financeira.",

            rotulo: "Estornado"

        },

        revisao: {

            titulo: "Pagamento em revisão",

            mensagem:
                "A situação financeira precisa de conferência. Entre em contato com a Casa Contábil.",

            rotulo: "Em revisão"

        }

    };

    const STATUS_ATENDIMENTO = {

        solicitado: "Solicitação recebida",

        em_analise: "Em análise",

        proposta_enviada: "Proposta enviada",

        proposta_aprovada: "Proposta aprovada",

        contratado: "Contratado",

        aguardando_documentos:
            "Aguardando documentos",

        em_execucao: "Em execução",

        concluido: "Concluído",

        cancelado: "Cancelado"

    };

    // ==============================================
    // 03. FUNCOES AUXILIARES
    // ==============================================

    function localizarElementos() {

        ids.forEach(function (id) {

            elementos[id] =
                document.getElementById(id);

        });

        return ids.every(function (id) {

            return elementos[id] !== null;

        });

    }

    function texto(id, valor) {

        if (elementos[id]) {

            elementos[id].textContent =
                String(valor ?? "—");

        }

    }

    function visibilidade(id, exibir) {

        if (elementos[id]) {

            elementos[id].hidden = !exibir;

        }

    }

    function habilitar(id, permitir) {

        if (elementos[id]) {

            elementos[id].disabled = !permitir;

        }

    }

    function definirEtapa(id, situacao) {

        if (elementos[id]) {

            elementos[id].dataset.state =
                situacao;

        }

    }

    function formatarMoeda(centavos) {

        return new Intl.NumberFormat(
            "pt-BR",
            {
                style: "currency",
                currency: "BRL"
            }
        ).format(centavos / 100);

    }

    function formatarData(valor) {

        if (!valor) {

            return "—";

        }

        const data = new Date(valor);

        if (!Number.isFinite(data.getTime())) {

            return "—";

        }

        return new Intl.DateTimeFormat(
            "pt-BR",
            {
                dateStyle: "short",
                timeStyle: "short",
                timeZone: "America/Porto_Velho"
            }
        ).format(data);

    }

    function mensagemErro(titulo, descricao) {

        texto("erro-titulo", titulo);

        texto("erro-descricao", descricao);

        visibilidade("mensagem-erro", true);

    }

    function mensagemAviso(titulo, descricao) {

        texto("aviso-titulo", titulo);

        texto("aviso-descricao", descricao);

        visibilidade("mensagem-aviso", true);

    }

    function limparMensagens() {

        visibilidade("mensagem-erro", false);

        visibilidade("mensagem-aviso", false);

        texto("feedback-acao", "");

    }

    function criarErro(codigo) {

        const erro = new Error(codigo);

        erro.codigo = codigo;

        return erro;

    }

    // ==============================================
    // 04. VALIDAR CONFIGURACAO
    // ==============================================

    function validarConfiguracao() {

        try {

            if (!CONFIG) return false;

            const endpoint = new URL(
                CONFIG.endpoints.consultarPagamento
            );

            const supabase = new URL(
                CONFIG.supabaseUrl
            );

            return (

                CONFIG.ambiente === "teste" &&

                CONFIG.homologacao === true &&

                CONFIG.producao === false &&

                CONFIG.pagamento.habilitado === false &&

                CONFIG.pagamento.producaoHabilitada === false &&

                CONFIG.pagamento.consultaPublicaHabilitada === true &&

                CONFIG.seguranca.permitirPagamentoReal === false &&

                CONFIG.pagamento.versaoApiConsulta === "1.2.0" &&

                endpoint.protocol === "https:" &&

                endpoint.origin === supabase.origin &&

                endpoint.pathname ===
                    "/functions/v1/smooth-api" &&

                !endpoint.search &&

                !endpoint.hash &&

                !endpoint.username &&

                !endpoint.password &&

                Number.isInteger(
                    CONFIG.pagamento.limiteConsultas
                ) &&

                CONFIG.pagamento.limiteConsultas > 0 &&

                CONFIG.pagamento.limiteConsultas <= 24 &&

                CONFIG.pagamento.intervaloConsultaMs >= 5000 &&

                CONFIG.pagamento.timeoutRequisicaoMs >= 1000 &&

                CONFIG.pagamento.timeoutRequisicaoMs <= 30000 &&

                typeof CONFIG.armazenamento.sessaoPagamento
                    === "string"

            );

        } catch {

            return false;

        }

    }

    // ==============================================
    // 05. GERENCIAMENTO DA SESSAO
    // ==============================================

    function removerSessao() {

        estado.sessao = null;

        try {

            sessionStorage.removeItem(
                CONFIG.armazenamento.sessaoPagamento
            );

        } catch {

            // Armazenamento pode estar indisponivel.

        }

    }

    function recuperarSessao() {

        try {

            const chave =
                CONFIG.armazenamento.sessaoPagamento;

            const armazenado =
                sessionStorage.getItem(chave);

            if (!armazenado) {

                return null;

            }

            const sessao =
                JSON.parse(armazenado);

            if (

                !sessao ||

                sessao.ambiente !== "teste" ||

                typeof sessao.pagamento_id !== "string" ||

                !UUID_REGEX.test(sessao.pagamento_id) ||

                typeof sessao.token !== "string" ||

                !TOKEN_REGEX.test(sessao.token)

            ) {

                removerSessao();

                return null;

            }

            if (

                sessao.expira_em &&

                (

                    !Number.isFinite(
                        Date.parse(sessao.expira_em)
                    ) ||

                    Date.parse(sessao.expira_em)
                        <= Date.now()

                )

            ) {

                removerSessao();

                return null;

            }

            return {

                ambiente: "teste",

                pagamento_id:
                    sessao.pagamento_id.toLowerCase(),

                token: sessao.token,

                expira_em:
                    sessao.expira_em || null

            };

        } catch {

            removerSessao();

            return null;

        }

    }

    // ==============================================
    // 06. LIMPAR DADOS FINANCEIROS
    // ==============================================

    function limparDadosFinanceiros() {

        estado.resultado = null;

        visibilidade("dados-pagamento", false);

        texto("pagamento-valor", "—");

        texto("pagamento-protocolo", "—");

        texto("pagamento-status", "—");

        texto("pagamento-metodo", "—");

        texto("pagamento-data", "—");

        texto("atendimento-status", "—");

        texto("ultima-atualizacao",
            "Sem confirmação disponível.");

        [

            "btn-imprimir",

            "btn-copiar-protocolo",

            "btn-nota-fiscal"

        ].forEach(function (id) {

            visibilidade(id, false);

            habilitar(id, false);

        });

        [

            "etapa-pagamento",

            "etapa-analise",

            "etapa-documentos",

            "etapa-execucao"

        ].forEach(function (id) {

            definirEtapa(id, "aguardando");

        });

        texto(
            "etapa-pagamento-texto",
            "Aguardando validação do pagamento."
        );

        configurarWhatsApp(false);

    }

    // ==============================================
    // 07. CONTROLE DE CARREGAMENTO
    // ==============================================

    function carregando(ativo) {

        estado.consultando = ativo;

        visibilidade("carregamento", ativo);

        elementos["pagamento-card"]
            .setAttribute("aria-busy", String(ativo));

        habilitar(
            "btn-atualizar",

            !ativo &&

            Boolean(estado.sessao) &&

            !estado.encerrado

        );

    }

    // ==============================================
    // 08. VALIDAR RESPOSTA DO SERVIDOR
    // ==============================================

    function validarResposta(resposta) {

        if (

            !resposta ||

            resposta.sucesso !== true ||

            resposta.ambiente !== "teste" ||

            resposta.tipo_acesso !== "cliente" ||

            resposta.somente_consulta !== true ||

            resposta.banco_alterado !== false ||

            resposta.versao !==
                CONFIG.pagamento.versaoApiConsulta

        ) {

            throw criarErro("RESPOSTA_INVALIDA");

        }

        const pagamento = resposta.pagamento;

        if (

            !pagamento ||

            pagamento.id !==
                estado.sessao.pagamento_id ||

            !Object.prototype.hasOwnProperty.call(
                STATUS,
                pagamento.status
            ) ||

            pagamento.moeda !== "BRL" ||

            !Number.isSafeInteger(
                pagamento.valor_centavos
            ) ||

            pagamento.valor_centavos <= 0 ||

            typeof pagamento.confirmado !== "boolean"

        ) {

            throw criarErro("PAGAMENTO_INVALIDO");

        }

        if (

            pagamento.confirmado !==

            (pagamento.status === "confirmado")

        ) {

            throw criarErro("CONFIRMACAO_INVALIDA");

        }

        if (

            pagamento.status === "confirmado" &&

            (

                typeof pagamento.confirmado_em !== "string" ||

                !Number.isFinite(
                    Date.parse(pagamento.confirmado_em)
                )

            )

        ) {

            throw criarErro("DATA_INVALIDA");

        }

        if (

            typeof resposta.protocolo !== "string" ||

            !/^CC-[A-Z0-9-]{1,96}$/.test(
                resposta.protocolo
            )

        ) {

            throw criarErro("PROTOCOLO_INVALIDO");

        }

        return {

            protocolo: resposta.protocolo,

            pagamento: {

                id: pagamento.id,

                status: pagamento.status,

                confirmado: pagamento.confirmado,

                valor_centavos:
                    pagamento.valor_centavos,

                moeda: pagamento.moeda,

                metodo:

                    typeof pagamento.metodo === "string"

                        ? pagamento.metodo.slice(0, 100)

                        : "Não informado",

                confirmado_em:
                    pagamento.confirmado_em || null

            },

            atendimento: {

                status:
                    resposta.atendimento?.status || ""

            }

        };

    }

    // ==============================================
    // 09. COMUNICACAO COM SUPABASE
    // ==============================================

    async function consultarServidor() {

        const controlador =
            new AbortController();

        estado.controlador = controlador;

        const timeout = setTimeout(

            function () {

                controlador.abort();

            },

            CONFIG.pagamento.timeoutRequisicaoMs

        );

        try {

            const resposta = await fetch(

                CONFIG.endpoints.consultarPagamento,

                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        "Accept":
                            "application/json"

                    },

                    body: JSON.stringify({

                        acao: "consultar",

                        ambiente: "teste",

                        pagamento_id:
                            estado.sessao.pagamento_id,

                        token:
                            estado.sessao.token

                    }),

                    cache: "no-store",

                    credentials: "omit",

                    redirect: "error",

                    referrerPolicy: "no-referrer",

                    signal: controlador.signal

                }

            );

            if (

                resposta.status === 401 ||

                resposta.status === 403

            ) {

                throw criarErro(
                    "AUTORIZACAO_INVALIDA"
                );

            }

            if (resposta.status === 429) {

                throw criarErro(
                    "LIMITE_REQUISICOES"
                );

            }

            if (!resposta.ok) {

                throw criarErro(
                    "SERVIDOR_INDISPONIVEL"
                );

            }

            const dados =
                await resposta.json();

            return validarResposta(dados);

        } finally {

            clearTimeout(timeout);

            estado.controlador = null;

        }

    }

    // ==============================================
    // 10. ATUALIZAR INTERFACE
    // ==============================================

    function apresentarPagamento(resultado) {

        estado.resultado = resultado;

        const pagamento =
            resultado.pagamento;

        const situacao =
            STATUS[pagamento.status];

        elementos["pagamento-card"]
            .dataset.status = pagamento.status;

        texto(
            "status-titulo",
            situacao.titulo
        );

        texto(
            "status-mensagem",
            situacao.mensagem
        );

        texto(
            "pagamento-valor",
            formatarMoeda(
                pagamento.valor_centavos
            )
        );

        texto(
            "pagamento-protocolo",
            resultado.protocolo
        );

        texto(
            "pagamento-status",
            situacao.rotulo
        );

        texto(
            "pagamento-metodo",
            pagamento.metodo
        );

        texto(
            "pagamento-data",
            formatarData(
                pagamento.confirmado_em
            )
        );

        texto(
            "pagamento-provedor",
            CONFIG.pagamento.provedor
        );

        texto(
            "pagamento-ambiente",
            "Homologação — teste"
        );

        texto(

            "atendimento-status",

            Object.prototype.hasOwnProperty.call(

                STATUS_ATENDIMENTO,

                resultado.atendimento.status

            )

                ? STATUS_ATENDIMENTO[
                    resultado.atendimento.status
                  ]

                : "Consultar atendimento"

        );

        visibilidade(
            "dados-pagamento",
            true
        );

        texto(

            "ultima-atualizacao",

            "Consultado em: " +

            formatarData(
                new Date().toISOString()
            )

        );

        visibilidade(
            "btn-copiar-protocolo",
            true
        );

        habilitar(
            "btn-copiar-protocolo",
            true
        );

        atualizarEtapas(pagamento);

        const aprovado =

            pagamento.status === "confirmado" &&

            pagamento.confirmado === true;

        visibilidade(
            "btn-imprimir",
            aprovado
        );

        habilitar(
            "btn-imprimir",
            aprovado
        );

        visibilidade(
            "btn-nota-fiscal",
            aprovado
        );

        habilitar(
            "btn-nota-fiscal",
            aprovado
        );

        configurarWhatsApp(true);

    }

    // ==============================================
    // 11. ETAPAS DO ATENDIMENTO
    // ==============================================

    function atualizarEtapas(pagamento) {

        definirEtapa(
            "etapa-pagamento",
            "aguardando"
        );

        definirEtapa(
            "etapa-analise",
            "aguardando"
        );

        definirEtapa(
            "etapa-documentos",
            "aguardando"
        );

        definirEtapa(
            "etapa-execucao",
            "aguardando"
        );

        texto(

            "etapa-pagamento-texto",

            STATUS[pagamento.status].rotulo

        );

        if (

            pagamento.status === "confirmado" &&

            pagamento.confirmado === true

        ) {

            definirEtapa(
                "etapa-pagamento",
                "concluido"
            );

            texto(
                "etapa-pagamento-texto",
                "Pagamento confirmado pelo servidor."
            );

            // As etapas operacionais nao sao
            // presumidas a partir do pagamento.

        } else if (

            pagamento.status === "pendente" ||

            pagamento.status === "criando"

        ) {

            definirEtapa(
                "etapa-pagamento",
                "atual"
            );

        }

    }

    // ==============================================
    // 12. ATENDIMENTO WHATSAPP
    // ==============================================

    function gerarLinkWhatsApp(mensagem) {

        const telefone =
            String(CONFIG?.empresa?.whatsapp || "");

        if (!/^55\d{10,11}$/.test(telefone)) {

            return null;

        }

        return (

            "https://wa.me/" +

            telefone +

            "?text=" +

            encodeURIComponent(mensagem)

        );

    }

    function configurarWhatsApp(incluirProtocolo) {

        let mensagem =

            "Olá! Preciso de orientações sobre uma solicitação na Casa Contábil.";

        if (

            incluirProtocolo &&

            estado.resultado

        ) {

            mensagem +=

                "\n\nAmbiente: Homologação (teste)." +

                "\nProtocolo: " +

                estado.resultado.protocolo;

        }

        const link =
            gerarLinkWhatsApp(mensagem);

        if (link) {

            elementos["link-whatsapp"].href =
                link;

        }

    }

    // ==============================================
    // 13. COPIAR PROTOCOLO
    // ==============================================

    async function copiarProtocolo() {

        if (!estado.resultado) {

            return;

        }

        try {

            await navigator.clipboard.writeText(

                estado.resultado.protocolo

            );

            texto(

                "feedback-acao",

                "Protocolo copiado com sucesso."

            );

        } catch {

            texto(

                "feedback-acao",

                "Selecione e copie manualmente o protocolo apresentado."

            );

        }

    }

    // ==============================================
    // 14. IMPRIMIR CONFIRMACAO
    // ==============================================

    function imprimirConfirmacao() {

        if (

            !estado.resultado ||

            estado.consultando ||

            estado.resultado.pagamento.status
                !== "confirmado" ||

            estado.resultado.pagamento.confirmado
                !== true

        ) {

            return;

        }

        window.print();

    }

    // ==============================================
    // 15. SOLICITACAO DE NOTA FISCAL
    // ==============================================

    function solicitarNotaFiscal() {

        if (

            !estado.resultado ||

            estado.consultando ||

            estado.resultado.pagamento.status
                !== "confirmado" ||

            estado.resultado.pagamento.confirmado
                !== true

        ) {

            return;

        }

        // Homologacao nao deve gerar documento
        // fiscal com base em pagamento ficticio.

        mensagemAviso(

            "Ambiente de homologação",

            "A solicitação de nota fiscal está bloqueada durante os testes. Nenhuma nota fiscal real será emitida."

        );

        texto(

            "feedback-acao",

            "Funcionalidade reservada para a produção."

        );

    }

    // ==============================================
    // 16. CONTROLE DE CONSULTAS AUTOMATICAS
    // ==============================================

    function cancelarTemporizador() {

        if (estado.temporizador !== null) {

            clearTimeout(
                estado.temporizador
            );

            estado.temporizador = null;

        }

    }

    function interromperConsultaAutomatica(
        mensagem
    ) {

        cancelarTemporizador();

        texto(

            "consulta-automatica",

            mensagem || ""

        );

    }

    function agendarConsulta() {

        cancelarTemporizador();

        if (

            estado.encerrado ||

            estado.suspenso ||

            !estado.sessao ||

            !estado.resultado

        ) {

            return;

        }

        if (

            estado.consultas >=

            CONFIG.pagamento.limiteConsultas

        ) {

            interromperConsultaAutomatica(

                "Limite de consultas automáticas atingido. Utilize o botão de atualização."

            );

            return;

        }

        const status =
            estado.resultado.pagamento.status;

        if (

            status !== "pendente" &&

            status !== "criando"

        ) {

            interromperConsultaAutomatica(

                "Consulta automática finalizada."

            );

            return;

        }

        if (document.hidden) {

            texto(

                "consulta-automatica",

                "Atualização pausada enquanto esta página estiver oculta."

            );

            return;

        }

        texto(

            "consulta-automatica",

            "Próxima consulta automática em " +

            Math.ceil(

                CONFIG.pagamento.intervaloConsultaMs

                / 1000

            ) +

            " segundos."

        );

        estado.temporizador = setTimeout(

            function () {

                estado.temporizador = null;

                consultarPagamento();

            },

            CONFIG.pagamento.intervaloConsultaMs

        );

    }

    // ==============================================
    // 17. TRATAMENTO DE ERROS
    // ==============================================

    function tratarErro(erro) {

        interromperConsultaAutomatica();

        limparDadosFinanceiros();

        elementos["pagamento-card"]
            .dataset.status = "erro";

        texto(

            "status-titulo",

            "Não foi possível consultar"

        );

        texto(

            "status-mensagem",

            "Nenhuma confirmação financeira pode ser apresentada neste momento."

        );

        if (

            erro.codigo ===
                "AUTORIZACAO_INVALIDA"

        ) {

            removerSessao();

            estado.encerrado = true;

            mensagemErro(

                "Autorização inválida ou expirada",

                "Entre em contato com a Casa Contábil para obter orientações de acesso."

            );

            return;

        }

        if (

            erro.codigo ===
                "LIMITE_REQUISICOES"

        ) {

            mensagemErro(

                "Limite de consultas atingido",

                "Aguarde alguns instantes antes de consultar novamente."

            );

            return;

        }

        if (erro.name === "AbortError") {

            mensagemErro(

                "Tempo de resposta excedido",

                "O servidor demorou para responder. Tente atualizar a situação mais tarde."

            );

            return;

        }

        mensagemErro(

            "Consulta temporariamente indisponível",

            "Verifique sua conexão ou entre em contato com a Casa Contábil. Não realize outro pagamento sem verificar a situação."

        );

    }

    // ==============================================
    // 18. EXECUTAR CONSULTA
    // ==============================================

    async function consultarPagamento() {

        if (

            estado.consultando ||

            estado.encerrado ||

            estado.suspenso ||

            !estado.sessao

        ) {

            return;

        }

        cancelarTemporizador();

        limparMensagens();

        limparDadosFinanceiros();

        estado.consultas += 1;

        carregando(true);

        elementos["pagamento-card"]
            .dataset.status = "inicial";

        texto(

            "status-titulo",

            "Consultando pagamento"

        );

        texto(

            "status-mensagem",

            "Aguarde a confirmação do servidor."

        );

        texto(

            "consulta-automatica",

            ""

        );

        let consultaAprovada = false;

        try {

            const resultado =
                await consultarServidor();

            if (estado.suspenso) {

                return;

            }

            apresentarPagamento(resultado);

            consultaAprovada = true;

        } catch (erro) {

            if (!estado.suspenso) {

                tratarErro(erro);

            }

        } finally {

            carregando(false);

            if (

                consultaAprovada &&

                !estado.suspenso

            ) {

                agendarConsulta();

            }

        }

    }

    // ==============================================
    // 19. CONSULTA MANUAL
    // ==============================================

    function atualizarManualmente() {

        if (

            estado.consultando ||

            estado.encerrado ||

            !estado.sessao

        ) {

            return;

        }

        // Nao reinicia o contador automatico.
        // Limite de servidor ainda sera necessario.

        consultarPagamento();

    }

    // ==============================================
    // 20. SESSAO INDISPONIVEL
    // ==============================================

    function apresentarSessaoIndisponivel() {

        limparDadosFinanceiros();

        estado.encerrado = true;

        elementos["pagamento-card"]
            .dataset.status = "inicial";

        texto(

            "status-titulo",

            "Consulta protegida"

        );

        texto(

            "status-mensagem",

            "Não encontramos uma autorização válida nesta sessão."

        );

        mensagemAviso(

            "Autorização necessária",

            "Acesse esta página após iniciar uma contratação ou entre em contato com a Casa Contábil."

        );

        habilitar(
            "btn-atualizar",
            false
        );

    }

    // ==============================================
    // 21. EVENTOS DA PAGINA
    // ==============================================

    function registrarEventos() {

        elementos["btn-atualizar"]
            .addEventListener(

                "click",

                atualizarManualmente

            );

        elementos["btn-imprimir"]
            .addEventListener(

                "click",

                imprimirConfirmacao

            );

        elementos["btn-copiar-protocolo"]
            .addEventListener(

                "click",

                copiarProtocolo

            );

        elementos["btn-nota-fiscal"]
            .addEventListener(

                "click",

                solicitarNotaFiscal

            );

        document.addEventListener(

            "visibilitychange",

            function () {

                if (document.hidden) {

                   CancelarConsultaVisivel();

                    return;

                }

                agendarConsulta();

            }

        );

        window.addEventListener(

            "pagehide",

            function () {

                estado.suspenso = true;

                cancelarTemporizador();

                if (estado.controlador) {

                    estado.controlador.abort();

                }

                limparDadosFinanceiros();

                limparMensagens();

            }

        );

        window.addEventListener(

            "pageshow",

            function (evento) {

                if (!evento.persisted) {

                    return;

                }

                estado.suspenso = false;

                estado.encerrado = false;

                estado.sessao =
                    recuperarSessao();

                if (!estado.sessao) {

                    apresentarSessaoIndisponivel();

                    return;

                }

                if (estado.consultando) {

                    // Aguarda o encerramento da
                    // requisicao anterior.

                    texto(

                        "status-mensagem",

                        "Clique em Atualizar situação para consultar novamente."

                    );

                    return;

                }

                consultarPagamento();

            }

        );

    }

    function CancelarConsultaVisivel() {

        cancelarTemporizador();

        if (

            estado.resultado &&

            (

                estado.resultado.pagamento.status
                    === "pendente" ||

                estado.resultado.pagamento.status
                    === "criando"

            )

        ) {

            texto(

                "consulta-automatica",

                "Atualização automática pausada."

            );

        }

    }

    // ==============================================
    // 22. INICIALIZACAO
    // ==============================================

    function iniciar() {

        if (!localizarElementos()) {

            console.error(

                "Casa Contábil: estrutura de pagamento incompatível."

            );

            return;

        }

        if (!validarConfiguracao()) {

            mensagemErro(

                "Configuração indisponível",

                "Não foi possível inicializar a consulta financeira com segurança."

            );

            return;

        }

        texto(

            "aviso-ambiente",

            "AMBIENTE DE HOMOLOGAÇÃO — PAGAMENTOS REAIS DESATIVADOS"

        );

        configurarWhatsApp(false);

        registrarEventos();

        estado.sessao =
            recuperarSessao();

        if (!estado.sessao) {

            apresentarSessaoIndisponivel();

            return;

        }

        consultarPagamento();

    }

    // ==============================================
    // 23. INICIAR APOS CARREGAMENTO DO HTML
    // ==============================================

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

/* ==================================================
   FIM - PAGAMENTO.JS

   CASA CONTABIL
   VERSAO: 1.0.0

   SEGURANCA:

   - NAO CRIA PAGAMENTOS
   - NAO ALTERA REGISTROS FINANCEIROS
   - NAO ACEITA STATUS DA URL
   - NAO UTILIZA CHAVE ADMINISTRATIVA
   - NAO UTILIZA LOCALSTORAGE PARA TOKENS
   - NAO ENVIA TOKEN AO WHATSAPP
   - NAO EMITE DOCUMENTO FISCAL DE TESTE
   - NAO HABILITA PAGAMENTOS REAIS

   CONFIRMACAO EXCLUSIVAMENTE PELO SERVIDOR
   ================================================== */

