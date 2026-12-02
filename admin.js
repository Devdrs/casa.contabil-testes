
// ====================================================
// CASA CONTABIL
// PAINEL ADMINISTRATIVO - V1.0.0
// AMBIENTE DE HOMOLOGACAO
// ====================================================

const CONFIG = Object.freeze({

    versao: "1.0.0",

    versaoApi: "1.0.0",

    ambiente: "teste",

    origem:
        "https://devdrs.github.io",

    caminho:
        "/casa.contabil-testes/admin.html",

    paginaLogin:
        "/casa.contabil-testes/login.html",

    supabaseUrl:
        "https://fxpvnvhwmlmazxqbcgyj.supabase.co",

    supabaseKey:
        "sb_publishable_XDw3LhtIM9X8N9sRiDsoEA_mSwv0nzm",

    adminApi:
    "https://fxpvnvhwmlmazxqbcgyj.supabase.co/functions/v1/bright-function",

    sessao:
        "cc_admin_sessao_teste_v1",

    timeout: 15000,

    limitePagina: 50

});

// ====================================================
// ELEMENTOS
// ====================================================

const el = (id) => document.getElementById(id);

const DOM = {

    validacao: el("tela-validacao"),

    statusValidacao: el("status-validacao"),

    aplicacao: el("aplicacao"),

    nomeAdministrador: el("nome-administrador"),

    tituloPagina: el("titulo-pagina"),

    subtituloPagina: el("subtitulo-pagina"),

    dashboard: el("pagina-dashboard"),

    listagem: el("pagina-listagem"),

    tituloListagem: el("titulo-listagem"),

    descricaoListagem: el("descricao-listagem"),

    tabelaRecentes: el("tabela-recentes"),

    cabecalhoTabela: el("cabecalho-tabela"),

    corpoTabela: el("corpo-tabela"),

    totalRegistros: el("total-registros"),

    pesquisa: el("pesquisa"),

    mensagem: el("mensagem"),

    ultimaAtualizacao: el("ultima-atualizacao"),

    atualizar: el("botao-atualizar"),

    sair: el("botao-sair"),

    menu: el("menu-lateral"),

    alternarMenu: el("alternar-menu"),

    anterior: el("pagina-anterior"),

    proxima: el("proxima-pagina"),

    informacaoPagina: el("informacao-pagina")

};

let supabase = null;

let administrador = null;

let paginaAtual = "dashboard";

let numeroPagina = 1;

let totalRegistros = 0;

let registros = [];

let processando = false;

let encerrando = false;

let requisicaoAtiva = null;

// ====================================================
// CONFIGURACAO DAS PAGINAS
// ====================================================

const PAGINAS = Object.freeze({

    dashboard: {

        titulo: "Visão geral",

        descricao:
            "Acompanhamento do escritório"

    },

    solicitacoes: {

        titulo: "Solicitações",

        descricao:
            "Pedidos e serviços solicitados pelos clientes",

        colunas: [

            ["protocolo", "Protocolo"],

            ["cliente_id", "Cliente"],

            ["perfil_cliente", "Perfil"],

            ["status", "Situação"],

            ["valor_avulso_centavos", "Valor avulso"],

            ["valor_mensal_base_centavos", "Mensal estimado"],

            ["criado_em", "Recebimento"]

        ]

    },

    clientes: {

        titulo: "Clientes",

        descricao:
            "Identificadores dos clientes registrados no sistema",

        colunas: [

            ["id", "Código do cliente"]

        ]

    },

    financeiro: {

        titulo: "Financeiro",

        descricao:
            "Consulta de pagamentos exclusivamente de teste",

        colunas: [

            ["id", "Código do pagamento"],

            ["solicitacao_id", "Solicitação"],

            ["status", "Situação"],

            ["valor_centavos", "Valor de teste"],

            ["provedor", "Provedor"],

            ["metodo_pagamento", "Método"],

            ["confirmado_em", "Confirmação"],

            ["criado_em", "Criação"]

        ]

    }

});

const STATUS = Object.freeze({

    solicitado: "Recebido",

    em_analise: "Em análise",

    proposta_enviada: "Proposta enviada",

    proposta_aprovada: "Proposta aprovada",

    contratado: "Contratado",

    cancelado: "Cancelado",

    criando: "Em criação",

    pendente: "Pendente",

    confirmado: "Confirmado",

    recusado: "Recusado",

    estornado: "Estornado",

    revisao: "Em revisão"

});

const INDICADORES = Object.freeze({

    total_clientes:
        "total-clientes",

    total_solicitacoes:
        "total-solicitacoes",

    solicitacoes_recebidas:
        "solicitacoes-recebidas",

    solicitacoes_em_analise:
        "solicitacoes-analise",

    solicitacoes_contratadas:
        "solicitacoes-contratadas",

    pagamentos_confirmados_teste:
        "pagamentos-confirmados",

    pagamentos_pendentes_teste:
        "pagamentos-pendentes"

});

// ====================================================
// FORMATACAO
// ====================================================

const moedaBRL = new Intl.NumberFormat(

    "pt-BR",

    {
        style: "currency",
        currency: "BRL"
    }

);

function formatarMoeda(centavos) {

    if (centavos === null ||
        centavos === undefined) {

        return "—";

    }

    const valor = Number(centavos);

    if (!Number.isSafeInteger(valor) || valor < 0) {

        return "Valor inválido";

    }

    return moedaBRL.format(valor / 100);

}

function formatarData(valor) {

    if (!valor) {
        return "—";
    }

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) {
        return "—";
    }

    return data.toLocaleString("pt-BR", {

        timeZone: "America/Porto_Velho",

        dateStyle: "short",

        timeStyle: "short"

    });

}

function formatarCampo(campo, valor) {

    if (valor === null ||
        valor === undefined ||
        valor === "") {

        return "—";

    }

    if (campo.endsWith("_centavos")) {

        return formatarMoeda(valor);

    }

    if (campo.endsWith("_em")) {

        return formatarData(valor);

    }

    if (campo === "status") {

        return Object.hasOwn(STATUS, valor)
            ? STATUS[valor]
            : "Situação não reconhecida";

    }

    if (campo === "provedor" &&
        valor === "mercadopago") {

        return "Mercado Pago";

    }

    if (campo === "perfil_cliente") {

        const perfis = {

            pf: "Pessoa física",

            pj: "Pessoa jurídica",

            mei: "MEI",

            rural: "Produtor rural"

        };

        return Object.hasOwn(perfis, valor)
            ? perfis[valor]
            : String(valor);

    }

    return String(valor);

}

// ====================================================
// INTERFACE
// ====================================================

function informar(texto, tipo = "") {

    DOM.mensagem.textContent = texto;

    DOM.mensagem.className = "mensagem";

    if (tipo) {

        DOM.mensagem.classList.add(tipo);

    }

    DOM.mensagem.hidden = !texto;

}

function fecharMenu() {

    DOM.menu.classList.remove("aberto");

    DOM.alternarMenu.setAttribute(
        "aria-expanded",
        "false"
    );

}

function definirProcessamento(ativo) {

    processando = ativo;

    DOM.atualizar.disabled = ativo || encerrando;

    DOM.pesquisa.disabled = ativo || encerrando;

    DOM.atualizar.textContent = ativo
        ? "Consultando..."
        : "Atualizar dados";

    document.querySelectorAll("[data-pagina]")
        .forEach(botao => {

            botao.disabled = ativo || encerrando;

        });

    DOM.anterior.disabled =
        ativo || encerrando || numeroPagina <= 1;

    DOM.proxima.disabled =
        ativo ||
        encerrando ||
        numeroPagina >= Math.max(

            1,

            Math.ceil(
                totalRegistros / CONFIG.limitePagina
            )

        );

}

function limparDados() {

    registros = [];

    totalRegistros = 0;

    DOM.tabelaRecentes.replaceChildren();

    DOM.corpoTabela.replaceChildren();

    DOM.cabecalhoTabela.replaceChildren();

    DOM.totalRegistros.textContent = "—";

    DOM.informacaoPagina.textContent = "—";

    DOM.ultimaAtualizacao.textContent =
        "Aguardando consulta";

    Object.values(INDICADORES).forEach(id => {

        el(id).textContent = "—";

    });

}

function bloquearInterface(texto) {

    limparDados();

    administrador = null;

    DOM.nomeAdministrador.textContent =
        "Administrador";

    DOM.aplicacao.hidden = true;

    DOM.validacao.hidden = false;

    DOM.statusValidacao.textContent = texto;

}

// ====================================================
// REQUISICOES AUTENTICADAS
// ====================================================

async function consultarApi(acao, pagina = 1) {

    if (encerrando) {

        throw new Error("SESSAO_ENCERRADA");

    }

    const { data, error } =
        await supabase.auth.getSession();

    if (error || !data?.session?.access_token) {

        throw new Error("SESSAO_INVALIDA");

    }

    if (encerrando) {

        throw new Error("SESSAO_ENCERRADA");

    }

    const sessao = data.session;

    const controller = new AbortController();

    requisicaoAtiva = controller;

    const timer = setTimeout(

        () => controller.abort(),

        CONFIG.timeout

    );

    try {

        const resposta = await fetch(

            CONFIG.adminApi,

            {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json",

                    "Authorization":
                        `Bearer ${sessao.access_token}`,

                    "apikey":
                        CONFIG.supabaseKey

                },

                body: JSON.stringify({

                    acao,

                    ambiente: CONFIG.ambiente,

                    pagina

                }),

                credentials: "omit",

                cache: "no-store",

                redirect: "error",

                signal: controller.signal

            }

        );

        if (resposta.status === 401) {

            throw new Error("SESSAO_INVALIDA");

        }

        if (resposta.status === 403) {

            throw new Error("ACESSO_NEGADO");

        }

        if (resposta.status === 429) {

            throw new Error("LIMITE_REQUISICOES");

        }

        if (!resposta.ok) {

            throw new Error("API_INDISPONIVEL");

        }

        const dados = await resposta.json();

        if (

            dados.sucesso !== true ||

            dados.ambiente !== CONFIG.ambiente ||

            dados.versao !== CONFIG.versaoApi

        ) {

            throw new Error("RESPOSTA_INVALIDA");

        }

        if (encerrando) {

            throw new Error("SESSAO_ENCERRADA");

        }

        if (acao === "sessao") {

            if (

                dados.administrador?.ativo !== true ||

                dados.administrador?.usuario_id
                    !== sessao.user?.id ||

                typeof dados.administrador?.nome
                    !== "string"

            ) {

                throw new Error("ACESSO_NEGADO");

            }

        }

        return dados;

    } finally {

        clearTimeout(timer);

        if (requisicaoAtiva === controller) {

            requisicaoAtiva = null;

        }

    }

}

// ====================================================
// ENCERRAMENTO DE SESSAO
// ====================================================

async function encerrarSessao() {

    if (encerrando) {
        return;
    }

    encerrando = true;

    if (requisicaoAtiva) {

        requisicaoAtiva.abort();

    }

    bloquearInterface("Encerrando sessão...");

    try {

        if (supabase) {

            await supabase.auth.signOut({

                scope: "local"

            });

        }

    } catch {

        // Encerrar acesso local mesmo em caso
        // de indisponibilidade do servidor.

    } finally {

        sessionStorage.removeItem(CONFIG.sessao);

        window.location.replace(CONFIG.paginaLogin);

    }

}

// ====================================================
// TRATAMENTO DE ERROS
// ====================================================

function traduzirErro(erro) {

    if (erro.name === "AbortError") {

        return "A consulta excedeu o tempo limite.";

    }

    switch (erro.message) {

        case "API_INDISPONIVEL":

            return "O serviço administrativo está indisponível. Tente atualizar.";

        case "RESPOSTA_INVALIDA":

            return "A resposta da API não é compatível com esta versão.";

        case "LIMITE_REQUISICOES":

            return "Limite de requisições atingido. Aguarde alguns instantes.";

        default:

            return "Não foi possível concluir a consulta. Tente novamente.";

    }

}

async function tratarErro(erro) {

    if (encerrando) {
        return;
    }

    if (

        erro.message === "SESSAO_INVALIDA" ||

        erro.message === "ACESSO_NEGADO"

    ) {

        await encerrarSessao();

        return;

    }

    informar(traduzirErro(erro), "erro");

}

// ====================================================
// VALIDACAO DAS LISTAGENS
// ====================================================

function validarListagem(resposta, pagina) {

    if (

        !Array.isArray(resposta.dados) ||

        resposta.pagina !== pagina ||

        resposta.limite !== CONFIG.limitePagina ||

        !Number.isSafeInteger(resposta.total) ||

        resposta.total < 0 ||

        resposta.dados.length > CONFIG.limitePagina ||

        resposta.dados.some(item =>

            !item ||

            typeof item !== "object" ||

            Array.isArray(item)

        )

    ) {

        throw new Error("RESPOSTA_INVALIDA");

    }

    return resposta;

}

// ====================================================
// RENDERIZACAO SEGURA DE TABELAS
// ====================================================

function renderizarTabela(

    destino,

    dados,

    colunas

) {

    destino.replaceChildren();

    if (dados.length === 0) {

        const linha = document.createElement("tr");

        const celula = document.createElement("td");

        celula.colSpan = colunas.length;

        celula.className = "sem-registros";

        celula.textContent =
            "Nenhum registro encontrado.";

        linha.appendChild(celula);

        destino.appendChild(linha);

        return;

    }

    const fragmento =
        document.createDocumentFragment();

    dados.forEach(registro => {

        const linha =
            document.createElement("tr");

        colunas.forEach(([campo]) => {

            const celula =
                document.createElement("td");

            const valor = registro[campo];

            if (campo === "status") {

                const etiqueta =
                    document.createElement("span");

                etiqueta.className = "status";

                if (Object.hasOwn(STATUS, valor)) {

                    etiqueta.classList.add(valor);

                }

                etiqueta.textContent =
                    formatarCampo(campo, valor);

                celula.appendChild(etiqueta);

            } else {

                celula.textContent =
                    formatarCampo(campo, valor);

                if (

                    campo === "protocolo" ||

                    campo === "id"

                ) {

                    celula.classList.add("protocolo");

                }

            }

            linha.appendChild(celula);

        });

        fragmento.appendChild(linha);

    });

    destino.appendChild(fragmento);

}

function renderizarCabecalho(colunas) {

    DOM.cabecalhoTabela.replaceChildren();

    const linha = document.createElement("tr");

    colunas.forEach(([, titulo]) => {

        const th = document.createElement("th");

        th.scope = "col";

        th.textContent = titulo;

        linha.appendChild(th);

    });

    DOM.cabecalhoTabela.appendChild(linha);

}

// ====================================================
// DASHBOARD
// ====================================================

async function carregarDashboard() {

    const resposta = await consultarApi("dashboard");

    const indicadores = resposta.indicadores;

    if (

        !indicadores ||

        resposta.financeiro_real_habilitado !== false

    ) {

        throw new Error("RESPOSTA_INVALIDA");

    }

    for (const chave of Object.keys(INDICADORES)) {

        const valor = indicadores[chave];

        if (

            !Number.isSafeInteger(valor) ||

            valor < 0

        ) {

            throw new Error("RESPOSTA_INVALIDA");

        }

    }

    const recentes = validarListagem(

        await consultarApi("solicitacoes", 1),

        1

    );

    if (encerrando) {
        return;
    }

    Object.entries(INDICADORES)
        .forEach(([chave, id]) => {

            el(id).textContent =
                indicadores[chave].toLocaleString("pt-BR");

        });

    renderizarTabela(

        DOM.tabelaRecentes,

        recentes.dados.slice(0, 5),

        [

            ["protocolo", "Protocolo"],

            ["status", "Situação"],

            ["valor_avulso_centavos", "Valor"],

            ["criado_em", "Recebimento"]

        ]

    );

}

// ====================================================
// LISTAGENS
// ====================================================

function filtrarRegistros() {

    const termo = DOM.pesquisa.value

        .trim()

        .toLocaleLowerCase("pt-BR");

    const colunas = PAGINAS[paginaAtual]?.colunas;

    if (!colunas) {
        return;
    }

    const filtrados = registros.filter(registro => {

        return colunas.some(([campo]) => {

            return formatarCampo(

                campo,

                registro[campo]

            )

            .toLocaleLowerCase("pt-BR")

            .includes(termo);

        });

    });

    renderizarTabela(

        DOM.corpoTabela,

        filtrados,

        colunas

    );

    DOM.totalRegistros.textContent =

        `${totalRegistros.toLocaleString("pt-BR")} registros` +

        (termo
            ? ` • ${filtrados.length} nesta busca`
            : "");

}

async function carregarListagem() {

    const resposta = validarListagem(

        await consultarApi(
            paginaAtual,
            numeroPagina
        ),

        numeroPagina

    );

    if (

        paginaAtual === "financeiro" &&

        resposta.financeiro_real_habilitado !== false

    ) {

        throw new Error("RESPOSTA_INVALIDA");

    }

    if (encerrando) {
        return;
    }

    totalRegistros = resposta.total;

    registros = resposta.dados;

    const pagina = PAGINAS[paginaAtual];

    DOM.tituloListagem.textContent =
        pagina.titulo;

    DOM.descricaoListagem.textContent =
        pagina.descricao;

    renderizarCabecalho(pagina.colunas);

    filtrarRegistros();

    const totalPaginas = Math.max(

        1,

        Math.ceil(

            totalRegistros / CONFIG.limitePagina

        )

    );

    DOM.informacaoPagina.textContent =

        `Página ${numeroPagina} de ${totalPaginas}`;

}

// ====================================================
// NAVEGACAO
// ====================================================

async function abrirPagina(

    pagina,

    numero = 1

) {

    if (

        processando ||

        encerrando ||

        !administrador ||

        !Object.hasOwn(PAGINAS, pagina)

    ) {

        return;

    }

    if (

        !Number.isInteger(numero) ||

        numero < 1 ||

        numero > 10000

    ) {

        return;

    }

    definirProcessamento(true);

    limparDados();

    paginaAtual = pagina;

    numeroPagina = numero;

    DOM.pesquisa.value = "";

    DOM.tituloPagina.textContent =
        PAGINAS[pagina].titulo;

    DOM.subtituloPagina.textContent =
        PAGINAS[pagina].descricao;

    document.querySelectorAll(".menu-item")
        .forEach(botao => {

            const ativo =
                botao.dataset.pagina === pagina;

            botao.classList.toggle("ativo", ativo);

            if (ativo) {

                botao.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                botao.removeAttribute("aria-current");

            }

        });

    fecharMenu();

    DOM.dashboard.hidden = true;

    DOM.listagem.hidden = true;

    informar("Consultando dados do escritório...");

    try {

        if (pagina === "dashboard") {

            await carregarDashboard();

            if (!encerrando) {

                DOM.dashboard.hidden = false;

            }

        } else {

            await carregarListagem();

            if (!encerrando) {

                DOM.listagem.hidden = false;

            }

        }

        if (!encerrando) {

            DOM.ultimaAtualizacao.textContent =

                "Atualizado em " +

                formatarData(new Date().toISOString());

            informar("");

        }

    } catch (erro) {

        await tratarErro(erro);

    } finally {

        definirProcessamento(false);

    }

}

// ====================================================
// EVENTOS
// ====================================================

document.querySelectorAll("[data-pagina]")
    .forEach(botao => {

        botao.addEventListener("click", () => {

            abrirPagina(botao.dataset.pagina, 1);

        });

    });

DOM.atualizar.addEventListener("click", () => {

    abrirPagina(paginaAtual, numeroPagina);

});

DOM.sair.addEventListener("click", () => {

    encerrarSessao();

});

DOM.pesquisa.addEventListener("input", () => {

    if (!processando && !encerrando) {

        filtrarRegistros();

    }

});

DOM.anterior.addEventListener("click", () => {

    if (numeroPagina > 1) {

        abrirPagina(paginaAtual, numeroPagina - 1);

    }

});

DOM.proxima.addEventListener("click", () => {

    const totalPaginas = Math.ceil(

        totalRegistros / CONFIG.limitePagina

    );

    if (numeroPagina < totalPaginas) {

        abrirPagina(paginaAtual, numeroPagina + 1);

    }

});

DOM.alternarMenu.addEventListener("click", () => {

    const aberto =
        DOM.menu.classList.toggle("aberto");

    DOM.alternarMenu.setAttribute(

        "aria-expanded",

        String(aberto)

    );

});

// Impedir a exibicao de dados antigos ao
// restaurar a pagina pelo cache do navegador.

window.addEventListener("pageshow", event => {

    if (event.persisted) {

        bloquearInterface("Revalidando sessão...");

        window.location.reload();

    }

});

// ====================================================
// INICIALIZACAO
// ====================================================

async function iniciar() {

    try {

        if (

            window.location.origin !== CONFIG.origem ||

            window.location.pathname !== CONFIG.caminho

        ) {

            bloquearInterface(
                "Ambiente administrativo não autorizado."
            );

            return;

        }

        if (

            !CONFIG.supabaseKey.startsWith(
                "sb_publishable_"
            )

        ) {

            bloquearInterface(
                "Configuração pública inválida."
            );

            return;

        }

        const { createClient } = await import(

            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"

        );

        supabase = createClient(

            CONFIG.supabaseUrl,

            CONFIG.supabaseKey,

            {

                auth: {

                    storage: window.sessionStorage,

                    storageKey: CONFIG.sessao,

                    persistSession: true,

                    autoRefreshToken: true,

                    detectSessionInUrl: false

                }

            }

        );

        const { data, error } =
            await supabase.auth.getSession();

        if (error || !data?.session) {

            await encerrarSessao();

            return;

        }

        // A sessao armazenada nao concede acesso.
        // O servidor precisa autorizar o administrador.

        const resposta =
            await consultarApi("sessao");

        administrador = resposta.administrador;

        DOM.nomeAdministrador.textContent =
            administrador.nome;

        // Observar encerramentos de sessao.

        supabase.auth.onAuthStateChange(

            (evento) => {

                if (

                    evento === "SIGNED_OUT" &&

                    !encerrando

                ) {

                    encerrando = true;

                    requisicaoAtiva?.abort();

                    bloquearInterface(
                        "Sessão encerrada."
                    );

                    sessionStorage.removeItem(
                        CONFIG.sessao
                    );

                    window.location.replace(
                        CONFIG.paginaLogin
                    );

                }

            }

        );

        DOM.validacao.hidden = true;

        DOM.aplicacao.hidden = false;

        await abrirPagina("dashboard");

    } catch (erro) {

        if (

            erro.message === "SESSAO_INVALIDA" ||

            erro.message === "ACESSO_NEGADO"

        ) {

            await encerrarSessao();

            return;

        }

        bloquearInterface(

            "Não foi possível validar o acesso administrativo. Retorne ao login e tente novamente."

        );

    }

}

iniciar();

