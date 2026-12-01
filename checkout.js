
"use strict";

(() => {

    /* ==================================================
       CASA CONTABIL
       ARQUIVO: checkout.js
       VERSAO: 2.1.0
       AMBIENTE: HOMOLOGACAO

       DEPENDENCIAS:
       checkout.html v2.1.0
       checkout.css v1.1.0
       config.js
       ================================================== */

    const CONFIG = window.CC_CONFIG;

    const CHAVE_CARRINHO = "cc_carrinho_v2";

    const WHATSAPP = "5569993842735";

    const LIMITE_SERVICOS = 28;

    const $ = id => document.getElementById(id);

    const PERFIS = Object.freeze({
        pf: "Pessoa física",
        pj: "Pessoa jurídica",
        mei: "Microempreendedor Individual",
        rural: "Produtor rural"
    });

    const TIPOS = new Set([
        "gratuito",
        "fixo",
        "variavel",
        "sessao",
        "diagnostico",
        "mensal",
        "orcamento"
    ]);

    const ETAPAS = [
        "cadastro",
        "revisao",
        "pagamento",
        "confirmacao"
    ];

    const CODIGOS_PERMITIDOS = new Set([
        "mei-abertura",
        "mei-alteracao",
        "mei-baixa",
        "dasn",
        "dirpf",
        "ditr",
        "nfse",
        "nfe",
        "cnd",
        "consultoria",
        "tributaria",
        "planejamento",
        "rescisao",
        "abertura-sn",
        "abertura-lp",
        "abertura-lr",
        "alteracao",
        "baixa",
        "mensal",
        "regularizacao",
        "recuperacao-creditos",
        "balanco-retroativo",
        "escrituracao-retroativa",
        "revisao-fiscal",
        "diagnostico-endividamento",
        "reestruturacao"
    ]);

    /* ==================================================
       01. ESTADO DO CHECKOUT
       ================================================== */

    let itens = [];

    let dadosCliente = null;

    let etapaAtual = "cadastro";

    let assinaturaCarrinho = "";

    let carrinhoValido = false;

    let inicializado = false;

    /* ==================================================
       02. FUNCOES AUXILIARES
       ================================================== */

    function moeda(centavos) {

        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(centavos / 100);

    }

    function textoSeguro(valor, limite = 200) {

        if (typeof valor !== "string") {
            return "";
        }

        return valor
            .trim()
            .replace(/[\u0000-\u001F\u007F]/g, " ")
            .slice(0, limite);

    }

    function elemento(tag, texto = "", classe = "") {

        const el = document.createElement(tag);

        if (texto !== "") {
            el.textContent = texto;
        }

        if (classe) {
            el.className = classe;
        }

        return el;

    }

    function definirTexto(id, texto) {

        const el = $(id);

        if (el) {
            el.textContent = texto;
        }

    }

    function atualizarStatus(mensagem, tipo = "info") {

        const status = $("checkout-status");

        status.textContent = mensagem;

        status.dataset.status = tipo;

        status.hidden = false;

    }

    function mostrarErro(titulo, descricao) {

        definirTexto("checkout-erro-titulo", titulo);

        definirTexto("checkout-erro-descricao", descricao);

        $("checkout-erro").hidden = false;

    }

    function limparErro() {

        $("checkout-erro").hidden = true;

        definirTexto("checkout-erro-descricao", "");

    }

    function carregamento(ativo, mensagem = "") {

        $("checkout-carregamento").hidden = !ativo;

        if (mensagem) {

            definirTexto(
                "checkout-carregamento-texto",
                mensagem
            );

        }

    }

    /* ==================================================
       03. RECUPERACAO DO CARRINHO
       ================================================== */

    function lerArmazenamento() {

        try {

            const local = localStorage.getItem(
                CHAVE_CARRINHO
            );

            if (local !== null) {
                return local;
            }

        } catch {
            // Tenta o armazenamento da sessao.
        }

        try {

            return sessionStorage.getItem(
                CHAVE_CARRINHO
            );

        } catch {

            throw new Error(
                "Armazenamento indisponível."
            );

        }

    }

    function validarItem(item) {

        if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item)
        ) {
            throw new Error("Serviço inválido.");
        }

        if (!CODIGOS_PERMITIDOS.has(item.codigo)) {
            throw new Error("Serviço indisponível.");
        }

        if (!TIPOS.has(item.tipo)) {
            throw new Error("Modalidade inválida.");
        }

        if (item.ativo !== true) {
            throw new Error("Serviço desativado.");
        }

        if (
            !Number.isSafeInteger(item.preco) ||
            item.preco < 0 ||
            item.preco > 1000000000
        ) {
            throw new Error("Valor inválido.");
        }

        if (
            item.quantidade !== undefined &&
            item.quantidade !== 1
        ) {
            throw new Error("Quantidade inválida.");
        }

        if (
            typeof item.consultaPrevia !== "boolean" ||
            typeof item.pagamentoAntecipado !== "boolean"
        ) {
            throw new Error("Condição comercial inválida.");
        }

        if (
            item.tipo === "gratuito" &&
            item.preco !== 0
        ) {
            throw new Error("Valor gratuito inválido.");
        }

        if (
            ["fixo", "sessao", "mensal"].includes(item.tipo) &&
            item.preco <= 0
        ) {
            throw new Error("Preço inválido.");
        }

        const nome = textoSeguro(item.nome, 200);

        if (!nome) {
            throw new Error("Nome do serviço inválido.");
        }

        const documentos = Array.isArray(item.documentos)
            ? [...new Set(
                item.documentos
                    .map(d => textoSeguro(d, 200))
                    .filter(Boolean)
            )].slice(0, 50)
            : [];

        const documentosDisponiveis =
            Array.isArray(item.documentosDisponiveis)
                ? [...new Set(
                    item.documentosDisponiveis
                        .map(d => textoSeguro(d, 200))
                        .filter(d => documentos.includes(d))
                )]
                : [];

        const resultado = {

            codigo: item.codigo,

            nome,

            preco: item.preco,

            tipo: item.tipo,

            quantidade: 1,

            ativo: true,

            consultaPrevia: item.consultaPrevia,

            pagamentoAntecipado: false,

            escopoValidado: false,

            motivo: textoSeguro(item.motivo, 500),

            documentos,

            documentosDisponiveis

        };

        /* SIMULACAO DE HONORARIOS MENSAIS */

        if (item.tipo === "mensal") {

            const simulacao = item.dadosSimulacao;

            if (
                item.codigo !== "mensal" ||
                !simulacao ||
                typeof simulacao !== "object"
            ) {
                throw new Error(
                    "Simulação mensal inválida."
                );
            }

            const regime = textoSeguro(
                simulacao.regime,
                100
            );

            const faixa = textoSeguro(
                simulacao.faixa,
                150
            );

            const setor = textoSeguro(
                simulacao.setor,
                100
            );

            if (
                !regime ||
                !faixa ||
                !setor ||
                !Number.isInteger(simulacao.vinculos) ||
                simulacao.vinculos < 0 ||
                simulacao.vinculos > 10000
            ) {
                throw new Error(
                    "Dados da simulação inválidos."
                );
            }

            resultado.dadosSimulacao = {
                regime,
                faixa,
                setor,
                vinculos: simulacao.vinculos
            };

            resultado.consultaPrevia = true;

        }

        if (
            item.codigo === "mensal" &&
            item.tipo !== "mensal"
        ) {
            throw new Error(
                "Modalidade mensal incompatível."
            );
        }

        return resultado;

    }

    function carregarCarrinho() {

        const conteudo = lerArmazenamento();

        if (conteudo === null) {
            return [];
        }

        const dados = JSON.parse(conteudo);

        if (
            !Array.isArray(dados) ||
            dados.length > LIMITE_SERVICOS
        ) {
            throw new Error("Carrinho inválido.");
        }

        const codigos = new Set();

        return dados.map(item => {

            const validado = validarItem(item);

            if (codigos.has(validado.codigo)) {
                throw new Error(
                    "Serviço duplicado."
                );
            }

            codigos.add(validado.codigo);

            return validado;

        });

    }

    function identificarCarrinho(lista) {

        return JSON.stringify(
            [...lista].sort(
                (a, b) => a.codigo.localeCompare(b.codigo)
            )
        );

    }

    /* ==================================================
       04. REGRAS COMERCIAIS
       ================================================== */

    function calcularTotais() {

        const total = {

            avulso: 0,

            diagnostico: 0,

            analise: 0,

            mensal: 0,

            gratuitos: 0,

            pagavel: 0

        };

        for (const item of itens) {

            if (item.tipo === "gratuito") {

                total.gratuitos++;

                continue;

            }

            if (item.tipo === "mensal") {

                total.mensal += item.preco;

                continue;

            }

            if (item.tipo === "diagnostico") {

                total.diagnostico += item.preco;

                continue;

            }

            if (
                item.consultaPrevia ||
                ["variavel", "orcamento"].includes(item.tipo)
            ) {

                total.analise += item.preco;

                continue;

            }

            total.avulso += item.preco;

        }

        /*
         * Nenhum valor do navegador autoriza cobrança.
         * O valor pagável depende do servidor.
         */

        total.pagavel = 0;

        return total;

    }

    function descricaoPreco(item) {

        switch (item.tipo) {

            case "gratuito":
                return "Gratuito";

            case "mensal":
                return moeda(item.preco) + "/mês";

            case "orcamento":
                return item.preco > 0
                    ? "A partir de " + moeda(item.preco)
                    : "Sob orçamento";

            case "variavel":
            case "diagnostico":
                return "A partir de " + moeda(item.preco);

            case "sessao":
                return moeda(item.preco) + "/sessão";

            default:
                return moeda(item.preco);

        }

    }

    function situacaoServico(item) {

        if (item.tipo === "gratuito") {
            return "Serviço gratuito";
        }

        if (item.tipo === "mensal") {
            return "Honorários mensais estimados";
        }

        if (item.tipo === "diagnostico") {
            return "Diagnóstico profissional";
        }

        if (item.tipo === "orcamento") {
            return "Sujeito a orçamento";
        }

        if (
            item.consultaPrevia ||
            item.tipo === "variavel"
        ) {
            return "Sujeito à análise prévia";
        }

        if (item.tipo === "sessao") {
            return "Atendimento por sessão";
        }

        return "Serviço avulso";

    }

    /* ==================================================
       05. RESUMO LATERAL
       ================================================== */

    function criarLinhaServico(item) {

        const linha = elemento(
            "div",
            "",
            "cc-order-item"
        );

        const informacao = elemento("div");

        informacao.append(

            elemento(
                "strong",
                item.nome,
                "cc-order-item-name"
            ),

            elemento(
                "span",
                situacaoServico(item),
                "cc-order-item-description"
            )

        );

        const valor = elemento(

            "span",

            descricaoPreco(item),

            "cc-order-item-value"

        );

        linha.append(informacao, valor);

        return linha;

    }

    function renderizarLateral() {

        const destino = $("checkout-itens");

        destino.replaceChildren();

        if (!itens.length) {

            destino.append(
                elemento(
                    "p",
                    "Nenhum serviço selecionado."
                )
            );

        }

        for (const item of itens) {

            destino.append(
                criarLinhaServico(item)
            );

        }

        const total = calcularTotais();

        definirTexto(
            "total-avulso",
            moeda(total.avulso)
        );

        definirTexto(
            "total-diagnostico",
            moeda(total.diagnostico)
        );

        definirTexto(
            "total-sob-analise",
            moeda(total.analise)
        );

        definirTexto(
            "total-mensal",
            moeda(total.mensal)
        );

        definirTexto(
            "total-pagavel",
            moeda(0)
        );

    }

    /* ==================================================
       06. NAVEGACAO ENTRE ETAPAS
       ================================================== */

    function mostrarEtapa(etapa, rolar = true) {

        const permitidas = [
            ...ETAPAS,
            "carrinho-vazio"
        ];

        if (!permitidas.includes(etapa)) {
            return;
        }

        for (const nome of permitidas) {

            $("etapa-" + nome).hidden =
                nome !== etapa;

        }

        etapaAtual = etapa;

        const indice = ETAPAS.indexOf(etapa);

        ETAPAS.forEach((nome, posicao) => {

            const progresso = $(
                "progresso-" + nome
            );

            progresso.removeAttribute(
                "aria-current"
            );

            if (posicao < indice) {

                progresso.dataset.state =
                    "concluido";

            } else if (posicao === indice) {

                progresso.dataset.state =
                    "atual";

                progresso.setAttribute(
                    "aria-current",
                    "step"
                );

            } else {

                progresso.dataset.state =
                    "aguardando";

            }

        });

        if (rolar) {

            const secao = $("etapa-" + etapa);

            const reduzirMovimento =
                window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches;

            secao.scrollIntoView({
                behavior: reduzirMovimento
                    ? "auto"
                    : "smooth",
                block: "start"
            });

            const titulo = secao.querySelector("h2");

            if (titulo) {

                titulo.setAttribute("tabindex", "-1");

                titulo.focus({
                    preventScroll: true
                });

            }

        }

    }

    /* ==================================================
       07. PERFIL DO CLIENTE
       ================================================== */

    function atualizarPerfil() {

        const perfil = $("perfil").value;

        const empresarial = [
            "pj",
            "mei",
            "rural"
        ].includes(perfil);

        $("dados-empresa").hidden =
            !empresarial;

        $("dados-empresa").disabled =
            !empresarial;

        if (!empresarial) {

            $("razao_social").value = "";

            $("cnpj").value = "";

            $("cnpj").setCustomValidity("");

            $("cnpj").removeAttribute(
                "aria-invalid"
            );

        }

    }

    /* ==================================================
       08. VALIDACAO DO WHATSAPP
       ================================================== */

    function normalizarWhatsApp(valor) {

        if (
            typeof valor !== "string" ||
            !/^[0-9+()\s.-]+$/.test(valor)
        ) {
            return null;
        }

        let numero = valor.replace(/\D/g, "");

        if (
            [12, 13].includes(numero.length) &&
            numero.startsWith("55")
        ) {
            numero = numero.slice(2);
        }

        if (![10, 11].includes(numero.length)) {
            return null;
        }

        if (/^(\d)\1+$/.test(numero)) {
            return null;
        }

        const ddd = numero.slice(0, 2);

        const ddds = new Set([
            "11","12","13","14","15","16","17","18","19",
            "21","22","24","27","28",
            "31","32","33","34","35","37","38",
            "41","42","43","44","45","46","47","48","49",
            "51","53","54","55",
            "61","62","63","64","65","66","67","68","69",
            "71","73","74","75","77","79",
            "81","82","83","84","85","86","87","88","89",
            "91","92","93","94","95","96","97","98","99"
        ]);

        if (!ddds.has(ddd)) {
            return null;
        }

        const telefone = numero.slice(2);

        if (
            telefone.length === 9 &&
            !telefone.startsWith("9")
        ) {
            return null;
        }

        if (
            telefone.length === 8 &&
            !/^[2-5]/.test(telefone)
        ) {
            return null;
        }

        return "55" + numero;

    }

    function formatarWhatsApp(numero) {

        const normalizado =
            normalizarWhatsApp(numero);

        if (!normalizado) {
            return numero;
        }

        const nacional = normalizado.slice(2);

        const ddd = nacional.slice(0, 2);

        const telefone = nacional.slice(2);

        return "(" + ddd + ") " +
            telefone.slice(0, -4) +
            "-" +
            telefone.slice(-4);

    }

    /* ==================================================
       09. VALIDACAO DO CNPJ

       Suporte ao formato numerico e alfanumerico.
       Validacao estrutural e dos digitos verificadores.
       Nao substitui consulta cadastral oficial.
       ================================================== */

    function normalizarCNPJ(valor) {

        return valor
            .toUpperCase()
            .replace(/[.\-/\s]/g, "");

    }

    function calcularDigitoCNPJ(base, pesos) {

        let soma = 0;

        for (let i = 0; i < base.length; i++) {

            const valor = base.charCodeAt(i) - 48;

            soma += valor * pesos[i];

        }

        const resto = soma % 11;

        return resto < 2 ? 0 : 11 - resto;

    }

    function validarCNPJ(valor) {

        const cnpj = normalizarCNPJ(valor);

        if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) {
            return false;
        }

        if (/^(\d)\1{13}$/.test(cnpj)) {
            return false;
        }

        const base = cnpj.slice(0, 12);

        const primeiro = calcularDigitoCNPJ(
            base,
            [5,4,3,2,9,8,7,6,5,4,3,2]
        );

        const segundo = calcularDigitoCNPJ(
            base + primeiro,
            [6,5,4,3,2,9,8,7,6,5,4,3,2]
        );

        return cnpj.slice(-2) ===
            String(primeiro) + String(segundo);

    }

    function formatarCNPJ(valor) {

        const cnpj = normalizarCNPJ(valor);

        if (cnpj.length !== 14) {
            return valor;
        }

        return cnpj.slice(0, 2) + "." +
            cnpj.slice(2, 5) + "." +
            cnpj.slice(5, 8) + "/" +
            cnpj.slice(8, 12) + "-" +
            cnpj.slice(12);

    }

    /* ==================================================
       10. VALIDACAO DO FORMULARIO
       ================================================== */

    function limparErrosFormulario() {

        const campos = $("form-checkout")
            .querySelectorAll(
                "input, select, textarea"
            );

        campos.forEach(campo => {

            campo.setCustomValidity("");

            campo.removeAttribute("aria-invalid");

        });

    }

    function erroCampo(id, mensagem) {

        const campo = $(id);

        campo.setCustomValidity(mensagem);

        campo.setAttribute(
            "aria-invalid",
            "true"
        );

        campo.reportValidity();

        campo.focus();

        mostrarErro(
            "Confira os dados informados",
            mensagem
        );

        return null;

    }

    function obterDadosCliente() {

        limparErrosFormulario();

        const perfil = $("perfil").value;

        const nome = textoSeguro(
            $("nome").value,
            120
        );

        const email = textoSeguro(
            $("email").value,
            150
        );

        const whatsapp = normalizarWhatsApp(
            $("whatsapp").value
        );

        const cidade = textoSeguro(
            $("cidade_uf").value,
            100
        );

        if (!Object.hasOwn(PERFIS, perfil)) {

            return erroCampo(
                "perfil",
                "Selecione o perfil do cliente."
            );

        }

        if (nome.length < 3) {

            return erroCampo(
                "nome",
                "Informe seu nome completo."
            );

        }

        if (
            !email ||
            !$("email").validity.valid
        ) {

            return erroCampo(
                "email",
                "Informe um e-mail válido."
            );

        }

        if (!whatsapp) {

            return erroCampo(
                "whatsapp",
                "Informe um telefone válido com DDD."
            );

        }

        if (cidade.length < 3) {

            return erroCampo(
                "cidade_uf",
                "Informe sua cidade e estado."
            );

        }

        let razaoSocial = "";

        let cnpj = "";

        if (["pj", "mei", "rural"].includes(perfil)) {

            razaoSocial = textoSeguro(
                $("razao_social").value,
                150
            );

            const cnpjInformado =
                $("cnpj").value.trim();

            if (cnpjInformado) {

                if (!validarCNPJ(cnpjInformado)) {

                    return erroCampo(
                        "cnpj",
                        "Confira o CNPJ informado."
                    );

                }

                cnpj = normalizarCNPJ(
                    cnpjInformado
                );

            }

        }

        if (!$("form-checkout").reportValidity()) {
            return null;
        }

        return {

            perfil,

            nome,

            email,

            whatsapp,

            cidade_uf: cidade,

            razao_social: razaoSocial,

            cnpj,

            observacoes: textoSeguro(
                $("observacoes").value,
                1000
            )

        };

    }

    /* ==================================================
       11. RESUMO DO CLIENTE
       ================================================== */

    function adicionarCampoResumo(
        destino,
        rotulo,
        valor
    ) {

        const linha = elemento(
            "div",
            "",
            "cc-summary-item"
        );

        linha.append(

            elemento(
                "span",
                rotulo,
                "cc-summary-label"
            ),

            elemento(
                "strong",
                valor || "Não informado",
                "cc-summary-value"
            )

        );

        destino.append(linha);

    }

    function renderizarCliente() {

        const destino = $("resumo-cliente");

        destino.replaceChildren();

        if (!dadosCliente) {
            return;
        }

        const grade = elemento(
            "div",
            "",
            "cc-summary-grid"
        );

        adicionarCampoResumo(
            grade,
            "Perfil",
            PERFIS[dadosCliente.perfil]
        );

        adicionarCampoResumo(
            grade,
            "Nome",
            dadosCliente.nome
        );

        adicionarCampoResumo(
            grade,
            "E-mail",
            dadosCliente.email
        );

        adicionarCampoResumo(
            grade,
            "WhatsApp",
            formatarWhatsApp(
                dadosCliente.whatsapp
            )
        );

        adicionarCampoResumo(
            grade,
            "Cidade e estado",
            dadosCliente.cidade_uf
        );

        if (
            ["pj", "mei", "rural"]
                .includes(dadosCliente.perfil)
        ) {

            adicionarCampoResumo(
                grade,
                "Razão social",
                dadosCliente.razao_social
            );

            adicionarCampoResumo(
                grade,
                "CNPJ",
                dadosCliente.cnpj
                    ? formatarCNPJ(
                        dadosCliente.cnpj
                    )
                    : "Não informado"
            );

        }

        if (dadosCliente.observacoes) {

            adicionarCampoResumo(
                grade,
                "Informações adicionais",
                dadosCliente.observacoes
            );

        }

        destino.append(grade);

    }

    /* ==================================================
       12. REVISAO DOS SERVICOS
       ================================================== */

    function renderizarServicos() {

        const destino = $("resumo-servicos");

        destino.replaceChildren();

        for (const item of itens) {

            destino.append(
                criarLinhaServico(item)
            );

            if (item.dadosSimulacao) {

                const simulacao =
                    item.dadosSimulacao;

                const grade = elemento(
                    "div",
                    "",
                    "cc-summary-grid"
                );

                adicionarCampoResumo(
                    grade,
                    "Regime tributário",
                    simulacao.regime
                );

                adicionarCampoResumo(
                    grade,
                    "Faixa de faturamento",
                    simulacao.faixa
                );

                adicionarCampoResumo(
                    grade,
                    "Setor",
                    simulacao.setor
                );

                adicionarCampoResumo(
                    grade,
                    "Vínculos informados",
                    String(simulacao.vinculos)
                );

                destino.append(grade);

            }

        }

    }

    /* ==================================================
       13. REVISAO FINANCEIRA
       ================================================== */

    function renderizarFinanceiro() {

        const destino = $("resumo-financeiro");

        destino.replaceChildren();

        const total = calcularTotais();

        const grade = elemento(
            "div",
            "",
            "cc-summary-grid"
        );

        adicionarCampoResumo(
            grade,
            "Serviços avulsos",
            moeda(total.avulso)
        );

        adicionarCampoResumo(
            grade,
            "Diagnósticos",
            moeda(total.diagnostico)
        );

        adicionarCampoResumo(
            grade,
            "Valores sob análise",
            moeda(total.analise)
        );

        adicionarCampoResumo(
            grade,
            "Honorários mensais estimados",
            moeda(total.mensal)
        );

        adicionarCampoResumo(
            grade,
            "Serviços gratuitos",
            String(total.gratuitos)
        );

        adicionarCampoResumo(
            grade,
            "Pagamento imediato autorizado",
            moeda(0)
        );

        destino.append(grade);

        destino.append(
            elemento(
                "p",
                "Os valores são estimativas e dependem de validação pelo servidor."
            )
        );

    }

    /* ==================================================
       14. DOCUMENTACAO POR SERVICO
       ================================================== */

    function renderizarDocumentos() {

        const destino = $("resumo-documentos");

        destino.replaceChildren();

        for (const item of itens) {

            const grupo = elemento(
                "div",
                "",
                "cc-document-group"
            );

            grupo.append(
                elemento("h4", item.nome)
            );

            if (!item.documentos.length) {

                grupo.append(
                    elemento(
                        "p",
                        "Documentação a confirmar após análise profissional."
                    )
                );

                destino.append(grupo);

                continue;

            }

            const lista = elemento(
                "ul",
                "",
                "cc-document-list"
            );

            for (const documento of item.documentos) {

                const possui =
                    item.documentosDisponiveis
                        .includes(documento);

                const situacao = possui
                    ? " — Cliente informou possuir"
                    : " — A providenciar";

                lista.append(
                    elemento(
                        "li",
                        documento + situacao
                    )
                );

            }

            grupo.append(lista);

            destino.append(grupo);

        }

        destino.append(
            elemento(
                "p",
                "A indicação de posse não representa recebimento ou conferência dos documentos."
            )
        );

    }

    /* ==================================================
       15. CONFERENCIA DO CARRINHO
       ================================================== */

    function conferirCarrinhoAtual() {

        try {

            const atualizado =
                carregarCarrinho();

            const assinatura =
                identificarCarrinho(atualizado);

            if (
                assinatura !== assinaturaCarrinho ||
                !carrinhoValido
            ) {

                itens = atualizado;

                assinaturaCarrinho = assinatura;

                carrinhoValido = true;

                dadosCliente = null;

                $("aceite-termos").checked = false;

                $("btn-pagamento").disabled = true;

                $("btn-confirmar").disabled = true;

                renderizarLateral();

                configurarWhatsApp();

                if (!itens.length) {

                    apresentarCarrinhoVazio();

                } else {

                    mostrarEtapa("cadastro");

                    atualizarBotaoRevisao();

                    atualizarStatus(
                        "O carrinho foi atualizado. Revise novamente sua solicitação."
                    );

                }

                return false;

            }

            return itens.length > 0;

        } catch {

            apresentarCarrinhoInvalido();

            return false;

        }

    }

    /* ==================================================
       16. CONTROLE DO BOTAO DE REVISAO
       ================================================== */

    function atualizarBotaoRevisao() {

        const disponivel =
            carrinhoValido &&
            itens.length > 0;

        /*
         * O botão permite iniciar a validação.
         * Dados inválidos impedem o avanço.
         */

        $("btn-revisar").disabled =
            !disponivel;

    }

    /* ==================================================
       17. AVANCAR PARA REVISAO
       ================================================== */

    function revisar(evento) {

        evento.preventDefault();

        limparErro();

        if (etapaAtual !== "cadastro") {
            return;
        }

        if (!conferirCarrinhoAtual()) {
            return;
        }

        const cliente = obterDadosCliente();

        if (!cliente) {
            return;
        }

        /*
         * Dados pessoais permanecem somente
         * na memória da página.
         */

        dadosCliente = cliente;

        renderizarCliente();

        renderizarServicos();

        renderizarFinanceiro();

        renderizarDocumentos();

        $("aceite-termos").checked = false;

        atualizarAceite();

        atualizarStatus(
            "Confira seus dados e serviços antes de continuar."
        );

        mostrarEtapa("revisao");

    }

    /* ==================================================
       18. ACEITE DOS TERMOS
       ================================================== */

    function atualizarAceite() {

        const aceito =
            $("aceite-termos").checked;

        $("btn-pagamento").disabled =
            !aceito ||
            !dadosCliente ||
            !carrinhoValido ||
            !itens.length;

    }

    /* ==================================================
       19. VOLTAR PARA CADASTRO
       ================================================== */

    function voltarCadastro() {

        limparErro();

        dadosCliente = null;

        $("aceite-termos").checked = false;

        $("btn-pagamento").disabled = true;

        $("btn-confirmar").disabled = true;

        mostrarEtapa("cadastro");

        atualizarStatus(
            "Você pode corrigir seus dados antes de continuar."
        );

        atualizarBotaoRevisao();

    }

    /* ==================================================
       20. FORMALIZACAO DA SOLICITACAO
       ================================================== */

    function abrirPagamento() {

        limparErro();

        if (etapaAtual !== "revisao") {
            return;
        }

        if (!conferirCarrinhoAtual()) {
            return;
        }

        if (
            !dadosCliente ||
            !$("aceite-termos").checked
        ) {

            mostrarErro(
                "Aceite necessário",
                "Leia e aceite os termos antes de continuar."
            );

            return;

        }

        definirTexto(
            "valor-pagamento",
            moeda(0)
        );

        $("metodos-pagamento").hidden = true;

        $("metodos-pagamento").disabled = true;

        const exigeAnalise = itens.some(item =>

            item.consultaPrevia ||

            [
                "diagnostico",
                "mensal",
                "variavel",
                "orcamento"
            ].includes(item.tipo)

        );

        $("aviso-analise-previa").hidden =
            !exigeAnalise;

        definirTexto(
            "mensagem-pagamento",
            "Sua revisão foi concluída. O registro online ainda depende da integração com o servidor. Nenhum pedido ou pagamento foi registrado."
        );

        $("mensagem-pagamento").dataset.status =
            "info";

        $("btn-confirmar").disabled = true;

        definirTexto(
            "btn-confirmar",
            "Registro online indisponível"
        );

        $("btn-ir-pagamento").hidden = true;

        $("btn-ir-pagamento").disabled = true;

        $("btn-acompanhar-pagamento").hidden = true;

        $("btn-copiar-protocolo").disabled = true;

        configurarWhatsApp();

        mostrarEtapa("pagamento");

        atualizarStatus(
            "Revisão concluída. Nenhum pagamento autorizado."
        );

    }

    /* ==================================================
       21. VOLTAR PARA REVISAO
       ================================================== */

    function voltarRevisao() {

        limparErro();

        if (!conferirCarrinhoAtual()) {
            return;
        }

        if (!dadosCliente) {

            voltarCadastro();

            return;

        }

        $("btn-confirmar").disabled = true;

        renderizarCliente();

        renderizarServicos();

        renderizarFinanceiro();

        renderizarDocumentos();

        mostrarEtapa("revisao");

        atualizarAceite();

        atualizarStatus(
            "Confira novamente sua solicitação."
        );

    }

    /* ==================================================
       22. PROTECAO FINANCEIRA
       ================================================== */

    function bloquearPagamento(evento) {

        if (evento) {
            evento.preventDefault();
        }

        $("btn-confirmar").disabled = true;

        $("btn-ir-pagamento").disabled = true;

        mostrarErro(
            "Pagamento indisponível",
            "A cobrança depende de autorização do servidor. Nenhum pagamento foi iniciado."
        );

    }

    /* ==================================================
       23. ATENDIMENTO PELO WHATSAPP
       ================================================== */

    function configurarWhatsApp() {

        const total = calcularTotais();

        const linhas = [

            "Olá! Gostaria de atendimento da Casa Contábil.",

            "",

            "Serviços de meu interesse:"

        ];

        if (!itens.length) {

            linhas.push(
                "Gostaria de conhecer os serviços disponíveis."
            );

        }

        for (const item of itens) {

            linhas.push(
                "- " + item.nome +
                ": " + descricaoPreco(item)
            );

        }

        if (itens.length) {

            linhas.push(

                "",

                "Resumo estimado:",

                "Avulsos: " + moeda(total.avulso),

                "Diagnósticos: " +
                    moeda(total.diagnostico),

                "Sob análise: " +
                    moeda(total.analise),

                "Mensalidade estimada: " +
                    moeda(total.mensal),

                "",

                "Gostaria de confirmar as condições e receber orientações."

            );

        }

        /*
         * Nenhum dado pessoal preenchido no formulário
         * é incluído automaticamente na URL.
         */

        const mensagem = linhas.join("\n");

        const url =
            "https://wa.me/" +
            WHATSAPP +
            "?text=" +
            encodeURIComponent(mensagem);

        $("link-whatsapp").href = url;

        $("link-whatsapp-confirmacao").href = url;

    }

    /* ==================================================
       24. CARRINHO VAZIO OU INVALIDO
       ================================================== */

    function apresentarCarrinhoVazio() {

        itens = [];

        dadosCliente = null;

        $("btn-revisar").disabled = true;

        $("btn-pagamento").disabled = true;

        $("btn-confirmar").disabled = true;

        $("aceite-termos").checked = false;

        renderizarLateral();

        configurarWhatsApp();

        mostrarEtapa(
            "carrinho-vazio",
            false
        );

        atualizarStatus(
            "Selecione os serviços que deseja contratar."
        );

    }

    function apresentarCarrinhoInvalido() {

        carrinhoValido = false;

        apresentarCarrinhoVazio();

        mostrarErro(

            "Não foi possível recuperar os serviços",

            "Volte à central de serviços e refaça sua seleção."

        );

        atualizarStatus(
            "O carrinho precisa ser revisado.",
            "erro"
        );

    }

    /* ==================================================
       25. CONFIGURACAO DOS EVENTOS
       ================================================== */

    function configurarEventos() {

        $("form-checkout").addEventListener(
            "submit",
            revisar
        );

        $("perfil").addEventListener(
            "change",
            atualizarPerfil
        );

        $("aceite-termos").addEventListener(
            "change",
            atualizarAceite
        );

        $("btn-voltar-cadastro").addEventListener(
            "click",
            voltarCadastro
        );

        $("btn-pagamento").addEventListener(
            "click",
            abrirPagamento
        );

        $("btn-voltar-revisao").addEventListener(
            "click",
            voltarRevisao
        );

        $("btn-confirmar").addEventListener(
            "click",
            bloquearPagamento
        );

        $("btn-ir-pagamento").addEventListener(
            "click",
            bloquearPagamento
        );

        /* LIMPEZA DE ERROS AO DIGITAR */

        $("form-checkout").addEventListener(
            "input",
            evento => {

                const campo = evento.target;

                if (
                    typeof campo.setCustomValidity ===
                    "function"
                ) {

                    campo.setCustomValidity("");

                    campo.removeAttribute(
                        "aria-invalid"
                    );

                }

                limparErro();

                dadosCliente = null;

                $("aceite-termos").checked = false;

                $("btn-pagamento").disabled = true;

            }
        );

        /* FORMATACAO DO TELEFONE */

        $("whatsapp").addEventListener(
            "blur",
            () => {

                $("whatsapp").value =
                    formatarWhatsApp(
                        $("whatsapp").value
                    );

            }
        );

        /* FORMATACAO DO CNPJ */

        $("cnpj").addEventListener(
            "blur",
            () => {

                $("cnpj").value =
                    formatarCNPJ(
                        $("cnpj").value
                    );

            }
        );

        /* ALTERACAO DO CARRINHO EM OUTRA ABA */

        window.addEventListener(
            "storage",
            evento => {

                if (
                    evento.key === CHAVE_CARRINHO ||
                    evento.key === null
                ) {

                    conferirCarrinhoAtual();

                }

            }
        );

        /* RETORNO PELO HISTORICO DO NAVEGADOR */

        window.addEventListener(
            "pageshow",
            evento => {

                if (
                    inicializado &&
                    evento.persisted
                ) {

                    conferirCarrinhoAtual();

                }

            }
        );

    }

    /* ==================================================
       26. VALIDACAO DA INTERFACE
       ================================================== */

    function validarInterface() {

        const obrigatorios = [

            "checkout-status",

            "checkout-erro",
            "checkout-erro-titulo",
            "checkout-erro-descricao",

            "checkout-carregamento",
            "checkout-carregamento-texto",

            "etapa-carrinho-vazio",
            "etapa-cadastro",
            "etapa-revisao",
            "etapa-pagamento",
            "etapa-confirmacao",

            "progresso-cadastro",
            "progresso-revisao",
            "progresso-pagamento",
            "progresso-confirmacao",

            "form-checkout",

            "perfil",
            "nome",
            "email",
            "whatsapp",
            "cidade_uf",

            "dados-empresa",
            "razao_social",
            "cnpj",
            "observacoes",

            "btn-revisar",

            "resumo-cliente",
            "resumo-servicos",
            "resumo-financeiro",
            "resumo-documentos",

            "aceite-termos",

            "btn-voltar-cadastro",
            "btn-pagamento",

            "valor-pagamento",
            "mensagem-pagamento",
            "metodos-pagamento",
            "aviso-analise-previa",

            "btn-voltar-revisao",
            "btn-confirmar",

            "btn-copiar-protocolo",
            "btn-ir-pagamento",
            "btn-acompanhar-pagamento",

            "checkout-itens",

            "total-avulso",
            "total-diagnostico",
            "total-sob-analise",
            "total-mensal",
            "total-pagavel",

            "link-whatsapp",
            "link-whatsapp-confirmacao"

        ];

        const ausentes = obrigatorios.filter(
            id => !$(id)
        );

        if (ausentes.length) {

            console.error(
                "Checkout: elementos HTML ausentes.",
                ausentes
            );

            definirTexto(
                "checkout-status",
                "Interface temporariamente indisponível. Atualize a página."
            );

            return false;

        }

        return true;

    }

    /* ==================================================
       27. INICIALIZACAO DO CHECKOUT
       ================================================== */

    function iniciar() {

        if (inicializado) {
            return;
        }

        /*
         * Impede envio nativo do formulário
         * mesmo se a inicialização falhar.
         */

        const formulario = $("form-checkout");

        if (formulario) {

            formulario.addEventListener(
                "submit",
                evento => evento.preventDefault()
            );

        }

        if (!validarInterface()) {
            return;
        }

        inicializado = true;

        $("btn-revisar").disabled = true;

        $("btn-pagamento").disabled = true;

        $("btn-confirmar").disabled = true;

        $("btn-copiar-protocolo").disabled = true;

        $("btn-ir-pagamento").disabled = true;

        $("btn-ir-pagamento").hidden = true;

        $("btn-acompanhar-pagamento").hidden = true;

        $("metodos-pagamento").disabled = true;

        $("metodos-pagamento").hidden = true;

        $("aceite-termos").checked = false;

        dadosCliente = null;

        configurarEventos();

        atualizarPerfil();

        limparErro();

        carregamento(false);

        /* VALIDACAO DO AMBIENTE */

        if (
            !CONFIG ||
            CONFIG.ambiente !== "teste" ||
            CONFIG.pagamento?.habilitado !== false ||
            CONFIG.pagamento?.producaoHabilitado === true ||
            CONFIG.pagamento?.producaoHabilitada !== false ||
            CONFIG.seguranca?.permitirPagamentoReal !== false
        ) {

            mostrarErro(

                "Ambiente indisponível",

                "A configuração de homologação precisa ser conferida."

            );

            atualizarStatus(
                "Checkout bloqueado por segurança.",
                "erro"
            );

            return;

        }

        /* RECUPERACAO DO PEDIDO */

        try {

            itens = carregarCarrinho();

            assinaturaCarrinho =
                identificarCarrinho(itens);

            carrinhoValido = true;

        } catch {

            apresentarCarrinhoInvalido();

            return;

        }

        renderizarLateral();

        configurarWhatsApp();

        if (!itens.length) {

            apresentarCarrinhoVazio();

            return;

        }

        mostrarEtapa(
            "cadastro",
            false
        );

        atualizarBotaoRevisao();

        const quantidade = itens.length;

        atualizarStatus(

            quantidade === 1

                ? "1 serviço selecionado. Preencha seus dados para continuar."

                : quantidade +
                    " serviços selecionados. Preencha seus dados para continuar."

        );

        console.info(
            "Casa Contábil — Checkout v2.1.0 inicializado."
        );

    }

    /* ==================================================
       28. EXECUCAO
       ================================================== */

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
   FIM - CHECKOUT.JS

   CASA CONTABIL
   VERSAO: 2.1.0

   IMPLEMENTADO:
   - Recuperacao do carrinho
   - Validacao estrutural dos servicos
   - Resumo financeiro estimado
   - Cadastro do cliente
   - Validacao de telefone e CNPJ
   - Revisao dos servicos
   - Revisao dos documentos
   - Aceite dos termos
   - Navegacao entre etapas
   - Atendimento pelo WhatsApp

   PENDENTE:
   - Registro efetivo no Supabase
   - Validacao comercial pelo servidor
   - Protocolo individual
   - Autorizacao financeira
   - Encaminhamento ao Mercado Pago

   PAGAMENTOS REAIS DESATIVADOS
   ================================================== */
