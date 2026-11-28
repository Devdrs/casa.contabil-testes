
"use strict";

(() => {

    // ==============================================
    // CASA CONTÁBIL
    // CHECKOUT COMERCIAL — VERSÃO 1.4
    // ==============================================

    const CONFIG = Object.freeze({

        versao: "1.4.0",

        chaveCarrinho: "cc_carrinho_v2",

        empresa: "Casa Contábil",

        whatsapp: "5569993842735",

        email: "diogoreissilva11@gmail.com",

        pagamentoHabilitado: false,

        provedorPagamento: "Mercado Pago",

        moeda: "BRL",

        limiteServicos: 28,

        limiteValorCentavos: 1000000000

    });

    const $ = id => document.getElementById(id);

    const TIPOS_PERMITIDOS = new Set([

        "gratuito",
        "fixo",
        "variavel",
        "sessao",
        "diagnostico",
        "mensal",
        "orcamento"

    ]);

    const PERFIS = Object.freeze({

        pf: "Pessoa física",

        pj: "Pessoa jurídica",

        mei: "Microempreendedor Individual — MEI",

        rural: "Produtor rural"

    });

    const METODOS = Object.freeze({

        pix: "Pix",

        cartao: "Cartão de crédito",

        boleto: "Boleto bancário"

    });

    let itens = [];

    let dadosCliente = null;

    let etapaAtual = "cadastro";

    let assinaturaCarrinho = "";

    let inicializado = false;

    // ==============================================
    // 01. FUNÇÕES AUXILIARES
    // ==============================================

    function money(centavos) {

        return new Intl.NumberFormat("pt-BR", {

            style: "currency",

            currency: CONFIG.moeda

        }).format(centavos / 100);

    }

    function elemento(tag, texto = "") {

        const e = document.createElement(tag);

        e.textContent = texto;

        return e;

    }

    function textoSeguro(valor, limite = 200) {

        if (typeof valor !== "string") {

            return "";

        }

        return valor.trim().slice(0, limite);

    }

    function adicionarLinha(
        destino,
        titulo,
        valor
    ) {

        const linha = elemento("p");

        const rotulo = elemento(
            "strong",
            titulo + ": "
        );

        linha.append(

            rotulo,

            document.createTextNode(
                String(valor)
            )

        );

        destino.append(linha);

    }

    function atualizarStatus(mensagem) {

        $("checkout-status").textContent =
            mensagem;

    }

    function possuiChave(objeto, chave) {

        return Object.prototype.hasOwnProperty.call(
            objeto,
            chave
        );

    }

    // ==============================================
    // 02. LEITURA DO CARRINHO
    // ==============================================

    function lerArmazenamento() {

        try {

            const atual = localStorage.getItem(
                CONFIG.chaveCarrinho
            );

            if (atual !== null) {

                return atual;

            }

        } catch (erro) {

            console.warn(
                "Armazenamento local indisponível."
            );

        }

        // Compatibilidade com versões anteriores.

        try {

            return sessionStorage.getItem(
                CONFIG.chaveCarrinho
            ) ?? "[]";

        } catch {

            return "[]";

        }

    }

    // ==============================================
    // 03. VALIDAÇÃO DOS SERVIÇOS
    // ==============================================

    function validarItem(item) {

        if (

            !item ||

            typeof item !== "object" ||

            Array.isArray(item)

        ) {

            return null;

        }

        if (

            typeof item.codigo !== "string" ||

            !/^[a-z0-9-]{1,80}$/.test(item.codigo)

        ) {

            return null;

        }

        const nome = textoSeguro(
            item.nome,
            200
        );

        if (!nome) {

            return null;

        }

        if (!TIPOS_PERMITIDOS.has(item.tipo)) {

            return null;

        }

        if (

            !Number.isSafeInteger(item.preco) ||

            item.preco < 0 ||

            item.preco > CONFIG.limiteValorCentavos

        ) {

            return null;

        }

        if (

            item.ativo !== true ||

            typeof item.consultaPrevia !== "boolean" ||

            typeof item.pagamentoAntecipado !== "boolean"

        ) {

            return null;

        }

        if (

            item.quantidade !== undefined &&

            item.quantidade !== 1

        ) {

            return null;

        }

        if (

            item.tipo === "gratuito" &&

            item.preco !== 0

        ) {

            return null;

        }

        if (

            ["fixo", "sessao", "mensal"]
                .includes(item.tipo) &&

            item.preco <= 0

        ) {

            return null;

        }

        // Serviços indisponíveis não podem
        // ser recuperados pelo checkout.

        if (

            ["pericia", "auditoria"]
                .includes(item.codigo)

        ) {

            return null;

        }

        // Documentos vinculados ao serviço.

        const documentos = Array.isArray(
            item.documentos
        )

            ? [...new Set(

                item.documentos

                    .filter(
                        d => typeof d === "string"
                    )

                    .map(
                        d => textoSeguro(d, 200)
                    )

                    .filter(Boolean)

            )].slice(0, 50)

            : [];

        // Documentos que o cliente declarou possuir.

        const documentosDisponiveis = Array.isArray(
            item.documentosDisponiveis
        )

            ? [...new Set(

                item.documentosDisponiveis.filter(

                    d =>

                        typeof d === "string" &&

                        documentos.includes(d)

                )

            )].slice(0, 50)

            : [];

        const validado = {

            codigo: item.codigo,

            nome,

            preco: item.preco,

            tipo: item.tipo,

            ativo: true,

            quantidade: 1,

            consultaPrevia: item.consultaPrevia,

            pagamentoAntecipado:

                item.pagamentoAntecipado === true &&

                item.consultaPrevia === false &&

                ["fixo", "sessao"].includes(item.tipo),

            // O navegador nunca valida
            // definitivamente o escopo comercial.

            escopoValidado: false,

            motivo: textoSeguro(
                item.motivo,
                500
            ),

            documentos,

            documentosDisponiveis

        };

        // ==========================================
        // VALIDAÇÃO DA SIMULAÇÃO MENSAL
        // ==========================================

        if (item.tipo === "mensal") {

            const d = item.dadosSimulacao;

            if (

                item.codigo !== "mensal" ||

                !d ||

                typeof d !== "object"

            ) {

                return null;

            }

            const regime = textoSeguro(
                d.regime,
                100
            );

            const faixa = textoSeguro(
                d.faixa,
                150
            );

            const setor = textoSeguro(
                d.setor,
                100
            );

            if (

                !regime ||

                !faixa ||

                !setor ||

                !Number.isInteger(d.vinculos) ||

                d.vinculos < 0 ||

                d.vinculos > 10000

            ) {

                return null;

            }

            validado.dadosSimulacao = {

                regime,

                faixa,

                setor,

                vinculos: d.vinculos

            };

            validado.consultaPrevia = true;

            validado.pagamentoAntecipado = false;

        }

        return validado;

    }

    // ==============================================
    // 04. RECUPERAÇÃO DOS SERVIÇOS
    // ==============================================

    function carregarCarrinho() {

        try {

            const conteudo = lerArmazenamento();

            const dados = JSON.parse(conteudo);

            if (

                !Array.isArray(dados) ||

                dados.length > CONFIG.limiteServicos

            ) {

                return [];

            }

            const resultado = [];

            const codigos = new Set();

            for (const item of dados) {

                const validado = validarItem(item);

                if (!validado) {

                    continue;

                }

                if (codigos.has(validado.codigo)) {

                    continue;

                }

                codigos.add(validado.codigo);

                resultado.push(validado);

            }

            return resultado;

        } catch (erro) {

            console.error(
                "Não foi possível recuperar o carrinho:",
                erro
            );

            return [];

        }

    }

    function identificarCarrinho(lista) {

        return JSON.stringify(lista);

    }

    // ==============================================
    // 05. REGRAS COMERCIAIS
    // ==============================================

    function pagamentoDiretoPrevisto(item) {

        return (

            item.ativo === true &&

            item.consultaPrevia === false &&

            item.pagamentoAntecipado === true &&

            ["fixo", "sessao"].includes(item.tipo) &&

            item.preco > 0

        );

    }

    function descricaoPreco(item) {

        switch (item.tipo) {

            case "gratuito":

                return "Gratuito";

            case "fixo":

                return money(item.preco);

            case "sessao":

                return money(item.preco) +
                    " por sessão";

            case "diagnostico":

                return money(item.preco) +
                    " — diagnóstico inicial";

            case "mensal":

                return money(item.preco) +
                    " / mês — estimativa";

            case "orcamento":

                return "Sob orçamento";

            default:

                return "A partir de " +
                    money(item.preco);

        }

    }

    function situacaoServico(item) {

        if (item.tipo === "gratuito") {

            return "Serviço sem cobrança.";

        }

        if (item.tipo === "mensal") {

            return "Proposta mensal sujeita à aprovação.";

        }

        if (item.tipo === "diagnostico") {

            return "Diagnóstico inicial sujeito à análise.";

        }

        if (item.consultaPrevia) {

            return "Consulta prévia obrigatória.";

        }

        if (pagamentoDiretoPrevisto(item)) {

            return "Serviço padronizado. Pagamento sujeito à autorização.";

        }

        return "Sujeito à análise comercial.";

    }

    // ==============================================
    // 06. RESUMO FINANCEIRO
    // ==============================================

    function calcularTotais() {

        const total = {

            direto: 0,

            analise: 0,

            diagnostico: 0,

            mensal: 0,

            avulso: 0,

            gratuitos: 0,

            autorizado: 0

        };

        for (const item of itens) {

            if (!item.ativo) {

                continue;

            }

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

            if (pagamentoDiretoPrevisto(item)) {

                total.direto += item.preco;

                continue;

            }

            total.analise += item.preco;

        }

        total.avulso =

            total.direto +

            total.analise +

            total.diagnostico;

        // ==========================================
        // BLOQUEIO FINANCEIRO OBRIGATÓRIO
        //
        // O valor autorizado será fornecido
        // futuramente pelo servidor.
        //
        // Nenhum valor recebido do navegador
        // autoriza uma cobrança real.
        // ==========================================

        total.autorizado = 0;

        return total;

    }

    // ==============================================
    // 07. CONTROLE DAS ETAPAS
    // ==============================================

    function mostrarEtapa(
        etapa,
        rolar = true
    ) {

        const etapas = [

            "cadastro",

            "revisao",

            "pagamento"

        ];

        if (!etapas.includes(etapa)) {

            return;

        }

        for (const nome of etapas) {

            $("etapa-" + nome).hidden =
                nome !== etapa;

        }

        etapaAtual = etapa;

        if (rolar) {

            const secao = $("etapa-" + etapa);

            secao.scrollIntoView({

                behavior: "smooth",

                block: "start"

            });

        }

    }

    function ocultarEtapas() {

        for (const etapa of [

            "cadastro",

            "revisao",

            "pagamento"

        ]) {

            $("etapa-" + etapa).hidden = true;

        }

    }

    // ==============================================
    // 08. PERFIL DO CLIENTE
    // ==============================================

    function atualizarPerfil() {

        const perfil = $("perfil").value;

        const empresarial = [

            "pj",

            "mei"

        ].includes(perfil);

        $("dados-empresa").hidden =
            !empresarial;

        $("razao_social").disabled =
            !empresarial;

        $("cnpj").disabled =
            !empresarial;

        if (!empresarial) {

            $("razao_social").value = "";

            $("cnpj").value = "";

        }

    }

    // ==============================================
    // 09. VALIDAÇÃO DO WHATSAPP
    // ==============================================

    function normalizarWhatsApp(valor) {

        let numero = String(valor)
            .replace(/\D/g, "");

        // Remove o código do Brasil,
        // quando informado.

        if (

            numero.startsWith("55") &&

            [12, 13].includes(numero.length)

        ) {

            numero = numero.slice(2);

        }

        if (![10, 11].includes(numero.length)) {

            return null;

        }

        const ddd = Number(numero.slice(0, 2));

        if (ddd < 11 || ddd > 99) {

            return null;

        }

        if (/^(\d)\1+$/.test(numero)) {

            return null;

        }

        return "55" + numero;

    }

    function formatarWhatsApp(numero) {

        const nacional = numero.startsWith("55")

            ? numero.slice(2)

            : numero;

        const ddd = nacional.slice(0, 2);

        const telefone = nacional.slice(2);

        if (telefone.length === 9) {

            return "(" + ddd + ") " +

                telefone.slice(0, 5) + "-" +

                telefone.slice(5);

        }

        if (telefone.length === 8) {

            return "(" + ddd + ") " +

                telefone.slice(0, 4) + "-" +

                telefone.slice(4);

        }

        return numero;

    }

    // ==============================================
    // 10. VALIDAÇÃO DO CNPJ
    //
    // Compatível com formato numérico
    // e alfanumérico.
    // ==============================================

    function normalizarCNPJ(valor) {

        return String(valor)

            .trim()

            .toUpperCase()

            .replace(/[.\-/\s]/g, "");

    }

    function calcularDigitoCNPJ(base, pesos) {

        let soma = 0;

        for (let i = 0; i < pesos.length; i++) {

            const valor =

                base.charCodeAt(i) - 48;

            soma += valor * pesos[i];

        }

        const resto = soma % 11;

        return resto < 2

            ? 0

            : 11 - resto;

    }

    function validarCNPJ(cnpj) {

        if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) {

            return false;

        }

        if (/^(\d)\1{13}$/.test(cnpj)) {

            return false;

        }

        const base = cnpj.slice(0, 12);

        const pesos1 = [

            5, 4, 3, 2,

            9, 8, 7, 6,

            5, 4, 3, 2

        ];

        const pesos2 = [

            6, 5, 4, 3, 2,

            9, 8, 7, 6,

            5, 4, 3, 2

        ];

        const digito1 = calcularDigitoCNPJ(

            base,

            pesos1

        );

        const digito2 = calcularDigitoCNPJ(

            base + digito1,

            pesos2

        );

        return cnpj ===

            base +

            String(digito1) +

            String(digito2);

    }

    function formatarCNPJ(cnpj) {

        if (cnpj.length !== 14) {

            return cnpj;

        }

        return (

            cnpj.slice(0, 2) + "." +

            cnpj.slice(2, 5) + "." +

            cnpj.slice(5, 8) + "/" +

            cnpj.slice(8, 12) + "-" +

            cnpj.slice(12)

        );

    }

    // ==============================================
    // 11. VALIDAÇÃO DO CADASTRO
    // ==============================================

    function limparErrosFormulario() {

        const campos = [

            "perfil",

            "nome",

            "email",

            "whatsapp",

            "cidade_uf",

            "razao_social",

            "cnpj",

            "observacoes"

        ];

        for (const id of campos) {

            $(id).setCustomValidity("");

        }

    }

    function informarErroCampo(
        id,
        mensagem
    ) {

        const campo = $(id);

        campo.setCustomValidity(mensagem);

        campo.reportValidity();

        campo.focus();

        atualizarStatus(mensagem);

        return null;

    }

    function obterDadosCliente() {

        limparErrosFormulario();

        const formulario = $("form-checkout");

        if (!formulario.checkValidity()) {

            formulario.reportValidity();

            return null;

        }

        const dados = new FormData(formulario);

        const perfil = textoSeguro(
            dados.get("perfil"),
            20
        );

        const nome = textoSeguro(
            dados.get("nome"),
            120
        );

        const email = textoSeguro(
            dados.get("email"),
            150
        );

        const whatsapp = normalizarWhatsApp(
            dados.get("whatsapp") ?? ""
        );

        const cidade = textoSeguro(
            dados.get("cidade_uf"),
            100
        );

        const empresarial = [

            "pj",

            "mei"

        ].includes(perfil);

        const razaoSocial = empresarial

            ? textoSeguro(
                dados.get("razao_social"),
                150
            )

            : "";

        const cnpj = empresarial

            ? normalizarCNPJ(
                dados.get("cnpj") ?? ""
            )

            : "";

        const observacoes = textoSeguro(
            dados.get("observacoes"),
            2000
        );

        if (!possuiChave(PERFIS, perfil)) {

            return informarErroCampo(

                "perfil",

                "Selecione um tipo de cliente válido."

            );

        }

        if (nome.length < 3) {

            return informarErroCampo(

                "nome",

                "Informe seu nome corretamente."

            );

        }

        if (

            !email ||

            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

        ) {

            return informarErroCampo(

                "email",

                "Informe um endereço de e-mail válido."

            );

        }

        if (!whatsapp) {

            return informarErroCampo(

                "whatsapp",

                "Informe um telefone válido com DDD."

            );

        }

        if (cidade.length < 3) {

            return informarErroCampo(

                "cidade_uf",

                "Informe sua cidade e estado."

            );

        }

        if (cnpj && !validarCNPJ(cnpj)) {

            return informarErroCampo(

                "cnpj",

                "Informe um CNPJ válido ou deixe o campo em branco."

            );

        }

        return {

            perfil,

            nome,

            email,

            whatsapp,

            cidade_uf: cidade,

            razao_social: razaoSocial,

            cnpj,

            observacoes

        };

    }

    // ==============================================
    // 12. EXIBIÇÃO DOS DADOS DO CLIENTE
    // ==============================================

    function renderizarCliente() {

        const destino = $("resumo-cliente");

        destino.replaceChildren();

        if (!dadosCliente) {

            return;

        }

        adicionarLinha(

            destino,

            "Tipo de cliente",

            PERFIS[dadosCliente.perfil]

        );

        adicionarLinha(

            destino,

            "Nome",

            dadosCliente.nome

        );

        adicionarLinha(

            destino,

            "E-mail",

            dadosCliente.email

        );

        adicionarLinha(

            destino,

            "WhatsApp",

            formatarWhatsApp(
                dadosCliente.whatsapp
            )

        );

        adicionarLinha(

            destino,

            "Cidade e estado",

            dadosCliente.cidade_uf

        );

        if (dadosCliente.razao_social) {

            adicionarLinha(

                destino,

                "Razão social",

                dadosCliente.razao_social

            );

        }

        if (dadosCliente.cnpj) {

            adicionarLinha(

                destino,

                "CNPJ",

                formatarCNPJ(dadosCliente.cnpj)

            );

        }

        if (dadosCliente.observacoes) {

            adicionarLinha(

                destino,

                "Informações adicionais",

                dadosCliente.observacoes

            );

        }

    }

    // ==============================================
    // 13. EXIBIÇÃO DOS SERVIÇOS
    // ==============================================

    function renderizarServicos() {

        const destino = $("resumo-servicos");

        destino.replaceChildren();

        if (!itens.length) {

            destino.append(

                elemento(

                    "p",

                    "Nenhum serviço selecionado."

                )

            );

            return;

        }

        for (const item of itens) {

            const card = elemento("article");

            card.className = "cc-panel";

            card.append(

                elemento(

                    "h3",

                    item.nome

                ),

                elemento(

                    "strong",

                    descricaoPreco(item)

                ),

                elemento(

                    "p",

                    situacaoServico(item)

                )

            );

            if (item.motivo) {

                card.append(

                    elemento(

                        "p",

                        item.motivo

                    )

                );

            }

            // Diagnóstico não equivale
            // ao valor da execução completa.

            if (item.tipo === "diagnostico") {

                card.append(

                    elemento(

                        "p",

                        "O valor informado corresponde ao diagnóstico inicial. A execução será orçada separadamente."

                    )

                );

            }

            // ======================================
            // DETALHES DOS HONORÁRIOS MENSAIS
            // ======================================

            if (

                item.tipo === "mensal" &&

                item.dadosSimulacao

            ) {

                const d = item.dadosSimulacao;

                adicionarLinha(

                    card,

                    "Regime tributário",

                    d.regime

                );

                adicionarLinha(

                    card,

                    "Faturamento anual",

                    d.faixa

                );

                adicionarLinha(

                    card,

                    "Atividade empresarial",

                    d.setor

                );

                adicionarLinha(

                    card,

                    "Quantidade de vínculos",

                    d.vinculos

                );

            }

            // ======================================
            // CHECKLIST DE DOCUMENTAÇÃO
            // ======================================

            if (item.documentos.length) {

                card.append(

                    elemento(

                        "h4",

                        "Documentação inicial"

                    )

                );

                const lista = elemento("ul");

                for (const doc of item.documentos) {

                    const disponivel =

                        item.documentosDisponiveis
                            .includes(doc);

                    const linha = elemento(

                        "li",

                        disponivel

                            ? "✓ " + doc + " — disponível"

                            : doc + " — a providenciar"

                    );

                    if (disponivel) {

                        linha.style.color = "#187C45";

                    }

                    lista.append(linha);

                }

                card.append(lista);

                card.append(

                    elemento(

                        "p",

                        item.documentosDisponiveis.length +

                        " de " +

                        item.documentos.length +

                        " documentos declarados disponíveis."

                    )

                );

            }

            destino.append(card);

        }

    }

    // ==============================================
    // 14. EXIBIÇÃO DOS VALORES
    // ==============================================

    function renderizarFinanceiro() {

        const destino = $("resumo-financeiro");

        destino.replaceChildren();

        const total = calcularTotais();

        adicionarLinha(

            destino,

            "Serviços padronizados",

            money(total.direto)

        );

        adicionarLinha(

            destino,

            "Serviços sob análise",

            money(total.analise)

        );

        adicionarLinha(

            destino,

            "Diagnósticos iniciais",

            money(total.diagnostico)

        );

        destino.append(

            elemento(

                "h3",

                "Total avulso de referência: " +

                money(total.avulso)

            )

        );

        if (total.mensal > 0) {

            adicionarLinha(

                destino,

                "Honorários mensais estimados",

                money(total.mensal) + " / mês"

            );

        }

        if (total.gratuitos > 0) {

            adicionarLinha(

                destino,

                "Serviços gratuitos",

                total.gratuitos

            );

        }

        adicionarLinha(

            destino,

            "Valor autorizado para pagamento",

            money(total.autorizado)

        );

        destino.append(

            elemento(

                "p",

                "Os valores apresentados são referências comerciais e não representam uma cobrança realizada."

            )

        );

        destino.append(

            elemento(

                "p",

                "Honorários mensais não estão somados ao total avulso."

            )

        );

    }

    function renderizarResumo() {

        renderizarCliente();

        renderizarServicos();

        renderizarFinanceiro();

    }

    // ==============================================
    // 15. CONFERÊNCIA DO CARRINHO
    // ==============================================

    function conferirCarrinhoAtual() {

        const atual = carregarCarrinho();

        const assinatura = identificarCarrinho(
            atual
        );

        if (

            assinatura === assinaturaCarrinho

        ) {

            return true;

        }

        itens = atual;

        assinaturaCarrinho = assinatura;

        $("aceite-termos").checked = false;

        $("btn-pagamento").disabled = true;

        $("btn-confirmar").disabled = true;

        configurarWhatsApp();

        if (!itens.length) {

            apresentarCarrinhoVazio();

            return false;

        }

        atualizarStatus(

            "Seu carrinho foi atualizado. Confira novamente os serviços e valores."

        );

        if (dadosCliente) {

            renderizarResumo();

            mostrarEtapa("revisao");

        } else {

            mostrarEtapa("cadastro");

        }

        return false;

    }

    // ==============================================
    // 16. AVANÇAR PARA REVISÃO
    // ==============================================

    function revisar(evento) {

        evento.preventDefault();

        if (!conferirCarrinhoAtual()) {

            return;

        }

        if (!itens.length) {

            apresentarCarrinhoVazio();

            return;

        }

        const cliente = obterDadosCliente();

        if (!cliente) {

            return;

        }

        // Dados pessoais mantidos exclusivamente
        // na memória desta página.
        //
        // Não são gravados no localStorage.

        dadosCliente = cliente;

        $("aceite-termos").checked = false;

        $("btn-pagamento").disabled = true;

        renderizarResumo();

        atualizarStatus(

            "Confira seus dados e os serviços selecionados."

        );

        mostrarEtapa("revisao");

    }

    // ==============================================
    // 17. ACEITE DOS TERMOS
    // ==============================================

    function atualizarAceite() {

        const aceito = $("aceite-termos").checked;

        $("btn-pagamento").disabled =

            !aceito ||

            !dadosCliente ||

            !itens.length;

    }

    // ==============================================
    // 18. FORMAS DE PAGAMENTO
    // ==============================================

    function obterMetodoSelecionado() {

        const selecionado = document.querySelector(

            'input[name="metodo"]:checked'

        );

        if (!selecionado) {

            return null;

        }

        const metodo = selecionado.value;

        return possuiChave(METODOS, metodo)

            ? metodo

            : null;

    }

    function atualizarMetodo() {

        const metodo = obterMetodoSelecionado();

        const destino = $("mensagem-pagamento");

        const total = calcularTotais();

        $("btn-confirmar").disabled = true;

        if (total.direto <= 0) {

            destino.textContent =

                "Não há serviços previstos para pagamento antecipado. Entre em contato para solicitar atendimento ou análise.";

            return;

        }

        if (!metodo) {

            destino.textContent =

                "Selecione sua forma de pagamento preferencial.";

            return;

        }

        let descricao = "";

        switch (metodo) {

            case "pix":

                descricao =

                    "Pix selecionado. O QR Code e o Pix Copia e Cola serão disponibilizados quando a cobrança estiver autorizada.";

                break;

            case "cartao":

                descricao =

                    "Cartão de crédito selecionado. Os dados do cartão serão informados exclusivamente no ambiente do provedor de pagamento.";

                break;

            case "boleto":

                descricao =

                    "Boleto selecionado. A emissão dependerá da autorização da cobrança e da disponibilidade do provedor.";

                break;

        }

        if (!CONFIG.pagamentoHabilitado) {

            descricao +=

                " O pagamento online ainda não está disponível. Utilize nosso atendimento pelo WhatsApp.";

        }

        destino.textContent = descricao;

    }

    // ==============================================
    // 19. ABERTURA DA ETAPA DE PAGAMENTO
    // ==============================================

    function abrirPagamento() {

        if (!conferirCarrinhoAtual()) {

            return;

        }

        if (

            !dadosCliente ||

            !itens.length ||

            !$("aceite-termos").checked

        ) {

            atualizarStatus(

                "Confira seus dados e aceite os termos antes de continuar."

            );

            return;

        }

        const total = calcularTotais();

        const destino = $("valor-pagamento");

        destino.replaceChildren();

        adicionarLinha(

            destino,

            "Total avulso de referência",

            money(total.avulso)

        );

        adicionarLinha(

            destino,

            "Serviços previstos para pagamento antecipado",

            money(total.direto)

        );

        adicionarLinha(

            destino,

            "Serviços sob análise",

            money(total.analise)

        );

        adicionarLinha(

            destino,

            "Diagnósticos iniciais",

            money(total.diagnostico)

        );

        if (total.mensal > 0) {

            adicionarLinha(

                destino,

                "Honorários mensais estimados",

                money(total.mensal) + " / mês"

            );

        }

        destino.append(

            elemento(

                "h3",

                "Valor autorizado para pagamento: " +

                money(total.autorizado)

            )

        );

        if (total.direto > 0) {

            $("metodos-pagamento").hidden = false;

            destino.append(

                elemento(

                    "p",

                    "Você pode consultar as formas de pagamento previstas. Nenhuma cobrança será gerada neste momento."

                )

            );

        } else {

            $("metodos-pagamento").hidden = true;

            destino.append(

                elemento(

                    "p",

                    "Os serviços selecionados não exigem pagamento antecipado neste momento."

                )

            );

        }

        // ==========================================
        // PROTEÇÃO CONTRA COBRANÇA INDEVIDA
        // ==========================================

        $("btn-confirmar").disabled = true;

        $("btn-confirmar").textContent =

            "Pagamento online indisponível";

        atualizarMetodo();

        atualizarStatus(

            "Pedido preparado. Nenhuma solicitação foi registrada ou cobrança realizada."

        );

        configurarWhatsApp();

        mostrarEtapa("pagamento");

    }

    // ==============================================
    // 20. ATENDIMENTO PERSONALIZADO
    // ==============================================

    function configurarWhatsApp() {

        const linhas = [

            "Olá, Casa Contábil!",

            "",

            "Gostaria de informações sobre a contratação dos seguintes serviços:"

        ];

        if (itens.length) {

            for (const item of itens) {

                linhas.push(

                    "- " +

                    item.nome +

                    " — " +

                    descricaoPreco(item)

                );

            }

            const total = calcularTotais();

            linhas.push(

                "",

                "Total avulso de referência: " +

                money(total.avulso)

            );

            if (total.mensal > 0) {

                linhas.push(

                    "Honorários mensais estimados: " +

                    money(total.mensal) +

                    " / mês"

                );

            }

            if (

                etapaAtual === "pagamento" &&

                total.direto > 0

            ) {

                const metodo = obterMetodoSelecionado();

                if (metodo) {

                    linhas.push(

                        "Forma de pagamento preferencial: " +

                        METODOS[metodo]

                    );

                }

            }

            linhas.push(

                "",

                "Gostaria de confirmar os valores, documentos e condições para contratação."

            );

        } else {

            linhas.push(

                "",

                "Gostaria de conhecer os serviços contábeis disponíveis."

            );

        }

        // Não inclui nome, CNPJ, e-mail,
        // observações ou documentos pessoais
        // automaticamente na URL.

        const mensagem = linhas.join("\n");

        const url =

            "https://wa.me/" +

            CONFIG.whatsapp +

            "?text=" +

            encodeURIComponent(mensagem);

        $("link-whatsapp").href = url;

        const flutuantes = document.querySelectorAll(

            ".cc-whatsapp-flutuante"

        );

        for (const link of flutuantes) {

            link.href = url;

        }

    }

    // ==============================================
    // 21. CARRINHO VAZIO
    // ==============================================

    function apresentarCarrinhoVazio() {

        ocultarEtapas();

        dadosCliente = null;

        $("form-checkout").reset();

        atualizarPerfil();

        limparErrosFormulario();

        $("aceite-termos").checked = false;

        $("btn-pagamento").disabled = true;

        $("btn-confirmar").disabled = true;

        $("resumo-cliente").replaceChildren();

        $("resumo-servicos").replaceChildren();

        $("resumo-financeiro").replaceChildren();

        $("valor-pagamento").replaceChildren();

        atualizarStatus(

            "Seu carrinho está vazio. Retorne à central de serviços para selecionar um atendimento."

        );

        configurarWhatsApp();

    }

    // ==============================================
    // 22. RETORNO AO CADASTRO
    // ==============================================

    function voltarCadastro() {

        $("aceite-termos").checked = false;

        $("btn-pagamento").disabled = true;

        atualizarStatus(

            "Você pode corrigir seus dados antes de continuar."

        );

        mostrarEtapa("cadastro");

    }

    // ==============================================
    // 23. RETORNO À REVISÃO
    // ==============================================

    function voltarRevisao() {

        if (!conferirCarrinhoAtual()) {

            return;

        }

        if (!dadosCliente) {

            mostrarEtapa("cadastro");

            return;

        }

        renderizarResumo();

        atualizarStatus(

            "Confira novamente os dados da contratação."

        );

        mostrarEtapa("revisao");

        atualizarAceite();

    }

    // ==============================================
    // 24. BLOQUEIO DO PAGAMENTO
    // ==============================================

    function confirmarPagamento(evento) {

        evento.preventDefault();

        // Mesmo que o botão seja habilitado
        // manualmente pelo navegador,
        // nenhuma cobrança será criada.

        $("btn-confirmar").disabled = true;

        $("mensagem-pagamento").textContent =

            "O pagamento online ainda não está disponível. Entre em contato com a Casa Contábil.";

        return;

    }

    // ==============================================
    // 25. CONFIGURAÇÃO DOS EVENTOS
    // ==============================================

    function configurarEventos() {

        $("perfil").addEventListener(

            "change",

            atualizarPerfil

        );

        $("form-checkout").addEventListener(

            "submit",

            revisar

        );

        $("aceite-termos").addEventListener(

            "change",

            atualizarAceite

        );

        $("btn-pagamento").addEventListener(

            "click",

            abrirPagamento

        );

        $("btn-voltar-cadastro").addEventListener(

            "click",

            voltarCadastro

        );

        $("btn-voltar-revisao").addEventListener(

            "click",

            voltarRevisao

        );

        $("btn-confirmar").addEventListener(

            "click",

            confirmarPagamento

        );

        // Remove erros personalizados
        // quando o cliente corrige o campo.

        const campos = $("form-checkout")
            .querySelectorAll(

                "input, select, textarea"

            );

        for (const campo of campos) {

            campo.addEventListener(

                "input",

                () => {

                    campo.setCustomValidity("");

                }

            );

            campo.addEventListener(

                "change",

                () => {

                    campo.setCustomValidity("");

                }

            );

        }

        // Seleção da forma de pagamento.

        const metodos = document.querySelectorAll(

            'input[name="metodo"]'

        );

        for (const metodo of metodos) {

            metodo.addEventListener(

                "change",

                () => {

                    atualizarMetodo();

                    configurarWhatsApp();

                }

            );

        }

        // Formatação do CNPJ ao sair do campo.

        $("cnpj").addEventListener(

            "blur",

            () => {

                const cnpj = normalizarCNPJ(

                    $("cnpj").value

                );

                if (cnpj.length === 14) {

                    $("cnpj").value =

                        formatarCNPJ(cnpj);

                }

            }

        );

        // Formatação do telefone.

        $("whatsapp").addEventListener(

            "blur",

            () => {

                const numero = normalizarWhatsApp(

                    $("whatsapp").value

                );

                if (numero) {

                    $("whatsapp").value =

                        formatarWhatsApp(numero);

                }

            }

        );

    }

    // ==============================================
    // 26. SINCRONIZAÇÃO ENTRE ABAS
    // ==============================================

    window.addEventListener(

        "storage",

        evento => {

            if (!inicializado) {

                return;

            }

            if (

                evento.key === CONFIG.chaveCarrinho ||

                evento.key === null

            ) {

                conferirCarrinhoAtual();

            }

        }

    );

    // ==============================================
    // 27. RECUPERAÇÃO DA PÁGINA
    // ==============================================

    window.addEventListener(

        "pageshow",

        evento => {

            if (

                inicializado &&

                evento.persisted

            ) {

                conferirCarrinhoAtual();

                $("btn-confirmar").disabled = true;

            }

        }

    );

    // ==============================================
    // 28. INICIALIZAÇÃO DO CHECKOUT
    // ==============================================

    function iniciar() {

        if (inicializado) {

            return;

        }

        const idsObrigatorios = [

            "checkout-status",

            "etapa-cadastro",

            "etapa-revisao",

            "etapa-pagamento",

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

            "aceite-termos",

            "btn-pagamento",

            "btn-voltar-cadastro",

            "valor-pagamento",

            "metodos-pagamento",

            "mensagem-pagamento",

            "btn-confirmar",

            "btn-voltar-revisao",

            "link-whatsapp"

        ];

        const ausentes = idsObrigatorios.filter(

            id => !$(id)

        );

        if (ausentes.length) {

            console.error(

                "Elementos obrigatórios ausentes no checkout:",

                ausentes

            );

            return;

        }

        // Garante que nenhuma cobrança
        // esteja disponível ao carregar a página.

        $("btn-confirmar").disabled = true;

        $("btn-pagamento").disabled = true;

        $("aceite-termos").checked = false;

        $("form-checkout").reset();

        dadosCliente = null;

        itens = carregarCarrinho();

        assinaturaCarrinho = identificarCarrinho(

            itens

        );

        configurarEventos();

        atualizarPerfil();

        configurarWhatsApp();

        inicializado = true;

        if (!itens.length) {

            apresentarCarrinhoVazio();

            return;

        }

        atualizarStatus(

            itens.length +

            (

                itens.length === 1

                    ? " serviço selecionado."

                    : " serviços selecionados."

            ) +

            " Preencha seus dados para continuar."

        );

        mostrarEtapa(

            "cadastro",

            false

        );

        console.info(

            CONFIG.empresa +

            " — Checkout " +

            CONFIG.versao

        );

    }

    // ==============================================
    // 29. CARREGAMENTO DA PÁGINA
    // ==============================================

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            iniciar

        );

    } else {

        iniciar();

    }

})();

// ==============================================
// FIM DO ARQUIVO CHECKOUT.JS
// CASA CONTÁBIL — VERSÃO 1.4
// ==============================================
