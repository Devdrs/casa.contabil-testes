
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: pagamento.js
   VERSAO: 1.2.0

   ETAPA SECUNDARIA 06
   PAGAMENTO PIX, CANCELAMENTO E ESTORNO

   DEPENDENCIAS:
   - config.js
   - pagamento.html
   - smooth-api

   RESPONSABILIDADES:
   - Consultar pagamentos.
   - Identificar pagamentos Pix.
   - Acompanhar situacao financeira.
   - Consultar direito de arrependimento.
   - Solicitar cancelamento.
   - Acompanhar estornos.
   - Encaminhar solicitacoes fiscais.

   IMPORTANTE:
   O servidor autoriza todas as operacoes financeiras.
   O navegador nao executa devolucoes diretamente.
   ========================================================== */

(function () {

    "use strict";

    const CONFIG = window.CC_CONFIG;
    const VERSAO = "1.2.0";
    const AMBIENTE = CONFIG?.ambiente;

    const HOMOLOGACAO = AMBIENTE === "teste";
    const PRODUCAO = AMBIENTE === "producao";

    const UUID_REGEX =
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

    const TOKEN_REGEX = /^[a-f0-9]{64}$/;

    const PROTOCOLO_REGEX =
        /^CC-[A-Z0-9-]{1,96}$/;

    const MOEDA = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    const DATA = new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "America/Porto_Velho"
    });

    // ======================================================
    // 01. ESTADO DA APLICACAO
    // ======================================================

    const estado = {
        sessao: null,
        resultado: null,
        cancelamento: null,
        consultando: false,
        solicitandoEstorno: false,
        consultas: 0,
        temporizador: null,
        controlador: null,
        controladorEstorno: null,
        encerrado: false,
        suspenso: false,
        geracao: 0,
        ultimaConsulta: 0,
        bloqueadoAte: 0,
        chaveEstorno: null
    };

    const elementos = {};

    const idsObrigatorios = [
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

    // CORRECAO 06.12 A 06.18
    // Novos elementos do pagamento.html.
    // O arquivo anterior continua funcionando
    // sem estes elementos.

    const idsOpcionais = [
        "area-pix",
        "pix-status",
        "area-cancelamento",
        "cancelamento-prazo",
        "cancelamento-elegibilidade",
        "cancelamento-mensagem",
        "cancelamento-valor",
        "btn-solicitar-estorno",
        "form-cancelamento",
        "cancelamento-motivo",
        "cancelamento-aceite",
        "btn-confirmar-estorno",
        "btn-desistir-estorno",
        "area-acompanhamento-estorno",
        "estorno-protocolo",
        "estorno-status",
        "estorno-valor",
        "estorno-data",
        "estorno-concluido-em",
        "estorno-mensagem",
        "btn-atualizar-estorno",
        "btn-copiar-protocolo-estorno",
        "link-atendimento-cancelamento"
    ];

    // ======================================================
    // 02. STATUS FINANCEIROS
    // ======================================================

    const STATUS = Object.freeze({
        criando: {
            titulo: "Preparando pagamento",
            mensagem: "Aguarde a atualização financeira.",
            rotulo: "Em processamento"
        },

        pendente: {
            titulo: "Pagamento pendente",
            mensagem:
                "Aguardando confirmação. Não realize outro pagamento antes de verificar a situação.",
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
                "Entre em contato antes de realizar outra tentativa.",
            rotulo: "Recusado"
        },

        cancelado: {
            titulo: "Pagamento cancelado",
            mensagem:
                "O pagamento foi cancelado.",
            rotulo: "Cancelado"
        },

        estornado: {
            titulo: "Pagamento estornado",
            mensagem:
                "O servidor registrou a devolução. Consulte também sua instituição financeira.",
            rotulo: "Estornado"
        },

        revisao: {
            titulo: "Pagamento em revisão",
            mensagem:
                "A situação financeira precisa de conferência.",
            rotulo: "Em revisão"
        }
    });

    const STATUS_ATENDIMENTO = Object.freeze({
        solicitado: "Solicitação recebida",
        em_analise: "Em análise",
        proposta_enviada: "Proposta enviada",
        proposta_aprovada: "Proposta aprovada",
        contratado: "Contratado",
        aguardando_documentos: "Aguardando documentos",
        em_execucao: "Em execução",
        concluido: "Concluído",
        cancelado: "Cancelado",
        cancelamento_solicitado: "Cancelamento solicitado"
    });

    // CORRECAO 06.18
    // Status da devolucao independente
    // do status do pagamento original.

    const STATUS_ESTORNO = Object.freeze({
        solicitado: "Cancelamento solicitado",
        em_analise: "Em análise",
        aprovado: "Devolução autorizada",
        processando: "Devolução em processamento",
        concluido: "Devolução concluída",
        recusado: "Solicitação não aprovada",
        falha: "Devolução precisa de conferência",
        revisao: "Devolução em revisão"
    });

    const ESTORNOS_EM_ANDAMENTO = Object.freeze([
        "solicitado",
        "em_analise",
        "aprovado",
        "processando",
        "falha",
        "revisao"
    ]);

    // ======================================================
    // 03. FUNCOES AUXILIARES
    // ======================================================

    function possui(objeto, chave) {
        return Object.prototype.hasOwnProperty.call(
            objeto,
            chave
        );
    }

    function localizarElementos() {
        [...idsObrigatorios, ...idsOpcionais]
            .forEach(id => {
                elementos[id] =
                    document.getElementById(id);
            });

        return idsObrigatorios.every(
            id => Boolean(elementos[id])
        );
    }

    function texto(id, valor) {
        if (elementos[id]) {
            elementos[id].textContent =
                String(valor ?? "—");
        }
    }

    function mostrar(id, exibir) {
        if (elementos[id]) {
            elementos[id].hidden = !exibir;
        }
    }

    function habilitar(id, permitir) {
        const elemento = elementos[id];

        if (!elemento) return;

        if ("disabled" in elemento) {
            elemento.disabled = !permitir;
        }

        elemento.setAttribute(
            "aria-disabled",
            String(!permitir)
        );
    }

    function etapa(id, situacao) {
        if (elementos[id]) {
            elementos[id].dataset.state = situacao;
        }
    }

    function erro(codigo) {
        const resultado = new Error(codigo);
        resultado.codigo = codigo;
        return resultado;
    }

    function moeda(centavos) {
        return Number.isSafeInteger(centavos)
            ? MOEDA.format(centavos / 100)
            : "—";
    }

    function dataValida(valor) {
        return (
            typeof valor === "string" &&
            Number.isFinite(Date.parse(valor))
        );
    }

    function formatarData(valor) {
        return dataValida(valor)
            ? DATA.format(new Date(valor))
            : "—";
    }

    function mensagemErro(titulo, descricao) {
        texto("erro-titulo", titulo);
        texto("erro-descricao", descricao);
        mostrar("mensagem-erro", true);
    }

    function mensagemAviso(titulo, descricao) {
        texto("aviso-titulo", titulo);
        texto("aviso-descricao", descricao);
        mostrar("mensagem-aviso", true);
    }

    function limparMensagens() {
        mostrar("mensagem-erro", false);
        mostrar("mensagem-aviso", false);
        texto("feedback-acao", "");
    }

    function rotuloAmbiente() {
        return HOMOLOGACAO
            ? "Homologação — teste"
            : "Produção";
    }

    function ocupado() {
        return (
            estado.consultando ||
            estado.solicitandoEstorno ||
            estado.suspenso ||
            estado.encerrado
        );
    }

    // ======================================================
    // 04. VALIDACAO DE CONFIGURACAO
    //
    // Consultas continuam disponiveis mesmo
    // quando novas cobrancas estiverem suspensas.
    // ======================================================

    function validarEndpoint(valor, caminho) {
        try {
            const endpoint = new URL(valor);
            const supabase = new URL(CONFIG.supabaseUrl);

            return (
                endpoint.protocol === "https:" &&
                supabase.protocol === "https:" &&
                endpoint.origin === supabase.origin &&
                endpoint.pathname === caminho &&
                !endpoint.search &&
                !endpoint.hash &&
                !endpoint.username &&
                !endpoint.password &&
                !supabase.username &&
                !supabase.password
            );

        } catch {
            return false;
        }
    }

    function validarConfiguracao() {
        try {
            const pagamento = CONFIG.pagamento;

            return (
                ["teste", "producao"].includes(AMBIENTE) &&

                CONFIG.homologacao === HOMOLOGACAO &&

                CONFIG.producao === PRODUCAO &&

                pagamento.consultaPublicaHabilitada === true &&

                pagamento.versaoApiConsulta === "1.2.0" &&

                (
                    pagamento.ambiente === undefined ||
                    pagamento.ambiente === AMBIENTE
                ) &&

                validarEndpoint(
                    CONFIG.endpoints.consultarPagamento,
                    "/functions/v1/smooth-api"
                ) &&

                Number.isInteger(pagamento.limiteConsultas) &&

                pagamento.limiteConsultas > 0 &&

                pagamento.limiteConsultas <= 24 &&

                Number.isInteger(pagamento.intervaloConsultaMs) &&

                pagamento.intervaloConsultaMs >= 5000 &&

                pagamento.intervaloConsultaMs <= 60000 &&

                Number.isInteger(pagamento.timeoutRequisicaoMs) &&

                pagamento.timeoutRequisicaoMs >= 1000 &&

                pagamento.timeoutRequisicaoMs <= 30000 &&

                typeof CONFIG.armazenamento.sessaoPagamento
                    === "string" &&

                CONFIG.armazenamento.sessaoPagamento
                    .trim().length > 0
            );

        } catch {
            return false;
        }
    }

    // ======================================================
    // 05. CONFIGURACAO DE CANCELAMENTOS
    //
    // CORRECAO 06.20
    //
    // Contrato de integracao a implementar no Supabase.
    //
    // A ausencia da configuracao nao impede
    // consultas financeiras existentes.
    // ======================================================

    function estornoHabilitado() {
        return (
            CONFIG.cancelamento?.habilitado === true &&

            CONFIG.cancelamento?.solicitacaoOnline === true &&

            CONFIG.cancelamento?.versaoApi === "1.0.0" &&

            validarEndpoint(
                CONFIG.endpoints.solicitarEstorno,
                "/functions/v1/solicitar-estorno"
            )
        );
    }

    // ======================================================
    // 06. GERENCIAMENTO DA SESSAO
    //
    // Tokens exclusivamente no sessionStorage.
    // Nenhum token recebido pela URL.
    // ======================================================

    function sessaoExpirada(sessao) {
        if (!sessao) return true;

        if (sessao.expira_em == null) {
            return false;
        }

        return (
            !dataValida(sessao.expira_em) ||
            Date.parse(sessao.expira_em) <= Date.now()
        );
    }

    function removerSessao() {
        estado.sessao = null;
        estado.chaveEstorno = null;

        try {
            sessionStorage.removeItem(
                CONFIG.armazenamento.sessaoPagamento
            );
        } catch {
            // Armazenamento indisponivel.
        }
    }

    function recuperarSessao() {
        try {
            const armazenado = sessionStorage.getItem(
                CONFIG.armazenamento.sessaoPagamento
            );

            if (!armazenado) return null;

            if (armazenado.length > 4096) {
                removerSessao();
                return null;
            }

            const sessao = JSON.parse(armazenado);

            if (
                !sessao ||
                sessao.ambiente !== AMBIENTE ||

                typeof sessao.pagamento_id !== "string" ||

                !UUID_REGEX.test(sessao.pagamento_id) ||

                typeof sessao.token !== "string" ||

                !TOKEN_REGEX.test(sessao.token) ||

                sessaoExpirada(sessao)
            ) {
                removerSessao();
                return null;
            }

            return Object.freeze({
                ambiente: AMBIENTE,
                pagamento_id:
                    sessao.pagamento_id.toLowerCase(),
                token: sessao.token,
                expira_em: sessao.expira_em ?? null
            });

        } catch {
            removerSessao();
            return null;
        }
    }

    // ======================================================
    // 07. LIMPEZA DA INTERFACE
    // ======================================================

    function limparCancelamento() {
        estado.cancelamento = null;

        mostrar("area-cancelamento", false);
        mostrar("form-cancelamento", false);
        mostrar("area-acompanhamento-estorno", false);

        habilitar("btn-solicitar-estorno", false);
        habilitar("btn-confirmar-estorno", false);
        habilitar("btn-copiar-protocolo-estorno", false);

        [
            "cancelamento-prazo",
            "cancelamento-elegibilidade",
            "cancelamento-valor",
            "cancelamento-mensagem",
            "estorno-protocolo",
            "estorno-status",
            "estorno-valor",
            "estorno-data",
            "estorno-concluido-em",
            "estorno-mensagem"
        ].forEach(id => texto(id, "—"));

        if (elementos["cancelamento-motivo"]) {
            elementos["cancelamento-motivo"].value = "";
        }

        if (elementos["cancelamento-aceite"]) {
            elementos["cancelamento-aceite"].checked = false;
        }
    }

    function limparDadosFinanceiros() {
        estado.resultado = null;

        mostrar("dados-pagamento", false);
        mostrar("area-pix", false);

        [
            "pagamento-valor",
            "pagamento-protocolo",
            "pagamento-status",
            "pagamento-metodo",
            "pagamento-data",
            "pagamento-provedor",
            "pagamento-ambiente",
            "atendimento-status"
        ].forEach(id => texto(id, "—"));

        [
            "btn-imprimir",
            "btn-copiar-protocolo",
            "btn-nota-fiscal"
        ].forEach(id => {
            mostrar(id, false);
            habilitar(id, false);
        });

        [
            "etapa-pagamento",
            "etapa-analise",
            "etapa-documentos",
            "etapa-execucao"
        ].forEach(id => etapa(id, "aguardando"));

        texto(
            "etapa-pagamento-texto",
            "Aguardando validação financeira."
        );

        texto(
            "ultima-atualizacao",
            "Sem confirmação disponível."
        );

        limparCancelamento();
        configurarWhatsApp(false);
    }

    function atualizarControles() {
        const disponivel =
            !ocupado() &&
            Boolean(estado.sessao) &&
            !sessaoExpirada(estado.sessao);

        habilitar("btn-atualizar", disponivel);
        habilitar("btn-atualizar-estorno", disponivel);

        habilitar(
            "btn-solicitar-estorno",
            disponivel && podeSolicitarEstorno()
        );

        habilitar(
            "btn-confirmar-estorno",
            disponivel &&
            podeSolicitarEstorno() &&
            elementos["cancelamento-aceite"]?.checked === true
        );

        habilitar(
            "btn-imprimir",
            disponivel && pagamentoConfirmado()
        );

        habilitar(
            "btn-copiar-protocolo",
            disponivel && Boolean(estado.resultado)
        );

        habilitar(
            "btn-copiar-protocolo-estorno",
            disponivel &&
            Boolean(estado.cancelamento?.estorno)
        );

        habilitar(
            "btn-nota-fiscal",
            disponivel &&
            PRODUCAO &&
            pagamentoConfirmado()
        );
    }

    function carregando(ativo) {
        estado.consultando = ativo;

        mostrar("carregamento", ativo);

        elementos["pagamento-card"].setAttribute(
            "aria-busy",
            String(ativo || estado.solicitandoEstorno)
        );

        atualizarControles();
    }

    // ======================================================
    // 08. VALIDACAO DO ESTORNO
    //
    // CORRECAO 06.13 A 06.18
    //
    // O servidor informa:
    // - Elegibilidade.
    // - Prazo legal.
    // - Valor da devolucao.
    // - Protocolo.
    // - Situacao da devolucao.
    //
    // O navegador nao calcula o direito legal.
    // ======================================================

    function validarRegistroEstorno(registro, pagamento) {
        if (registro == null) return null;

        if (
            typeof registro !== "object" ||

            typeof registro.id !== "string" ||

            !UUID_REGEX.test(registro.id) ||

            registro.pagamento_id !== pagamento.id ||

            typeof registro.protocolo !== "string" ||

            !PROTOCOLO_REGEX.test(registro.protocolo) ||

            !possui(STATUS_ESTORNO, registro.status) ||

            registro.moeda !== "BRL" ||

            !Number.isSafeInteger(registro.valor_centavos) ||

            registro.valor_centavos <= 0 ||

            registro.valor_centavos > pagamento.valor_centavos ||

            !dataValida(registro.solicitado_em)
        ) {
            throw erro("ESTORNO_INVALIDO");
        }

        if (
            registro.status === "concluido" &&
            !dataValida(registro.concluido_em)
        ) {
            throw erro("ESTORNO_INVALIDO");
        }

        return Object.freeze({
            id: registro.id,
            pagamento_id: registro.pagamento_id,
            protocolo: registro.protocolo,
            status: registro.status,
            moeda: registro.moeda,
            valor_centavos: registro.valor_centavos,
            solicitado_em: registro.solicitado_em,
            concluido_em: registro.concluido_em ?? null
        });
    }

    function validarCancelamento(dados, pagamento) {
        if (dados == null) return null;

        if (
            typeof dados !== "object" ||

            dados.versao !== "1.0.0" ||

            typeof dados.elegivel !== "boolean" ||

            typeof dados.pode_solicitar !== "boolean" ||

            !Number.isSafeInteger(dados.valor_centavos) ||

            dados.valor_centavos < 0 ||

            dados.valor_centavos > pagamento.valor_centavos ||

            (
                dados.prazo_limite != null &&
                !dataValida(dados.prazo_limite)
            )
        ) {
            throw erro("CANCELAMENTO_INVALIDO");
        }

        if (
            dados.elegivel &&
            (
                !dataValida(dados.prazo_limite) ||
                dados.valor_centavos !== pagamento.valor_centavos
            )
        ) {
            throw erro("CANCELAMENTO_INVALIDO");
        }

        if (
            dados.pode_solicitar &&
            (
                !pagamento.confirmado ||
                dados.valor_centavos <= 0
            )
        ) {
            throw erro("CANCELAMENTO_INVALIDO");
        }

        const registro = validarRegistroEstorno(
            dados.estorno,
            pagamento
        );

        if (
            registro &&
            registro.status === "concluido" &&
            registro.valor_centavos === pagamento.valor_centavos &&
            pagamento.status !== "estornado"
        ) {
            throw erro("CANCELAMENTO_INCONSISTENTE");
        }

        return Object.freeze({
            versao: dados.versao,
            elegivel: dados.elegivel,
            pode_solicitar: dados.pode_solicitar,
            prazo_limite: dados.prazo_limite ?? null,
            valor_centavos: dados.valor_centavos,
            mensagem:
                typeof dados.mensagem === "string"
                    ? dados.mensagem.slice(0, 500)
                    : "",
            estorno: registro
        });
    }

    // ======================================================
    // 09. VALIDAR RESPOSTA FINANCEIRA
    //
    // Compatibilidade com smooth-api 1.2.0.
    // O bloco cancelamento e uma extensao futura.
    // ======================================================

    function validarResposta(resposta, sessao) {
        if (
            !resposta ||

            resposta.sucesso !== true ||

            resposta.ambiente !== AMBIENTE ||

            resposta.ambiente !== sessao.ambiente ||

            resposta.tipo_acesso !== "cliente" ||

            resposta.somente_consulta !== true ||

            resposta.banco_alterado !== false ||

            resposta.versao !== CONFIG.pagamento.versaoApiConsulta
        ) {
            throw erro("RESPOSTA_INVALIDA");
        }

        const pagamento = resposta.pagamento;

        if (
            !pagamento ||

            typeof pagamento.id !== "string" ||

            !UUID_REGEX.test(pagamento.id) ||

            pagamento.id.toLowerCase() !== sessao.pagamento_id ||

            !possui(STATUS, pagamento.status) ||

            pagamento.moeda !== "BRL" ||

            !Number.isSafeInteger(pagamento.valor_centavos) ||

            pagamento.valor_centavos <= 0 ||

            typeof pagamento.confirmado !== "boolean" ||

            pagamento.confirmado !==
                (pagamento.status === "confirmado")
        ) {
            throw erro("PAGAMENTO_INVALIDO");
        }

        if (
            pagamento.ambiente !== undefined &&
            pagamento.ambiente !== AMBIENTE
        ) {
            throw erro("AMBIENTE_INVALIDO");
        }

        if (
            pagamento.confirmado &&
            !dataValida(pagamento.confirmado_em)
        ) {
            throw erro("DATA_INVALIDA");
        }

        if (
            typeof resposta.protocolo !== "string" ||

            !PROTOCOLO_REGEX.test(resposta.protocolo)
        ) {
            throw erro("PROTOCOLO_INVALIDO");
        }

        const financeiro = Object.freeze({
            id: pagamento.id.toLowerCase(),
            status: pagamento.status,
            confirmado: pagamento.confirmado,
            valor_centavos: pagamento.valor_centavos,
            moeda: pagamento.moeda,
            metodo:
                typeof pagamento.metodo === "string"
                    ? pagamento.metodo.slice(0, 100)
                    : "Não informado",
            confirmado_em: pagamento.confirmado_em ?? null
        });

        let cancelamento = null;

        try {
            cancelamento = validarCancelamento(
                resposta.cancelamento,
                financeiro
            );

        } catch {
            // Falha na extensao de cancelamento
            // nao invalida uma consulta financeira valida.
            // A operacao de estorno permanece bloqueada.

            cancelamento = null;
        }

        return Object.freeze({
            ambiente: AMBIENTE,
            protocolo: resposta.protocolo,
            pagamento: financeiro,
            atendimento: Object.freeze({
                status:
                    typeof resposta.atendimento?.status === "string"
                        ? resposta.atendimento.status
                        : ""
            }),
            cancelamento
        });
    }

    // ======================================================
    // 10. COMUNICACAO COM O SERVIDOR
    //
    // Nenhuma chave administrativa no navegador.
    // ======================================================

    async function requisitar(
        endpoint,
        dados,
        controlador
    ) {
        const timeout = setTimeout(
            () => controlador.abort(),
            CONFIG.pagamento.timeoutRequisicaoMs
        );

        try {
            const resposta = await fetch(endpoint, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                body: JSON.stringify(dados),

                cache: "no-store",
                credentials: "omit",
                redirect: "error",
                referrerPolicy: "no-referrer",

                signal: controlador.signal
            });

            if (
                resposta.status === 401 ||
                resposta.status === 403
            ) {
                throw erro("AUTORIZACAO_INVALIDA");
            }

            if (resposta.status === 429) {
                const cabecalho =
                    resposta.headers.get("Retry-After");

                let espera = 30000;

                if (cabecalho) {
                    const segundos = Number(cabecalho);

                    if (
                        Number.isFinite(segundos) &&
                        segundos >= 0
                    ) {
                        espera = Math.max(
                            5000,
                            segundos * 1000
                        );

                    } else if (dataValida(cabecalho)) {
                        espera = Math.max(
                            5000,
                            Date.parse(cabecalho) - Date.now()
                        );
                    }
                }

                estado.bloqueadoAte = Date.now() + espera;

                throw erro("LIMITE_REQUISICOES");
            }

            if (resposta.status === 409) {
                throw erro("CONFLITO_OPERACAO");
            }

            if (!resposta.ok) {
                throw erro("SERVIDOR_INDISPONIVEL");
            }

            const tipo =
                resposta.headers.get("Content-Type") || "";

            if (
                !tipo.toLowerCase().includes("application/json")
            ) {
                throw erro("CONTEUDO_INVALIDO");
            }

            return await resposta.json();

        } finally {
            clearTimeout(timeout);
        }
    }

    async function consultarServidor(sessao) {
        const controlador = new AbortController();

        estado.controlador = controlador;

        try {
            const resposta = await requisitar(
                CONFIG.endpoints.consultarPagamento,

                {
                    acao: "consultar",
                    ambiente: sessao.ambiente,
                    pagamento_id: sessao.pagamento_id,
                    token: sessao.token
                },

                controlador
            );

            return validarResposta(resposta, sessao);

        } finally {
            if (estado.controlador === controlador) {
                estado.controlador = null;
            }
        }
    }

    // ======================================================
    // 11. PAGAMENTO VIA PIX
    //
    // CORRECAO 06.11
    //
    // Identifica Pix retornado pelo servidor.
    // A criacao da cobranca pertence ao quick-task.
    // ======================================================

    function identificarMetodo(metodo) {
        const normalizado = String(metodo || "")
            .trim()
            .toLowerCase();

        const metodos = {
            pix: "Pix",
            bank_transfer: "Transferência bancária",
            credit_card: "Cartão de crédito",
            debit_card: "Cartão de débito",
            boleto: "Boleto",
            ticket: "Boleto"
        };

        return possui(metodos, normalizado)
            ? metodos[normalizado]
            : metodo || "Não informado";
    }

    function pagamentoConfirmado() {
        return Boolean(
            estado.resultado &&
            estado.resultado.ambiente === AMBIENTE &&
            estado.resultado.pagamento.status === "confirmado" &&
            estado.resultado.pagamento.confirmado === true
        );
    }

    function apresentarPix(pagamento) {
        const pix =
            String(pagamento.metodo).toLowerCase().trim() === "pix";

        mostrar("area-pix", pix);

        if (!pix) return;

        const mensagens = {
            criando: "Preparando cobrança Pix.",
            pendente: "Aguardando confirmação do Pix.",
            confirmado: "Pix confirmado pelo servidor.",
            recusado: "Pagamento Pix não aprovado.",
            cancelado: "Pagamento Pix cancelado.",
            estornado: "Devolução Pix registrada.",
            revisao: "Pagamento Pix em conferência."
        };

        texto("pix-status", mensagens[pagamento.status]);
    }

    // ======================================================
    // 12. APRESENTACAO DO PAGAMENTO
    // ======================================================

    function apresentarPagamento(resultado) {
        estado.resultado = resultado;
        estado.cancelamento = resultado.cancelamento;

        const pagamento = resultado.pagamento;
        const situacao = STATUS[pagamento.status];

        elementos["pagamento-card"].dataset.status =
            pagamento.status;

        elementos["pagamento-card"].dataset.ambiente =
            AMBIENTE;

        texto("status-titulo", situacao.titulo);
        texto("status-mensagem", situacao.mensagem);

        texto(
            "pagamento-valor",
            moeda(pagamento.valor_centavos)
        );

        texto("pagamento-protocolo", resultado.protocolo);
        texto("pagamento-status", situacao.rotulo);

        texto(
            "pagamento-metodo",
            identificarMetodo(pagamento.metodo)
        );

        texto(
            "pagamento-data",
            formatarData(pagamento.confirmado_em)
        );

        texto(
            "pagamento-provedor",
            CONFIG.pagamento.provedor || "Mercado Pago"
        );

        texto("pagamento-ambiente", rotuloAmbiente());

        texto(
            "atendimento-status",

            possui(
                STATUS_ATENDIMENTO,
                resultado.atendimento.status
            )
                ? STATUS_ATENDIMENTO[resultado.atendimento.status]
                : "Consultar atendimento"
        );

        texto(
            "ultima-atualizacao",
            "Consultado em: " +
                formatarData(new Date().toISOString())
        );

        mostrar("dados-pagamento", true);
        mostrar("btn-copiar-protocolo", true);
        mostrar("btn-imprimir", pagamentoConfirmado());

        mostrar(
            "btn-nota-fiscal",
            PRODUCAO &&
            pagamentoConfirmado() &&
            Boolean(gerarWhatsApp(""))
        );

        apresentarPix(pagamento);
        atualizarEtapas(pagamento);
        configurarWhatsApp(true);
        apresentarCancelamento();

        if (HOMOLOGACAO && pagamentoConfirmado()) {
            mensagemAviso(
                "Pagamento de homologação",
                "Este registro pertence ao ambiente de testes e não comprova pagamento real."
            );
        }

        atualizarControles();
    }

    function atualizarEtapas(pagamento) {
        [
            "etapa-pagamento",
            "etapa-analise",
            "etapa-documentos",
            "etapa-execucao"
        ].forEach(id => etapa(id, "aguardando"));

        texto(
            "etapa-pagamento-texto",
            STATUS[pagamento.status].rotulo
        );

        if (pagamento.confirmado) {
            etapa("etapa-pagamento", "concluido");

            texto(
                "etapa-pagamento-texto",
                HOMOLOGACAO
                    ? "Pagamento de teste confirmado."
                    : "Pagamento confirmado pelo servidor."
            );

        } else if (
            ["pendente", "criando"].includes(pagamento.status)
        ) {
            etapa("etapa-pagamento", "atual");
        }
    }

    // ======================================================
    // 13. ELEGIBILIDADE PARA CANCELAMENTO
    //
    // CORRECAO 06.12 E 06.13
    //
    // Nao bloquear atendimento depois de sete dias.
    // O servidor determina o direito aplicavel.
    // ======================================================

    function podeSolicitarEstorno() {
        const cancelamento = estado.cancelamento;

        return Boolean(
            estornoHabilitado() &&
            pagamentoConfirmado() &&
            cancelamento &&
            cancelamento.pode_solicitar === true &&
            !cancelamento.estorno
        );
    }

    function apresentarCancelamento() {
        const cancelamento = estado.cancelamento;

        mostrar(
            "area-cancelamento",
            Boolean(estado.resultado)
        );

        configurarLinkCancelamento();

        if (!cancelamento) {
            mostrar("btn-solicitar-estorno", false);
            mostrar("form-cancelamento", false);

            texto(
                "cancelamento-mensagem",
                "Para solicitar cancelamento ou exercer o direito de arrependimento, utilize nosso canal de atendimento."
            );

            return;
        }

        texto(
            "cancelamento-prazo",
            formatarData(cancelamento.prazo_limite)
        );

        texto(
            "cancelamento-valor",
            moeda(cancelamento.valor_centavos)
        );

        texto(
            "cancelamento-elegibilidade",

            cancelamento.elegivel
                ? "Direito de arrependimento reconhecido"
                : "Cancelamento sujeito à análise"
        );

        texto(
            "cancelamento-mensagem",

            cancelamento.mensagem ||

            (
                cancelamento.elegivel
                    ? "Você pode solicitar o cancelamento sem informar justificativa."
                    : "Entre em contato para verificar as condições de cancelamento."
            )
        );

        mostrar(
            "btn-solicitar-estorno",
            podeSolicitarEstorno()
        );

        if (!podeSolicitarEstorno()) {
            mostrar("form-cancelamento", false);
        }

        apresentarEstorno(cancelamento.estorno);
    }

    // ======================================================
    // 14. ABRIR FORMULARIO DE CANCELAMENTO
    //
    // A justificativa e opcional.
    // A confirmacao evita cliques acidentais.
    // ======================================================

    function abrirCancelamento() {
        if (
            ocupado() ||
            sessaoExpirada(estado.sessao) ||
            !podeSolicitarEstorno()
        ) {
            return;
        }

        cancelarTemporizador();

        mostrar("form-cancelamento", true);

        if (elementos["cancelamento-aceite"]) {
            elementos["cancelamento-aceite"].checked = false;
            elementos["cancelamento-aceite"].focus();
        }

        atualizarControles();
    }

    function fecharCancelamento() {
        if (estado.solicitandoEstorno) return;

        mostrar("form-cancelamento", false);

        if (elementos["cancelamento-aceite"]) {
            elementos["cancelamento-aceite"].checked = false;
        }

        atualizarControles();
        agendarConsulta();
    }

    // ======================================================
    // 15. IDEMPOTENCIA DO ESTORNO
    //
    // CORRECAO 06.16
    //
    // A mesma chave e reutilizada em novas tentativas.
    // O servidor deve possuir restricao de unicidade
    // e controle transacional por pagamento.
    // ======================================================

    function obterChaveEstorno() {
        if (estado.chaveEstorno) {
            return estado.chaveEstorno;
        }

        const chaveStorage =
            "cc_estorno_v1:" +
            AMBIENTE + ":" +
            estado.sessao.pagamento_id;

        let chave = null;

        try {
            chave = sessionStorage.getItem(chaveStorage);
        } catch {
            // Armazenamento indisponivel.
        }

        if (!chave || !UUID_REGEX.test(chave)) {
            if (
                !window.crypto ||
                typeof window.crypto.randomUUID !== "function"
            ) {
                throw erro("IDEMPOTENCIA_INDISPONIVEL");
            }

            chave = window.crypto.randomUUID();

            try {
                sessionStorage.setItem(chaveStorage, chave);
            } catch {
                // Mantem a chave em memoria.
            }
        }

        estado.chaveEstorno = chave;

        return chave;
    }

    // ======================================================
    // 16. VALIDAR RETORNO DA SOLICITACAO
    //
    // CORRECAO 06.15 E 06.19
    //
    // Sucesso significa pedido registrado.
    // Nao significa dinheiro devolvido.
    // ======================================================

    function validarRespostaEstorno(
        resposta,
        sessao,
        pagamento,
        chave
    ) {
        if (
            !resposta ||

            resposta.sucesso !== true ||

            resposta.versao !== "1.0.0" ||

            resposta.ambiente !== sessao.ambiente ||

            resposta.pagamento_id !== sessao.pagamento_id ||

            resposta.chave_idempotencia !== chave ||

            resposta.solicitacao_registrada !== true ||

            typeof resposta.estorno !== "object"
        ) {
            throw erro("RESPOSTA_ESTORNO_INVALIDA");
        }

        const registro = validarRegistroEstorno(
            resposta.estorno,
            pagamento
        );

        if (!registro) {
            throw erro("RESPOSTA_ESTORNO_INVALIDA");
        }

        return registro;
    }

    // ======================================================
    // 17. SOLICITAR CANCELAMENTO E ESTORNO
    //
    // CORRECAO 06.14
    //
    // O navegador envia uma solicitacao.
    // O servidor verifica:
    // - Token.
    // - Titularidade.
    // - Ambiente.
    // - Prazo legal.
    // - Valor original.
    // - Duplicidade.
    //
    // Nenhum valor de devolucao e definido
    // pelo navegador.
    // ======================================================

    async function solicitarEstorno(evento) {
        evento?.preventDefault();

        if (
            ocupado() ||
            !podeSolicitarEstorno() ||
            sessaoExpirada(estado.sessao)
        ) {
            return;
        }

        if (
            elementos["cancelamento-aceite"]?.checked !== true
        ) {
            texto(
                "feedback-acao",
                "Confirme que deseja solicitar o cancelamento."
            );

            return;
        }

        if (Date.now() < estado.bloqueadoAte) {
            texto(
                "feedback-acao",
                "Aguarde o intervalo de segurança."
            );

            return;
        }

        const sessao = estado.sessao;
        const pagamento = estado.resultado.pagamento;
        const geracao = estado.geracao;

        const motivo = String(
            elementos["cancelamento-motivo"]?.value || ""
        ).trim().slice(0, 500);

        let chave;

        try {
            chave = obterChaveEstorno();

        } catch {
            mensagemErro(
                "Não foi possível iniciar a solicitação",
                "Utilize nosso canal de atendimento para solicitar o cancelamento."
            );

            return;
        }

        cancelarTemporizador();
        limparMensagens();

        estado.solicitandoEstorno = true;

        const controlador = new AbortController();

        estado.controladorEstorno = controlador;

        elementos["pagamento-card"].setAttribute(
            "aria-busy",
            "true"
        );

        atualizarControles();

        texto(
            "feedback-acao",
            "Registrando solicitação de cancelamento..."
        );

        let atualizar = false;

        try {
            const resposta = await requisitar(
                CONFIG.endpoints.solicitarEstorno,

                {
                    acao: "solicitar_estorno",
                    ambiente: sessao.ambiente,
                    pagamento_id: sessao.pagamento_id,
                    token: sessao.token,
                    chave_idempotencia: chave,
                    motivo: motivo || null,
                    confirmacao_cancelamento: true
                },

                controlador
            );

            if (
                estado.suspenso ||
                estado.geracao !== geracao ||
                estado.sessao !== sessao
            ) {
                return;
            }

            if (sessaoExpirada(sessao)) {
                throw erro("SESSAO_EXPIRADA");
            }

            const registro = validarRespostaEstorno(
                resposta,
                sessao,
                pagamento,
                chave
            );

            // Nao altera o status financeiro original.
            // Uma nova consulta confirmara o resultado.

            estado.cancelamento = Object.freeze({
                ...estado.cancelamento,
                pode_solicitar: false,
                estorno: registro
            });

            mostrar("form-cancelamento", false);
            mostrar("btn-solicitar-estorno", false);

            if (registro.status === "concluido") {
                // A devolucao somente sera apresentada
                // como concluida apos nova consulta.

                texto(
                    "feedback-acao",
                    "Solicitação registrada. Verificando a situação da devolução."
                );

            } else {
                apresentarEstorno(registro);
            }

            mensagemAviso(
                "Solicitação registrada",

                "Protocolo: " + registro.protocolo +
                ". Acompanhe a situação da devolução nesta página."
            );

            atualizar = true;

        } catch (falha) {
            if (
                estado.suspenso ||
                estado.geracao !== geracao
            ) {
                return;
            }

            if (
                falha.codigo === "AUTORIZACAO_INVALIDA" ||
                falha.codigo === "SESSAO_EXPIRADA"
            ) {
                tratarErro(falha);
                return;
            }

            // A solicitacao pode ter sido registrada
            // mesmo quando a resposta falhar.
            // Preserva a chave de idempotencia.

            mensagemAviso(
                "Registro ainda não confirmado",

                "Não foi possível confirmar a solicitação. Atualize a situação antes de tentar novamente ou utilize o atendimento."
            );

            texto(
                "feedback-acao",
                "Não realize uma nova operação financeira."
            );

            atualizar = true;

        } finally {
            if (estado.controladorEstorno === controlador) {
                estado.controladorEstorno = null;
            }

            if (estado.geracao === geracao) {
                estado.solicitandoEstorno = false;

                elementos["pagamento-card"].setAttribute(
                    "aria-busy",
                    "false"
                );

                atualizarControles();

                if (
                    atualizar &&
                    !estado.encerrado &&
                    !estado.suspenso
                ) {
                    consultarPagamento();
                }
            }
        }
    }

    // ======================================================
    // 18. ACOMPANHAMENTO DO ESTORNO
    //
    // CORRECAO 06.17 E 06.18
    // ======================================================

    function apresentarEstorno(registro) {
        mostrar(
            "area-acompanhamento-estorno",
            Boolean(registro)
        );

        if (!registro) return;

        texto("estorno-protocolo", registro.protocolo);

        texto(
            "estorno-status",
            STATUS_ESTORNO[registro.status]
        );

        texto(
            "estorno-valor",
            moeda(registro.valor_centavos)
        );

        texto(
            "estorno-data",
            formatarData(registro.solicitado_em)
        );

        texto(
            "estorno-concluido-em",
            formatarData(registro.concluido_em)
        );

        const mensagens = {
            solicitado:
                "Seu pedido foi registrado.",

            em_analise:
                "O cancelamento está sendo conferido.",

            aprovado:
                "A devolução foi autorizada.",

            processando:
                "Aguardando confirmação do provedor financeiro.",

            concluido:
                "Devolução registrada como concluída pelo servidor.",

            recusado:
                "Entre em contato para receber esclarecimentos sobre a decisão.",

            falha:
                "A devolução precisa de conferência. Não solicite outra devolução sem verificar a situação.",

            revisao:
                "A situação está em revisão financeira."
        };

        texto(
            "estorno-mensagem",
            mensagens[registro.status]
        );

        if (elementos["area-acompanhamento-estorno"]) {
            elementos["area-acompanhamento-estorno"]
                .dataset.status = registro.status;
        }

        mostrar("btn-solicitar-estorno", false);
        mostrar("form-cancelamento", false);
    }

    // ======================================================
    // 19. WHATSAPP E ATENDIMENTO
    //
    // Nenhum token ou UUID de acesso enviado.
    // ======================================================

    function gerarWhatsApp(mensagem) {
        const telefone = String(
            CONFIG?.empresa?.whatsapp || ""
        ).replace(/\D/g, "");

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

    function configurarLink(id, url) {
        const elemento = elementos[id];

        if (!elemento) return;

        if (url) {
            elemento.href = url;
            elemento.target = "_blank";
            elemento.rel = "noopener noreferrer";
            mostrar(id, true);

        } else {
            elemento.removeAttribute("href");
            mostrar(id, false);
        }
    }

    function configurarWhatsApp(incluirProtocolo) {
        let mensagem =
            "Olá! Preciso de orientações sobre meu atendimento na Casa Contábil.";

        if (HOMOLOGACAO) {
            mensagem += "\nAmbiente: homologação.";
        }

        if (incluirProtocolo && estado.resultado) {
            mensagem +=
                "\nProtocolo: " +
                estado.resultado.protocolo;
        }

        configurarLink(
            "link-whatsapp",
            gerarWhatsApp(mensagem)
        );
    }

    function configurarLinkCancelamento() {
        let mensagem =
            "Olá! Gostaria de solicitar o cancelamento da minha contratação e verificar a devolução dos valores pagos.";

        if (HOMOLOGACAO) {
            mensagem += "\nAmbiente: homologação.";
        }

        if (estado.resultado) {
            mensagem +=
                "\nProtocolo: " +
                estado.resultado.protocolo;
        }

        configurarLink(
            "link-atendimento-cancelamento",
            gerarWhatsApp(mensagem)
        );
    }

    // ======================================================
    // 20. COPIAR PROTOCOLOS
    // ======================================================

    async function copiar(valor) {
        if (
            !valor ||
            ocupado() ||
            sessaoExpirada(estado.sessao)
        ) {
            return;
        }

        try {
            await navigator.clipboard.writeText(valor);

            texto(
                "feedback-acao",
                "Protocolo copiado."
            );

        } catch {
            texto(
                "feedback-acao",
                "Selecione e copie manualmente o protocolo."
            );
        }
    }

    function copiarProtocolo() {
        copiar(estado.resultado?.protocolo);
    }

    function copiarProtocoloEstorno() {
        copiar(estado.cancelamento?.estorno?.protocolo);
    }

    // ======================================================
    // 21. IMPRESSAO
    // ======================================================

    function imprimirConfirmacao() {
        if (
            ocupado() ||
            !pagamentoConfirmado() ||
            sessaoExpirada(estado.sessao)
        ) {
            return;
        }

        window.print();
    }

    // ======================================================
    // 22. SOLICITACAO FISCAL
    //
    // Nao emite NFS-e automaticamente.
    // ======================================================

    function solicitarNotaFiscal() {
        if (
            ocupado() ||
            !PRODUCAO ||
            !pagamentoConfirmado() ||
            sessaoExpirada(estado.sessao)
        ) {
            return;
        }

        const link = gerarWhatsApp(
            "Olá! Gostaria de solicitar orientações para emissão da nota fiscal." +
            "\nProtocolo: " +
            estado.resultado.protocolo
        );

        if (!link) {
            mensagemAviso(
                "Atendimento fiscal",
                "Canal de atendimento indisponível."
            );

            return;
        }

        window.open(
            link,
            "_blank",
            "noopener,noreferrer"
        );

        texto(
            "feedback-acao",
            "Envie sua solicitação pelo WhatsApp."
        );
    }

    // ======================================================
    // 23. CONSULTAS AUTOMATICAS
    //
    // Acompanha pagamentos e devolucoes.
    // ======================================================

    function cancelarTemporizador() {
        if (estado.temporizador !== null) {
            clearTimeout(estado.temporizador);
            estado.temporizador = null;
        }
    }

    function precisaAcompanhar() {
        const pagamento = estado.resultado?.pagamento;
        const estorno = estado.cancelamento?.estorno;

        return Boolean(
            pagamento &&
            (
                ["criando", "pendente"].includes(
                    pagamento.status
                ) ||

                (
                    estorno &&
                    ESTORNOS_EM_ANDAMENTO.includes(
                        estorno.status
                    )
                )
            )
        );
    }

    function agendarConsulta() {
        cancelarTemporizador();

        if (
            ocupado() ||
            !estado.sessao ||
            !estado.resultado
        ) {
            return;
        }

        if (sessaoExpirada(estado.sessao)) {
            removerSessao();
            apresentarSessaoIndisponivel();
            return;
        }

        if (
            elementos["form-cancelamento"] &&
            !elementos["form-cancelamento"].hidden
        ) {
            return;
        }

        if (!precisaAcompanhar()) {
            texto(
                "consulta-automatica",
                "Consulta automática finalizada."
            );

            return;
        }

        if (
            estado.consultas >=
            CONFIG.pagamento.limiteConsultas
        ) {
            texto(
                "consulta-automatica",
                "Limite automático atingido. Utilize o botão de atualização."
            );

            return;
        }

        if (document.hidden) {
            texto(
                "consulta-automatica",
                "Atualização automática pausada."
            );

            return;
        }

        const intervalo = Math.max(
            CONFIG.pagamento.intervaloConsultaMs,
            estado.bloqueadoAte - Date.now()
        );

        texto(
            "consulta-automatica",
            "Próxima consulta em " +
                Math.ceil(intervalo / 1000) +
                " segundos."
        );

        estado.temporizador = setTimeout(() => {
            estado.temporizador = null;

            if (!document.hidden && !ocupado()) {
                consultarPagamento();
            }

        }, intervalo);
    }

    // ======================================================
    // 24. TRATAMENTO DE ERROS
    // ======================================================

    function tratarErro(falha) {
        cancelarTemporizador();
        limparDadosFinanceiros();

        elementos["pagamento-card"].dataset.status =
            "erro";

        texto(
            "status-titulo",
            "Não foi possível consultar"
        );

        texto(
            "status-mensagem",
            "A situação financeira não pôde ser confirmada."
        );

        if (
            falha.codigo === "AUTORIZACAO_INVALIDA" ||
            falha.codigo === "SESSAO_EXPIRADA"
        ) {
            removerSessao();
            estado.encerrado = true;

            mensagemErro(
                "Autorização inválida ou expirada",
                "Entre em contato para obter uma nova autorização."
            );

            return;
        }

        if (falha.codigo === "LIMITE_REQUISICOES") {
            mensagemErro(
                "Limite de consultas atingido",
                "Aguarde antes de consultar novamente."
            );

            return;
        }

        if (falha.name === "AbortError") {
            mensagemErro(
                "Tempo de resposta excedido",
                "Tente atualizar a situação mais tarde."
            );

            return;
        }

        mensagemErro(
            "Consulta indisponível",
            "Verifique sua conexão ou entre em contato. Não realize outro pagamento ou estorno sem conferir a situação."
        );
    }

    // ======================================================
    // 25. EXECUTAR CONSULTA FINANCEIRA
    // ======================================================

    async function consultarPagamento() {
        if (ocupado() || !estado.sessao) {
            return;
        }

        if (sessaoExpirada(estado.sessao)) {
            tratarErro(erro("SESSAO_EXPIRADA"));
            atualizarControles();
            return;
        }

        if (Date.now() < estado.bloqueadoAte) {
            texto(
                "feedback-acao",
                "Aguarde o intervalo de segurança."
            );

            return;
        }

        cancelarTemporizador();
        limparMensagens();
        limparDadosFinanceiros();

        estado.consultas += 1;
        estado.ultimaConsulta = Date.now();

        const geracao = ++estado.geracao;
        const sessao = estado.sessao;

        carregando(true);

        texto(
            "carregamento-texto",
            "Consultando situação financeira..."
        );

        texto(
            "status-titulo",
            "Consultando pagamento"
        );

        texto(
            "status-mensagem",
            "Aguarde a confirmação do servidor."
        );

        elementos["pagamento-card"].dataset.status =
            "inicial";

        let sucesso = false;

        try {
            const resultado = await consultarServidor(sessao);

            if (
                estado.suspenso ||
                estado.encerrado ||
                estado.geracao !== geracao ||
                estado.sessao !== sessao
            ) {
                return;
            }

            if (sessaoExpirada(sessao)) {
                throw erro("SESSAO_EXPIRADA");
            }

            apresentarPagamento(resultado);

            sucesso = true;

        } catch (falha) {
            if (
                !estado.suspenso &&
                estado.geracao === geracao
            ) {
                tratarErro(falha);
            }

        } finally {
            if (estado.geracao === geracao) {
                carregando(false);

                if (sucesso) {
                    agendarConsulta();
                }
            }
        }
    }

    // ======================================================
    // 26. ATUALIZACAO MANUAL
    // ======================================================

    function atualizarManualmente() {
        if (ocupado() || !estado.sessao) {
            return;
        }

        const proxima = Math.max(
            estado.ultimaConsulta + 5000,
            estado.bloqueadoAte
        );

        if (Date.now() < proxima) {
            const segundos = Math.ceil(
                (proxima - Date.now()) / 1000
            );

            texto(
                "feedback-acao",
                "Aguarde " + segundos + " segundos."
            );

            return;
        }

        consultarPagamento();
    }

    // ======================================================
    // 27. SESSAO INDISPONIVEL
    // ======================================================

    function apresentarSessaoIndisponivel() {
        cancelarTemporizador();
        limparDadosFinanceiros();

        estado.encerrado = true;

        texto(
            "status-titulo",
            "Consulta protegida"
        );

        texto(
            "status-mensagem",
            "Não encontramos uma autorização válida."
        );

        mensagemAviso(
            "Autorização necessária",
            "Entre em contato com a Casa Contábil para consultar seu pagamento ou solicitar cancelamento."
        );

        configurarLinkCancelamento();

        mostrar("area-cancelamento", true);
        mostrar("carregamento", false);

        texto(
            "cancelamento-mensagem",
            "Utilize o atendimento para solicitar cancelamento."
        );

        atualizarControles();
    }

    // ======================================================
    // 28. CICLO DE VIDA DA PAGINA
    // ======================================================

    function suspenderPagina() {
        estado.suspenso = true;
        estado.geracao += 1;

        cancelarTemporizador();

        estado.controlador?.abort();
        estado.controladorEstorno?.abort();

        estado.controlador = null;
        estado.controladorEstorno = null;

        estado.consultando = false;
        estado.solicitandoEstorno = false;

        limparDadosFinanceiros();
        limparMensagens();

        carregando(false);
    }

    function restaurarPagina() {
        estado.suspenso = false;
        estado.encerrado = false;
        estado.sessao = recuperarSessao();
        estado.chaveEstorno = null;

        if (!estado.sessao) {
            apresentarSessaoIndisponivel();
            return;
        }

        atualizarControles();

        consultarPagamento();
    }

    // ======================================================
    // 29. EVENTOS
    // ======================================================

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

        elementos["btn-solicitar-estorno"]
            ?.addEventListener(
                "click",
                abrirCancelamento
            );

        elementos["btn-desistir-estorno"]
            ?.addEventListener(
                "click",
                fecharCancelamento
            );

        elementos["cancelamento-aceite"]
            ?.addEventListener(
                "change",
                atualizarControles
            );

        const formulario =
            elementos["form-cancelamento"];

        if (formulario?.tagName === "FORM") {
            formulario.addEventListener(
                "submit",
                solicitarEstorno
            );

        } else {
            elementos["btn-confirmar-estorno"]
                ?.addEventListener(
                    "click",
                    solicitarEstorno
                );
        }

        elementos["btn-atualizar-estorno"]
            ?.addEventListener(
                "click",
                atualizarManualmente
            );

        elementos["btn-copiar-protocolo-estorno"]
            ?.addEventListener(
                "click",
                copiarProtocoloEstorno
            );

        document.addEventListener(
            "visibilitychange",

            function () {
                if (document.hidden) {
                    cancelarTemporizador();
                    return;
                }

                if (
                    estado.sessao &&
                    sessaoExpirada(estado.sessao)
                ) {
                    estado.geracao += 1;

                    estado.controlador?.abort();
                    estado.controladorEstorno?.abort();

                    estado.consultando = false;
                    estado.solicitandoEstorno = false;

                    removerSessao();
                    apresentarSessaoIndisponivel();

                    return;
                }

                agendarConsulta();
            }
        );

        window.addEventListener(
            "pagehide",
            suspenderPagina
        );

        window.addEventListener(
            "pageshow",

            function (evento) {
                if (evento.persisted) {
                    restaurarPagina();
                }
            }
        );

        window.addEventListener(
            "beforeprint",

            function () {
                if (
                    !pagamentoConfirmado() ||
                    ocupado() ||
                    sessaoExpirada(estado.sessao)
                ) {
                    limparDadosFinanceiros();
                }
            }
        );
    }

    // ======================================================
    // 30. CONFIGURACAO VISUAL
    // ======================================================

    function configurarAmbienteVisual() {
        document.body.dataset.ambiente = AMBIENTE;

        elementos["aviso-ambiente"]
            .dataset.ambiente = AMBIENTE;

        texto(
            "aviso-ambiente",

            HOMOLOGACAO
                ? "AMBIENTE DE HOMOLOGAÇÃO — REGISTROS DE TESTE"
                : ""
        );

        mostrar("aviso-ambiente", HOMOLOGACAO);

        texto(
            "pagamento-ambiente",
            rotuloAmbiente()
        );

        texto(
            "btn-nota-fiscal",
            "Solicitar nota fiscal"
        );

        texto(
            "btn-solicitar-estorno",
            "Solicitar cancelamento e estorno"
        );

        texto(
            "btn-confirmar-estorno",
            "Confirmar solicitação"
        );
    }

    // ======================================================
    // 31. INICIALIZACAO
    // ======================================================

    function iniciar() {
        if (!localizarElementos()) {
            console.error(
                "Casa Contábil: estrutura de pagamento incompatível."
            );

            return;
        }

        limparMensagens();
        limparDadosFinanceiros();

        carregando(false);

        if (!validarConfiguracao()) {
            estado.encerrado = true;

            elementos["pagamento-card"]
                .dataset.status = "erro";

            texto(
                "status-titulo",
                "Consulta indisponível"
            );

            texto(
                "status-mensagem",
                "Configuração financeira não validada."
            );

            mensagemErro(
                "Configuração indisponível",
                "Não foi possível inicializar a consulta financeira com segurança."
            );

            atualizarControles();

            return;
        }

        configurarAmbienteVisual();
        registrarEventos();

        estado.sessao = recuperarSessao();

        if (!estado.sessao) {
            apresentarSessaoIndisponivel();
            return;
        }

        consultarPagamento();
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
   CASA CONTABIL
   FIM DO ARQUIVO pagamento.js
   VERSAO: 1.2.0

   CORRECOES:

   06.11 - Identificacao de pagamento Pix.
   06.12 - Consulta de elegibilidade.
   06.13 - Prazo de arrependimento pelo servidor.
   06.14 - Solicitacao de estorno.
   06.15 - Protocolo de cancelamento.
   06.16 - Chave de idempotencia.
   06.17 - Acompanhamento de devolucao.
   06.18 - Estados financeiros do estorno.
   06.19 - Validacao de autorizacao.
   06.20 - Contrato de integracao com Supabase.

   REGRAS:

   - Justificativa opcional.
   - Valor definido pelo servidor.
   - Prazo legal definido pelo servidor.
   - Nenhuma devolucao direta pelo navegador.
   - Nenhuma credencial administrativa.
   - Nenhum token na URL.
   - Nenhuma confirmacao financeira presumida.
   - Atendimento disponivel apos sete dias.
   - Separacao entre teste e producao.
   - Consulta independente de novas cobrancas.

   INTEGRACOES A IMPLEMENTAR:

   smooth-api:
   - Retornar bloco cancelamento.
   - Consultar situacao do estorno.

   solicitar-estorno:
   - Registrar pedido autorizado.
   - Validar direito de arrependimento.
   - Controlar duplicidade no banco.
   - Retornar protocolo.
   - Encaminhar processamento financeiro.

   quick-task:
   - Criar cobranca Pix.

   smart-action:
   - Confirmar pagamento e devolucao.

   FIM.
   ========================================================== */
