
"use strict";

(() => {

    /* ==================================================
       CASA CONTABIL
       ARQUIVO: checkout.js
       VERSAO: 3.0.0
       AMBIENTE: HOMOLOGACAO

       DEPENDENCIAS:
       config.js v2.4.0
       checkout.html v3.0.0
       checkout.css v1.2.0
       smart-responder v2.0.0

       PAGAMENTOS REAIS DESATIVADOS
       ================================================== */

    const CONFIG = window.CC_CONFIG;

    const $ = id => document.getElementById(id);

    const CHAVE_CARRINHO = "cc_carrinho_v2";

    const WHATSAPP = "5569993842735";

    const VERSAO = "3.0.0";

    const ETAPAS = [
        "cadastro",
        "revisao",
        "pagamento",
        "confirmacao"
    ];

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

    const CODIGOS = new Set([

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

    let ambienteValido = false;

    let enviando = false;

    let concluido = false;

    let protocolo = null;

    let chaveIdempotencia = null;

    let assinaturaSolicitacao = null;

    let solicitacaoPendente = null;

    let resultadoIncerto = false;

    let aguardarAte = 0;

    /* ESTADO DO TURNSTILE */

    let widgetId = null;

    let tokenCaptcha = null;

    let tokenGeradoEm = 0;

    let promessaScript = null;

    let geracaoWidget = 0;

    let temporizadorCaptcha = null;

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

        definirTexto("checkout-status", mensagem);

        $("checkout-status").dataset.status = tipo;

        $("checkout-status").hidden = false;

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
            // Tenta armazenamento de sessao.
        }

        return sessionStorage.getItem(
            CHAVE_CARRINHO
        );

    }

    function validarItem(item) {

        if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item)
        ) {

            throw new Error("ITEM_INVALIDO");

        }

        if (
            !CODIGOS.has(item.codigo) ||
            !TIPOS.has(item.tipo) ||
            item.ativo !== true
        ) {

            throw new Error("SERVICO_INDISPONIVEL");

        }

        if (
            !Number.isSafeInteger(item.preco) ||
            item.preco < 0 ||
            item.preco > 1000000000
        ) {

            throw new Error("VALOR_INVALIDO");

        }

        if (
            item.quantidade !== undefined &&
            item.quantidade !== 1
        ) {

            throw new Error("QUANTIDADE_INVALIDA");

        }

        if (
            typeof item.consultaPrevia !== "boolean" ||
            typeof item.pagamentoAntecipado !== "boolean"
        ) {

            throw new Error("CONDICAO_INVALIDA");

        }

        if (
            item.tipo === "gratuito" &&
            item.preco !== 0
        ) {

            throw new Error("VALOR_GRATUITO_INVALIDO");

        }

        if (
            ["fixo", "sessao", "mensal"].includes(item.tipo) &&
            item.preco <= 0
        ) {

            throw new Error("PRECO_INVALIDO");

        }

        const nome = textoSeguro(item.nome, 200);

        if (!nome) {

            throw new Error("NOME_INVALIDO");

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

        /* SIMULACAO MENSAL */

        if (item.tipo === "mensal") {

            const s = item.dadosSimulacao;

            if (
                item.codigo !== "mensal" ||
                !s ||
                typeof s !== "object"
            ) {

                throw new Error("SIMULACAO_INVALIDA");

            }

            const regime = textoSeguro(s.regime, 100);

            const faixa = textoSeguro(s.faixa, 150);

            const setor = textoSeguro(s.setor, 100);

            if (
                !regime ||
                !faixa ||
                !setor ||
                !Number.isInteger(s.vinculos) ||
                s.vinculos < 0 ||
                s.vinculos > 10000
            ) {

                throw new Error("DADOS_MENSAIS_INVALIDOS");

            }

            resultado.dadosSimulacao = {

                regime,

                faixa,

                setor,

                vinculos: s.vinculos

            };

            resultado.consultaPrevia = true;

        }

        if (
            item.codigo === "mensal" &&
            item.tipo !== "mensal"
        ) {

            throw new Error("MODALIDADE_INVALIDA");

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
            dados.length > CONFIG.checkout.limiteServicos
        ) {

            throw new Error("CARRINHO_INVALIDO");

        }

        const codigos = new Set();

        return dados.map(item => {

            const validado = validarItem(item);

            if (codigos.has(validado.codigo)) {

                throw new Error("SERVICO_DUPLICADO");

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
       04. REGRAS FINANCEIRAS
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

            } else if (item.tipo === "mensal") {

                total.mensal += item.preco;

            } else if (item.tipo === "diagnostico") {

                total.diagnostico += item.preco;

            } else if (

                item.consultaPrevia ||

                ["variavel", "orcamento"].includes(item.tipo)

            ) {

                total.analise += item.preco;

            } else {

                total.avulso += item.preco;

            }

        }

        return total;

    }

    function descricaoPreco(item) {

        switch (item.tipo) {

            case "gratuito":

                return "Gratuito";

            case "mensal":

                return moeda(item.preco) + "/mês";

            case "sessao":

                return moeda(item.preco) + "/sessão";

            case "orcamento":

                return item.preco > 0

                    ? "A partir de " + moeda(item.preco)

                    : "Sob orçamento";

            case "variavel":

            case "diagnostico":

                return "A partir de " + moeda(item.preco);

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

            "div", "", "cc-order-item"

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

        linha.append(

            informacao,

            elemento(

                "span",

                descricaoPreco(item),

                "cc-order-item-value"

            )

        );

        return linha;

    }

    function renderizarLateral() {

        const destino = $("checkout-itens");

        destino.replaceChildren();

        if (!itens.length) {

            destino.append(

                elemento("p", "Nenhum serviço selecionado.")

            );

        }

        for (const item of itens) {

            destino.append(criarLinhaServico(item));

        }

        const total = calcularTotais();

        definirTexto("total-avulso", moeda(total.avulso));

        definirTexto("total-diagnostico", moeda(total.diagnostico));

        definirTexto("total-sob-analise", moeda(total.analise));

        definirTexto("total-mensal", moeda(total.mensal));

        definirTexto("total-pagavel", moeda(0));

    }

    /* ==================================================
       06. NAVEGACAO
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

            $("etapa-" + nome).hidden = nome !== etapa;

        }

        etapaAtual = etapa;

        const indice = ETAPAS.indexOf(etapa);

        ETAPAS.forEach((nome, posicao) => {

            const progresso = $("progresso-" + nome);

            progresso.removeAttribute("aria-current");

            if (posicao < indice) {

                progresso.dataset.state = "concluido";

            } else if (posicao === indice) {

                progresso.dataset.state = "atual";

                progresso.setAttribute("aria-current", "step");

            } else {

                progresso.dataset.state = "aguardando";

            }

        });

        if (rolar) {

            const secao = $("etapa-" + etapa);

            const reduzirMovimento = window.matchMedia(

                "(prefers-reduced-motion: reduce)"

            ).matches;

            secao.scrollIntoView({

                behavior: reduzirMovimento ? "auto" : "smooth",

                block: "start"

            });

            const titulo = secao.querySelector("h2");

            if (titulo) {

                titulo.setAttribute("tabindex", "-1");

                titulo.focus({ preventScroll: true });

            }

        }

    }

    /* ==================================================
       07. PERFIL DO CLIENTE

       Dados empresariais de produtor rural devem
       ser tratados posteriormente pelo escritorio.
       ================================================== */

    function atualizarPerfil() {

        const empresarial = ["pj", "mei"].includes(

            $("perfil").value

        );

        $("dados-empresa").hidden = !empresarial;

        $("dados-empresa").disabled = !empresarial;

        if (!empresarial) {

            $("razao_social").value = "";

            $("cnpj").value = "";

            $("cnpj").setCustomValidity("");

            $("cnpj").removeAttribute("aria-invalid");

        }

    }

    /* ==================================================
       08. VALIDACAO DO TELEFONE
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

        if (
            ![10, 11].includes(numero.length) ||
            /^(\d)\1+$/.test(numero)
        ) {

            return null;

        }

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

        if (!ddds.has(numero.slice(0, 2))) {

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

    function formatarWhatsApp(valor) {

        const numero = normalizarWhatsApp(valor);

        if (!numero) {

            return valor;

        }

        const nacional = numero.slice(2);

        const telefone = nacional.slice(2);

        return "(" + nacional.slice(0, 2) + ") " +

            telefone.slice(0, -4) + "-" +

            telefone.slice(-4);

    }

    /* ==================================================
       09. VALIDACAO DO CNPJ
       ================================================== */

    function normalizarCNPJ(valor) {

        return valor.toUpperCase().replace(/[.\-/\s]/g, "");

    }

    function calcularDigitoCNPJ(base, pesos) {

        let soma = 0;

        for (let i = 0; i < base.length; i++) {

            soma += (base.charCodeAt(i) - 48) * pesos[i];

        }

        const resto = soma % 11;

        return resto < 2 ? 0 : 11 - resto;

    }

    function validarCNPJ(valor) {

        const cnpj = normalizarCNPJ(valor);

        if (
            !/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj) ||
            /^(\d)\1{13}$/.test(cnpj)
        ) {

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

        $("form-checkout")

            .querySelectorAll("input, select, textarea")

            .forEach(campo => {

                campo.setCustomValidity("");

                campo.removeAttribute("aria-invalid");

            });

    }

    function erroCampo(id, mensagem) {

        const campo = $(id);

        campo.setCustomValidity(mensagem);

        campo.setAttribute("aria-invalid", "true");

        campo.reportValidity();

        campo.focus();

        mostrarErro("Confira os dados informados", mensagem);

        return null;

    }

    function obterDadosCliente() {

        limparErrosFormulario();

        const perfil = $("perfil").value;

        const nome = textoSeguro($("nome").value, 120);

        const email = textoSeguro(

            $("email").value, 150

        ).toLowerCase();

        const whatsapp = normalizarWhatsApp(

            $("whatsapp").value

        );

        const cidade = textoSeguro(

            $("cidade_uf").value, 100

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
            !$("email").validity.valid ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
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

        if (["pj", "mei"].includes(perfil)) {

            razaoSocial = textoSeguro(

                $("razao_social").value, 150

            );

            const informado = $("cnpj").value.trim();

            if (informado) {

                if (!validarCNPJ(informado)) {

                    return erroCampo(

                        "cnpj",

                        "Confira o CNPJ informado."

                    );

                }

                cnpj = normalizarCNPJ(informado);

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

                $("observacoes").value, 1000

            )

        };

    }

    /* ==================================================
       11. REVISAO DO CLIENTE
       ================================================== */

    function adicionarCampoResumo(destino, rotulo, valor) {

        const linha = elemento(

            "div", "", "cc-summary-item"

        );

        linha.append(

            elemento(

                "span", rotulo, "cc-summary-label"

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

            "div", "", "cc-summary-grid"

        );

        adicionarCampoResumo(

            grade, "Perfil", PERFIS[dadosCliente.perfil]

        );

        adicionarCampoResumo(

            grade, "Nome", dadosCliente.nome

        );

        adicionarCampoResumo(

            grade, "E-mail", dadosCliente.email

        );

        adicionarCampoResumo(

            grade,

            "WhatsApp",

            formatarWhatsApp(dadosCliente.whatsapp)

        );

        adicionarCampoResumo(

            grade,

            "Cidade e estado",

            dadosCliente.cidade_uf

        );

        if (["pj", "mei"].includes(dadosCliente.perfil)) {

            adicionarCampoResumo(

                grade,

                "Razão social",

                dadosCliente.razao_social

            );

            adicionarCampoResumo(

                grade,

                "CNPJ",

                dadosCliente.cnpj

                    ? formatarCNPJ(dadosCliente.cnpj)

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

            destino.append(criarLinhaServico(item));

            if (item.dadosSimulacao) {

                const s = item.dadosSimulacao;

                const grade = elemento(

                    "div", "", "cc-summary-grid"

                );

                adicionarCampoResumo(

                    grade, "Regime tributário", s.regime

                );

                adicionarCampoResumo(

                    grade, "Faixa de faturamento", s.faixa

                );

                adicionarCampoResumo(

                    grade, "Setor", s.setor

                );

                adicionarCampoResumo(

                    grade, "Vínculos", String(s.vinculos)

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

            "div", "", "cc-summary-grid"

        );

        adicionarCampoResumo(

            grade, "Serviços avulsos", moeda(total.avulso)

        );

        adicionarCampoResumo(

            grade, "Diagnósticos", moeda(total.diagnostico)

        );

        adicionarCampoResumo(

            grade, "Valores sob análise", moeda(total.analise)

        );

        adicionarCampoResumo(

            grade,

            "Honorários mensais estimados",

            moeda(total.mensal)

        );

        adicionarCampoResumo(

            grade, "Serviços gratuitos", String(total.gratuitos)

        );

        adicionarCampoResumo(

            grade, "Pagamento imediato autorizado", moeda(0)

        );

        destino.append(grade);

        destino.append(

            elemento(

                "p",

                "Os valores são estimativas e dependem de análise profissional e validação pelo servidor."

            )

        );

    }

    /* ==================================================
       14. REVISAO DOCUMENTAL
       ================================================== */

    function renderizarDocumentos() {

        const destino = $("resumo-documentos");

        destino.replaceChildren();

        for (const item of itens) {

            const grupo = elemento(

                "div", "", "cc-document-group"

            );

            grupo.append(elemento("h4", item.nome));

            if (!item.documentos.length) {

                grupo.append(

                    elemento(

                        "p",

                        "Documentação a confirmar após análise profissional."

                    )

                );

            } else {

                const lista = elemento(

                    "ul", "", "cc-document-list"

                );

                for (const documento of item.documentos) {

                    const situacao = item.documentosDisponiveis

                        .includes(documento)

                        ? " — Cliente informou possuir"

                        : " — A providenciar";

                    lista.append(

                        elemento("li", documento + situacao)

                    );

                }

                grupo.append(lista);

            }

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
       15. WHATSAPP
       ================================================== */

    function configurarWhatsApp() {

        const linhas = [

            "Olá! Gostaria de atendimento da Casa Contábil."

        ];

        if (concluido && protocolo) {

            linhas.push(

                "",

                "Protocolo: " + protocolo,

                "Gostaria de acompanhar minha solicitação."

            );

        } else {

            linhas.push("", "Serviços de meu interesse:");

            for (const item of itens) {

                linhas.push(

                    "- " + item.nome + ": " + descricaoPreco(item)

                );

            }

            if (!itens.length) {

                linhas.push(

                    "Gostaria de conhecer os serviços disponíveis."

                );

            }

            linhas.push(

                "",

                "Gostaria de confirmar as condições e receber orientações."

            );

        }

        const url = "https://wa.me/" + WHATSAPP +

            "?text=" + encodeURIComponent(linhas.join("\n"));

        $("link-whatsapp").href = url;

        $("link-whatsapp-confirmacao").href = url;

    }

    /* ==================================================
       16. CONTROLE DO CARRINHO
       ================================================== */

    function apresentarCarrinhoVazio() {

        itens = [];

        dadosCliente = null;

        $("btn-revisar").disabled = true;

        $("btn-pagamento").disabled = true;

        $("btn-confirmar").disabled = true;

        $("aceite-termos").checked = false;

        removerCaptcha();

        renderizarLateral();

        configurarWhatsApp();

        mostrarEtapa("carrinho-vazio", false);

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

    function conferirCarrinhoAtual() {

        if (!ambienteValido || concluido) {

            return false;

        }

        if (resultadoIncerto) {

            return Boolean(solicitacaoPendente);

        }

        if (enviando) {

            return false;

        }

        try {

            const atualizado = carregarCarrinho();

            const assinatura = identificarCarrinho(atualizado);

            if (
                assinatura !== assinaturaCarrinho ||
                !carrinhoValido
            ) {

                itens = atualizado;

                assinaturaCarrinho = assinatura;

                carrinhoValido = true;

                dadosCliente = null;

                chaveIdempotencia = null;

                assinaturaSolicitacao = null;

                solicitacaoPendente = null;

                removerCaptcha();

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

                        "O carrinho foi alterado. Revise sua solicitação."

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

    function atualizarBotaoRevisao() {

        $("btn-revisar").disabled =

            !ambienteValido ||

            !carrinhoValido ||

            !itens.length ||

            enviando ||

            concluido ||

            resultadoIncerto;

    }

    /* ==================================================
       17. ETAPA DE REVISAO
       ================================================== */

    function revisar(evento) {

        evento.preventDefault();

        if (
            !ambienteValido ||
            enviando ||
            concluido ||
            resultadoIncerto ||
            etapaAtual !== "cadastro"
        ) {

            return;

        }

        limparErro();

        if (!conferirCarrinhoAtual()) {

            return;

        }

        const cliente = obterDadosCliente();

        if (!cliente) {

            return;

        }

        dadosCliente = cliente;

        renderizarCliente();

        renderizarServicos();

        renderizarFinanceiro();

        renderizarDocumentos();

        $("aceite-termos").checked = false;

        atualizarAceite();

        mostrarEtapa("revisao");

        atualizarStatus(

            "Confira seus dados e serviços antes de continuar."

        );

    }

    function atualizarAceite() {

        $("btn-pagamento").disabled =

            !ambienteValido ||

            !$("aceite-termos").checked ||

            !dadosCliente ||

            !carrinhoValido ||

            !itens.length ||

            enviando ||

            concluido ||

            resultadoIncerto;

    }

    function voltarCadastro() {

        if (enviando || concluido || resultadoIncerto) {

            return;

        }

        limparErro();

        removerCaptcha();

        dadosCliente = null;

        $("aceite-termos").checked = false;

        $("btn-pagamento").disabled = true;

        mostrarEtapa("cadastro");

        atualizarBotaoRevisao();

        atualizarStatus(

            "Você pode corrigir os dados informados."

        );

    }

    function voltarRevisao() {

        if (enviando || concluido || resultadoIncerto) {

            return;

        }

        limparErro();

        removerCaptcha();

        if (!conferirCarrinhoAtual()) {

            return;

        }

        if (!dadosCliente) {

            voltarCadastro();

            return;

        }

        mostrarEtapa("revisao");

        atualizarAceite();

        atualizarStatus(

            "Confira novamente sua solicitação."

        );

    }

    /* ==================================================
       18. STATUS DO TURNSTILE
       ================================================== */

    function definirStatusCaptcha(status, mensagem) {

        $("turnstile-status").dataset.status = status;

        definirTexto("turnstile-status", mensagem);

        const estados = {

            carregando: "verificando",

            aguardando: "verificando",

            sucesso: "validado",

            expirado: "expirado",

            erro: "erro"

        };

        $("area-turnstile").dataset.state =

            estados[status] || "verificando";

    }

    function tokenValido() {

        return (

            typeof tokenCaptcha === "string" &&

            tokenCaptcha.length > 0 &&

            tokenCaptcha.length <= 2048 &&

            Date.now() - tokenGeradoEm <

                CONFIG.turnstile.validadeTokenMs

        );

    }

    function atualizarBotaoConfirmar() {

        $("btn-confirmar").disabled = !(

            ambienteValido &&

            CONFIG.checkout.registroHabilitado === true &&

            etapaAtual === "pagamento" &&

            !enviando &&

            !concluido &&

            Date.now() >= aguardarAte &&

            (resultadoIncerto

                ? solicitacaoPendente !== null

                : Boolean(dadosCliente) &&

                  $("aceite-termos").checked &&

                  carrinhoValido &&

                  itens.length > 0) &&

            tokenValido()

        );

    }

    function invalidarToken() {

        tokenCaptcha = null;

        tokenGeradoEm = 0;

        clearTimeout(temporizadorCaptcha);

        atualizarBotaoConfirmar();

    }

    /* ==================================================
       19. CARREGAR SCRIPT CLOUDFLARE
       ================================================== */

    function carregarTurnstile() {

        if (
            window.turnstile &&
            typeof window.turnstile.render === "function"
        ) {

            return Promise.resolve(window.turnstile);

        }

        if (promessaScript) {

            return promessaScript;

        }

        promessaScript = new Promise((resolve, reject) => {

            const script = document.createElement("script");

            script.src = CONFIG.turnstile.scriptUrl;

            script.async = true;

            script.id = "cc-turnstile-script";

            const timeout = setTimeout(() => {

                script.remove();

                reject(new Error("TURNSTILE_TIMEOUT"));

            }, CONFIG.turnstile.timeoutCarregamentoMs);

            script.onload = () => {

                if (!window.turnstile?.ready) {

                    clearTimeout(timeout);

                    script.remove();

                    reject(new Error("TURNSTILE_INDISPONIVEL"));

                    return;

                }

                window.turnstile.ready(() => {

                    clearTimeout(timeout);

                    resolve(window.turnstile);

                });

            };

            script.onerror = () => {

                clearTimeout(timeout);

                script.remove();

                reject(new Error("TURNSTILE_FALHA"));

            };

            document.head.append(script);

        }).catch(erro => {

            promessaScript = null;

            throw erro;

        });

        return promessaScript;

    }

    /* ==================================================
       20. REMOVER E RENOVAR CAPTCHA
       ================================================== */

    function removerCaptcha() {

        geracaoWidget++;

        invalidarToken();

        if (
            widgetId !== null &&
            window.turnstile
        ) {

            try {

                window.turnstile.remove(widgetId);

            } catch {
                // O token local ja foi invalidado.
            }

        }

        widgetId = null;

        $("turnstile-widget").replaceChildren();

    }

    async function prepararCaptcha() {

        if (
            !ambienteValido ||
            enviando ||
            concluido ||
            etapaAtual !== "pagamento"
        ) {

            return;

        }

        removerCaptcha();

        const geracao = geracaoWidget;

        $("btn-renovar-captcha").hidden = true;

        definirStatusCaptcha(

            "carregando",

            "Carregando verificação de segurança..."

        );

        try {

            const api = await carregarTurnstile();

            if (
                geracao !== geracaoWidget ||
                etapaAtual !== "pagamento" ||
                concluido
            ) {

                return;

            }

            definirStatusCaptcha(

                "aguardando",

                "Conclua a verificação de segurança."

            );

            const largura = $("turnstile-widget").clientWidth;

            widgetId = api.render("#turnstile-widget", {

                sitekey: CONFIG.turnstile.siteKey,

                action: CONFIG.turnstile.action,

                theme: CONFIG.turnstile.tema,

                language: "pt-BR",

                size: largura < 300

                    ? "compact"

                    : CONFIG.turnstile.tamanho,

                appearance: "always",

                execution: "render",

                retry: "never",

                "refresh-expired": "manual",

                "refresh-timeout": "manual",

                "response-field": false,

                callback: token => {

                    if (
                        geracao !== geracaoWidget ||
                        concluido ||
                        enviando ||
                        etapaAtual !== "pagamento"
                    ) {

                        return;

                    }

                    if (
                        typeof token !== "string" ||
                        !token.length ||
                        token.length > 2048
                    ) {

                        falhaCaptcha(

                            "Não foi possível validar a verificação."

                        );

                        return;

                    }

                    tokenCaptcha = token;

                    tokenGeradoEm = Date.now();

                    $("btn-renovar-captcha").hidden = true;

                    definirStatusCaptcha(

                        "sucesso",

                        "Verificação concluída. Você pode registrar sua solicitação."

                    );

                    atualizarBotaoConfirmar();

                    clearTimeout(temporizadorCaptcha);

                    temporizadorCaptcha = setTimeout(() => {

                        if (
                            geracao === geracaoWidget &&
                            !enviando &&
                            !concluido
                        ) {

                            expirarCaptcha();

                        }

                    }, CONFIG.turnstile.validadeTokenMs);

                },

                "expired-callback": () => {

                    if (
                        geracao === geracaoWidget &&
                        !enviando &&
                        !concluido
                    ) {

                        expirarCaptcha();

                    }

                },

                "timeout-callback": () => {

                    if (
                        geracao === geracaoWidget &&
                        !enviando &&
                        !concluido
                    ) {

                        falhaCaptcha(

                            "O tempo da verificação terminou. Renove para continuar."

                        );

                    }

                },

                "error-callback": () => {

                    if (
                        geracao === geracaoWidget &&
                        !enviando &&
                        !concluido
                    ) {

                        falhaCaptcha(

                            "Não foi possível concluir a verificação. Tente novamente."

                        );

                    }

                },

                "unsupported-callback": () => {

                    if (geracao === geracaoWidget) {

                        falhaCaptcha(

                            "Navegador incompatível. Atualize o navegador ou fale pelo WhatsApp."

                        );

                    }

                }

            });

        } catch {

            if (geracao === geracaoWidget) {

                falhaCaptcha(

                    "Não foi possível carregar a verificação de segurança."

                );

            }

        }

    }

    function falhaCaptcha(mensagem) {

        invalidarToken();

        definirStatusCaptcha("erro", mensagem);

        $("btn-renovar-captcha").hidden = false;

    }

    function expirarCaptcha() {

        invalidarToken();

        definirStatusCaptcha(

            "expirado",

            "Sua verificação expirou. Renove para continuar."

        );

        $("btn-renovar-captcha").hidden = false;

    }

    /* ==================================================
       21. FORMALIZACAO
       ================================================== */

    function abrirPagamento() {

        if (
            !ambienteValido ||
            concluido ||
            enviando ||
            resultadoIncerto ||
            etapaAtual !== "revisao"
        ) {

            return;

        }

        limparErro();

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

        definirTexto("valor-pagamento", moeda(0));

        $("metodos-pagamento").hidden = true;

        $("metodos-pagamento").disabled = true;

        $("aviso-analise-previa").hidden = !itens.some(

            item =>

                item.consultaPrevia ||

                ["diagnostico", "mensal", "variavel", "orcamento"]

                    .includes(item.tipo)

        );

        definirTexto(

            "mensagem-pagamento",

            "Conclua a verificação de segurança e registre sua solicitação. Nenhuma cobrança será realizada nesta etapa."

        );

        $("mensagem-pagamento").dataset.status = "info";

        $("btn-confirmar").disabled = true;

        definirTexto(

            "btn-confirmar",

            "Registrar solicitação"

        );

        mostrarEtapa("pagamento");

        atualizarStatus(

            "Formalize sua solicitação para receber o protocolo."

        );

        prepararCaptcha();

    }

    /* ==================================================
       22. PREPARAR DADOS PARA O SERVIDOR

       Nenhum preco ou autorizacao financeira
       e enviado pelo navegador.
       ================================================== */

    function montarSolicitacao() {

        const cliente = {

            ...dadosCliente

        };

        if (!["pj", "mei"].includes(cliente.perfil)) {

            delete cliente.razao_social;

            delete cliente.cnpj;

        }

        const servicos = itens.map(item => {

            const registro = {

                codigo: item.codigo,

                documentos: [...item.documentos],

                documentosDisponiveis: [

                    ...item.documentosDisponiveis

                ]

            };

            if (item.codigo === "mensal") {

                registro.dadosSimulacao = {

                    ...item.dadosSimulacao

                };

            }

            return registro;

        });

        servicos.sort(

            (a, b) => a.codigo.localeCompare(b.codigo)

        );

        return {

            cliente,

            itens: servicos,

            aceite_termos: true,

            versao_termos: CONFIG.checkout.versaoTermos

        };

    }

    /* ==================================================
       23. IDEMPOTENCIA

       A mesma solicitacao utiliza a mesma chave
       nas tentativas de reenvio durante esta pagina.

       Nenhum dado pessoal e salvo no navegador.
       ================================================== */

    function prepararSolicitacao() {

        if (resultadoIncerto && solicitacaoPendente) {

            return solicitacaoPendente;

        }

        const dados = montarSolicitacao();

        const assinatura = JSON.stringify(dados);

        if (
            !chaveIdempotencia ||
            assinaturaSolicitacao !== assinatura
        ) {

            chaveIdempotencia = crypto.randomUUID();

            assinaturaSolicitacao = assinatura;

        }

        solicitacaoPendente = {

            chave_idempotencia: chaveIdempotencia,

            ...dados

        };

        return solicitacaoPendente;

    }

    /* ==================================================
       24. CONTROLE DE ENVIO
       ================================================== */

    function bloquearInterface(ativo) {

        enviando = ativo;

        $("btn-voltar-revisao").disabled =

            ativo || resultadoIncerto || concluido;

        $("btn-voltar-cadastro").disabled =

            ativo || resultadoIncerto || concluido;

        $("btn-renovar-captcha").disabled = ativo;

        $("btn-confirmar").setAttribute(

            "aria-busy",

            String(ativo)

        );

        definirTexto(

            "btn-confirmar",

            ativo

                ? "Registrando solicitação..."

                : resultadoIncerto

                    ? "Verificar registro novamente"

                    : "Registrar solicitação"

        );

        carregamento(

            ativo,

            "Registrando sua solicitação com segurança..."

        );

        atualizarBotaoConfirmar();

    }

    /* ==================================================
       25. VALIDAR RESPOSTA DO SERVIDOR
       ================================================== */

    function validarResposta(data) {

        if (
            !data ||
            typeof data !== "object" ||
            Array.isArray(data) ||
            data.sucesso !== true ||
            data.versao !== CONFIG.checkout.versaoApi ||
            data.ambiente !== "teste" ||
            typeof data.pedido_existente !== "boolean" ||
            typeof data.protocolo !== "string" ||
            !/^CC-\d{8}-[A-F0-9]{32}$/.test(data.protocolo) ||
            data.status !== "solicitado" ||
            data.pagamento_autorizado !== false ||
            data.valor_autorizado_centavos !== 0 ||
            data.moeda !== "BRL"
        ) {

            return false;

        }

        for (const campo of [

            "valor_avulso_centavos",

            "valor_mensal_base_centavos"

        ]) {

            const valor = data[campo];

            if (

                valor !== null &&

                !(Number.isSafeInteger(valor) && valor >= 0)

            ) {

                return false;

            }

        }

        return true;

    }

    /* ==================================================
       26. TRATAMENTO DOS ERROS DA API
       ================================================== */

    function tratarFalhaServidor(resposta, dados) {

        const codigo = dados?.codigo;

        if (resposta.status === 429) {

            const segundos = Number(

                resposta.headers.get("Retry-After") || "900"

            );

            const espera = Number.isFinite(segundos)

                ? Math.max(60, Math.min(segundos, 3600))

                : 900;

            aguardarAte = Date.now() + espera * 1000;

            setTimeout(

                atualizarBotaoConfirmar,

                espera * 1000 + 100

            );

            mostrarErro(

                "Limite de solicitações",

                "Aguarde aproximadamente " +

                Math.ceil(espera / 60) +

                " minuto(s) ou fale pelo WhatsApp."

            );

            return;

        }

        if (codigo === "CAPTCHA_INVALIDO") {

            mostrarErro(

                "Verificação inválida",

                "Renove a verificação antes de tentar novamente."

            );

            return;

        }

        mostrarErro(

            "Registro não confirmado",

            "Não foi possível confirmar a solicitação. Tente novamente com os mesmos dados ou fale com o escritório."

        );

    }

    /* ==================================================
       27. REGISTRAR SOLICITACAO NO SUPABASE
       ================================================== */

    async function registrarSolicitacao() {

        if (
            !ambienteValido ||
            concluido ||
            enviando ||
            etapaAtual !== "pagamento" ||
            Date.now() < aguardarAte
        ) {

            return;

        }

        limparErro();

        if (!conferirCarrinhoAtual()) {

            return;

        }

        if (

            !resultadoIncerto &&

            (!dadosCliente || !$("aceite-termos").checked)

        ) {

            mostrarErro(

                "Solicitação incompleta",

                "Confira os dados e o aceite dos termos."

            );

            return;

        }

        if (!tokenValido()) {

            expirarCaptcha();

            return;

        }

        let corpo;

        try {

            corpo = {

                ...prepararSolicitacao(),

                turnstile_token: tokenCaptcha

            };

        } catch {

            mostrarErro(

                "Não foi possível preparar a solicitação",

                "Utilize um navegador atualizado ou fale pelo WhatsApp."

            );

            return;

        }

        const conteudo = JSON.stringify(corpo);

        if (

            new TextEncoder().encode(conteudo).length > 65536

        ) {

            mostrarErro(

                "Solicitação muito extensa",

                "Reduza a quantidade de serviços e documentos."

            );

            return;

        }

        const jaEraIncerto = resultadoIncerto;

        bloquearInterface(true);

        invalidarToken();

        definirStatusCaptcha(

            "carregando",

            "Validando a solicitação no servidor..."

        );

        const controller = new AbortController();

        const timeout = setTimeout(

            () => controller.abort(),

            CONFIG.checkout.timeoutRequisicaoMs

        );

        try {

            const resposta = await fetch(

                CONFIG.endpoints.solicitacao,

                {

                    method: "POST",

                    headers: {

                        "Content-Type": "application/json",

                        "Accept": "application/json"

                    },

                    body: conteudo,

                    signal: controller.signal,

                    credentials: "omit",

                    cache: "no-store",

                    redirect: "error"

                }

            );

            const dados = await resposta.json();

            if (

                [200, 201].includes(resposta.status) &&

                validarResposta(dados)

            ) {

                apresentarConfirmacao(dados);

                return;

            }

            /*
             * Erros confirmadamente anteriores ao
             * registro permitem nova revisao.
             * Respostas ambiguas preservam a chave.
             */

            const rejeicaoAnteriorAoRegistro =

                [400, 403, 429].includes(resposta.status) &&

                dados?.sucesso === false &&

                [

                    "CAPTCHA_INVALIDO",

                    "ACESSO_PUBLICO_INVALIDO"

                ].includes(dados.codigo);

            resultadoIncerto =

                jaEraIncerto ||

                !rejeicaoAnteriorAoRegistro;

            tratarFalhaServidor(resposta, dados);

        } catch {

            /*
             * Uma falha de rede nao significa que o
             * banco deixou de registrar o pedido.
             */

            resultadoIncerto = true;

            mostrarErro(

                "Não foi possível confirmar o registro",

                "A conexão foi interrompida. Não crie outro pedido. Renove a verificação para repetir a mesma solicitação."

            );

        } finally {

            clearTimeout(timeout);

            bloquearInterface(false);

            if (!concluido) {

                prepararCaptcha();

            }

        }

    }

    /* ==================================================
       28. LIMPAR CARRINHO CONCLUIDO

       Nao apagar um carrinho que foi alterado
       em outra aba durante o registro.
       ================================================== */

    function limparCarrinhoConfirmado() {

        if (
            CONFIG.checkout.limparCarrinhoAposConfirmacao !== true
        ) {

            return;

        }

        for (const tipo of ["localStorage", "sessionStorage"]) {

            try {

                const armazenamento = window[tipo];

                const bruto = armazenamento.getItem(

                    CHAVE_CARRINHO

                );

                if (bruto === null) {

                    continue;

                }

                const lista = JSON.parse(bruto);

                if (
                    !Array.isArray(lista) ||
                    lista.length > CONFIG.checkout.limiteServicos
                ) {

                    continue;

                }

                const normalizados = lista.map(validarItem);

                if (

                    identificarCarrinho(normalizados) ===

                    assinaturaCarrinho

                ) {

                    armazenamento.removeItem(CHAVE_CARRINHO);

                }

            } catch {

                // A falha de limpeza nao cancela o pedido.

            }

        }

    }

    /* ==================================================
       29. CONFIRMACAO DO REGISTRO
       ================================================== */

    function apresentarConfirmacao(dados) {

        concluido = true;

        resultadoIncerto = false;

        protocolo = dados.protocolo;

        removerCaptcha();

        limparErro();

        definirTexto(

            "confirmacao-titulo",

            "Solicitação registrada!"

        );

        definirTexto(

            "confirmacao-mensagem",

            dados.pedido_existente

                ? "Localizamos sua solicitação já registrada. Nenhum pedido duplicado foi criado."

                : "Sua solicitação foi recebida pela Casa Contábil. Aguarde a análise profissional."

        );

        definirTexto(

            "confirmacao-protocolo",

            protocolo

        );

        definirTexto(

            "confirmacao-status",

            "Aguardando análise"

        );

        definirTexto(

            "confirmacao-financeiro",

            "Sem cobrança — R$ 0,00 autorizado"

        );

        definirTexto(

            "confirmacao-feedback",

            "Guarde seu protocolo para acompanhar o atendimento."

        );

        $("btn-copiar-protocolo").disabled = false;

        $("btn-ir-pagamento").hidden = true;

        $("btn-ir-pagamento").disabled = true;

        $("btn-acompanhar-pagamento").hidden = true;

        $("btn-confirmar").disabled = true;

        $("btn-revisar").disabled = true;

        $("btn-pagamento").disabled = true;

        $("btn-voltar-revisao").disabled = true;

        $("btn-voltar-cadastro").disabled = true;

        configurarWhatsApp();

        limparCarrinhoConfirmado();

        /*
         * Limpeza dos dados pessoais da memoria e
         * dos elementos de formulario e revisao.
         */

        dadosCliente = null;

        solicitacaoPendente = null;

        assinaturaSolicitacao = null;

        chaveIdempotencia = null;

        $("form-checkout").reset();

        $("aceite-termos").checked = false;

        $("resumo-cliente").replaceChildren();

        mostrarEtapa("confirmacao");

        atualizarStatus(

            "Solicitação registrada com sucesso.",

            "sucesso"

        );

    }

    /* ==================================================
       30. COPIAR PROTOCOLO
       ================================================== */

    async function copiarProtocolo() {

        if (!concluido || !protocolo) {

            return;

        }

        try {

            await navigator.clipboard.writeText(protocolo);

            definirTexto(

                "confirmacao-feedback",

                "Protocolo copiado com sucesso."

            );

            $("confirmacao-feedback").dataset.status =

                "sucesso";

        } catch {

            definirTexto(

                "confirmacao-feedback",

                "Selecione e copie manualmente o protocolo exibido."

            );

            $("confirmacao-feedback").dataset.status =

                "erro";

        }

    }

    /* ==================================================
       31. BLOQUEIO FINANCEIRO
       ================================================== */

    function bloquearPagamento(evento) {

        evento?.preventDefault();

        $("btn-ir-pagamento").disabled = true;

        mostrarErro(

            "Pagamento indisponível",

            "Nenhuma cobrança está autorizada neste ambiente."

        );

    }

    /* ==================================================
       32. CONFIGURAR EVENTOS
       ================================================== */

    function configurarEventos() {

        $("form-checkout").addEventListener(

            "submit", revisar

        );

        $("perfil").addEventListener(

            "change", atualizarPerfil

        );

        $("aceite-termos").addEventListener(

            "change", atualizarAceite

        );

        $("btn-voltar-cadastro").addEventListener(

            "click", voltarCadastro

        );

        $("btn-pagamento").addEventListener(

            "click", abrirPagamento

        );

        $("btn-voltar-revisao").addEventListener(

            "click", voltarRevisao

        );

        $("btn-confirmar").addEventListener(

            "click", registrarSolicitacao

        );

        $("btn-renovar-captcha").addEventListener(

            "click", prepararCaptcha

        );

        $("btn-copiar-protocolo").addEventListener(

            "click", copiarProtocolo

        );

        $("btn-ir-pagamento").addEventListener(

            "click", bloquearPagamento

        );

        $("form-checkout").addEventListener(

            "input",

            evento => {

                if (
                    enviando ||
                    concluido ||
                    resultadoIncerto
                ) {

                    return;

                }

                const campo = evento.target;

                if (

                    typeof campo.setCustomValidity === "function"

                ) {

                    campo.setCustomValidity("");

                    campo.removeAttribute("aria-invalid");

                }

                dadosCliente = null;

                $("aceite-termos").checked = false;

                $("btn-pagamento").disabled = true;

                limparErro();

            }

        );

        $("whatsapp").addEventListener(

            "blur",

            () => {

                $("whatsapp").value = formatarWhatsApp(

                    $("whatsapp").value

                );

            }

        );

        $("cnpj").addEventListener(

            "blur",

            () => {

                $("cnpj").value = formatarCNPJ(

                    $("cnpj").value

                );

            }

        );

        window.addEventListener("storage", evento => {

            if (

                !enviando &&

                !concluido &&

                !resultadoIncerto &&

                (

                    evento.key === CHAVE_CARRINHO ||

                    evento.key === null

                )

            ) {

                conferirCarrinhoAtual();

            }

        });

        window.addEventListener("pageshow", evento => {

            if (

                evento.persisted &&

                !enviando &&

                !concluido

            ) {

                if (!resultadoIncerto) {

                    conferirCarrinhoAtual();

                }

                if (etapaAtual === "pagamento") {

                    prepararCaptcha();

                }

            }

        });

        /*
         * Evita abandonar um registro sem confirmacao.
         * O navegador controla a mensagem apresentada.
         */

        window.addEventListener("beforeunload", evento => {

            if (enviando || resultadoIncerto) {

                evento.preventDefault();

                evento.returnValue = "";

            }

        });

    }

    /* ==================================================
       33. VALIDAR INTERFACE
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

            "confirmacao-titulo",

            "confirmacao-mensagem",

            "confirmacao-protocolo",

            "confirmacao-status",

            "confirmacao-financeiro",

            "confirmacao-feedback",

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

            "link-whatsapp-confirmacao",

            "area-turnstile",

            "turnstile-widget",

            "turnstile-status",

            "btn-renovar-captcha"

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

                "Interface indisponível. Atualize a página."

            );

            return false;

        }

        return true;

    }

    /* ==================================================
       34. VALIDAR AMBIENTE
       ================================================== */

    function validarAmbiente() {

        if (

            !CONFIG ||

            CONFIG.versao !== "2.4.0" ||

            CONFIG.ambiente !== "teste" ||

            CONFIG.homologacao !== true ||

            CONFIG.producao !== false ||

            CONFIG.pagamento?.habilitado !== false ||

            CONFIG.pagamento?.producaoHabilitada !== false ||

            CONFIG.seguranca?.permitirPagamentoReal !== false ||

            CONFIG.checkout?.registroHabilitado !== true ||

            CONFIG.checkout?.permitirCobrancaAutomatica !== false ||

            CONFIG.checkout?.exigirCaptcha !== true ||

            CONFIG.checkout?.versaoApi !== "2.0.0" ||

            CONFIG.turnstile?.habilitado !== true ||

            CONFIG.turnstile?.validarNoServidor !== true ||

            CONFIG.turnstile?.action !== "checkout_registro" ||

            CONFIG.turnstile?.hostname !== location.hostname ||

            CONFIG.turnstile?.scriptUrl !==

                "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" ||

            location.origin !== "https://devdrs.github.io" ||

            location.pathname !== "/casa.contabil-testes/checkout.html" ||

            CONFIG.endpoints?.solicitacao !==

                "https://fxpvnvhwmlmazxqbcgyj.supabase.co/functions/v1/smart-responder"

        ) {

            return false;

        }

        return true;

    }

    /* ==================================================
       35. INICIALIZACAO
       ================================================== */

    function iniciar() {

        if (inicializado) {

            return;

        }

        const formulario = $("form-checkout");

        if (formulario) {

            formulario.addEventListener(

                "submit",

                evento => evento.preventDefault()

            );

        }

        for (const id of [

            "btn-revisar",

            "btn-pagamento",

            "btn-confirmar",

            "btn-copiar-protocolo",

            "btn-ir-pagamento"

        ]) {

            if ($(id)) {

                $(id).disabled = true;

            }

        }

        if (!validarInterface()) {

            return;

        }

        inicializado = true;

        $("btn-ir-pagamento").hidden = true;

        $("btn-acompanhar-pagamento").hidden = true;

        $("metodos-pagamento").hidden = true;

        $("metodos-pagamento").disabled = true;

        $("btn-renovar-captcha").hidden = true;

        $("aceite-termos").checked = false;

        limparErro();

        carregamento(false);

        ambienteValido = validarAmbiente();

        if (!ambienteValido) {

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

        configurarEventos();

        atualizarPerfil();

        try {

            itens = carregarCarrinho();

            assinaturaCarrinho = identificarCarrinho(itens);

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

        mostrarEtapa("cadastro", false);

        atualizarBotaoRevisao();

        atualizarStatus(

            itens.length +

            (itens.length === 1

                ? " serviço selecionado."

                : " serviços selecionados.") +

            " Preencha seus dados para continuar."

        );

        console.info(

            "Casa Contábil — Checkout v" + VERSAO +

            " inicializado em homologação."

        );

    }

    /* ==================================================
       36. EXECUCAO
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
   VERSAO: 3.0.0

   IMPLEMENTADO:
   - Recuperacao do carrinho
   - Validacao de dados
   - Revisao comercial
   - Validacao documental
   - Aceite dos termos
   - Cloudflare Turnstile
   - Controle de expiracao
   - Idempotencia durante a pagina
   - Comunicacao smart-responder
   - Protocolo retornado pelo servidor
   - Tratamento de falhas de conexao
   - Controle de envios simultaneos
   - Confirmacao visual
   - Copia do protocolo
   - Atendimento pelo WhatsApp

   PAGAMENTOS REAIS: DESATIVADOS

   ================================================== */
