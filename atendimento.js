
"use strict";

(() => {

    // ==========================================
    // CASA CONTÁBIL — ATENDIMENTO 1.4
    // ==========================================

    const CHAVE = "cc_carrinho_v2";
    const SERVICOS_POR_PAGINA = 4;

    let limiteCatalogo = SERVICOS_POR_PAGINA;

    const $ = id => document.getElementById(id);

    const money = centavos =>
        new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(centavos / 100);

    function elemento(tag, texto = "") {
        const e = document.createElement(tag);
        e.textContent = texto;
        return e;
    }

    function botao(texto, acao) {
        const b = elemento("button", texto);
        b.type = "button";
        b.addEventListener("click", acao);
        return b;
    }

    // ==========================================
    // 01. CADASTRO DOS SERVIÇOS
    // Valores expressos em centavos
    // ==========================================

    function servico(
        codigo, nome, preco, tipo,
        consultaPrevia, documentos,
        motivo = "", ativo = true
    ) {
        return {
            codigo,
            nome,
            preco,
            tipo,
            consultaPrevia,
            documentos,
            motivo,
            ativo,
            quantidade: 1,
            escopoValidado: false,
            pagamentoAntecipado:
                !consultaPrevia &&
                ["fixo", "sessao"].includes(tipo)
        };
    }

    const CATALOGO = [

        servico(
            "mei-abertura",
            "Formalização de MEI",
            0, "gratuito", false,
            [
                "Atividade pretendida",
                "Endereço pretendido",
                "Informações cadastrais"
            ]
        ),

        servico(
            "mei-alteracao",
            "Alteração de MEI",
            40000, "fixo", false,
            [
                "CCMEI",
                "Descrição da alteração"
            ]
        ),

        servico(
            "mei-baixa",
            "Baixa de MEI",
            60000, "variavel", true,
            [
                "CCMEI",
                "Situação das obrigações",
                "Informações sobre débitos"
            ],
            "Necessária análise das pendências."
        ),

        servico(
            "dasn",
            "Declaração anual DASN-SIMEI",
            25000, "fixo", false,
            [
                "CNPJ",
                "Receitas anuais",
                "Informações sobre empregados",
                "Ano da declaração"
            ]
        ),

        servico(
            "dirpf",
            "Declaração de Imposto de Renda PF",
            30000, "variavel", true,
            [
                "Ano-exercício",
                "Comprovantes de rendimentos",
                "Informações de bens e direitos",
                "Informações de dependentes"
            ],
            "O valor depende da complexidade da declaração."
        ),

        servico(
            "ditr",
            "Declaração de ITR",
            35000, "variavel", true,
            [
                "CIB",
                "Dados do imóvel rural",
                "CCIR, quando aplicável",
                "Informações sobre utilização da terra"
            ],
            "Necessária análise dos dados do imóvel rural."
        ),

        servico(
            "nfse",
            "Emissão de NFS-e",
            5000, "fixo", false,
            [
                "Dados da operação",
                "Dados do tomador",
                "Inscrição municipal, quando aplicável"
            ]
        ),

        servico(
            "nfe",
            "Emissão de NF-e",
            10000, "variavel", true,
            [
                "Dados da operação",
                "Dados dos produtos",
                "Inscrição estadual, quando aplicável"
            ],
            "Necessária análise da operação e tributação."
        ),

        servico(
            "cnd",
            "Emissão de certidão",
            20000, "fixo", false,
            [
                "Identificação do contribuinte",
                "Tipo de certidão solicitada"
            ]
        ),

        servico(
            "consultoria",
            "Consultoria contábil",
            25000, "sessao", false,
            [
                "Descrição da demanda",
                "Documentos relacionados ao assunto"
            ]
        ),

        servico(
            "tributaria",
            "Consultoria tributária",
            62500, "sessao", false,
            [
                "Regime tributário",
                "Descrição da demanda",
                "Informações fiscais"
            ]
        ),

        servico(
            "planejamento",
            "Planejamento tributário",
            76000, "variavel", true,
            [
                "Regime tributário",
                "Faturamento",
                "Atividades empresariais",
                "Informações sobre despesas"
            ],
            "Necessária avaliação técnica."
        ),

        servico(
            "rescisao",
            "Cálculo de rescisão trabalhista",
            10000, "variavel", true,
            [
                "Dados do vínculo empregatício",
                "Histórico de remuneração",
                "Motivo do desligamento",
                "Convenção coletiva aplicável"
            ],
            "Necessária análise das condições trabalhistas."
        ),

        servico(
            "abertura-sn",
            "Abertura de empresa - Simples Nacional",
            80000, "variavel", true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social"
            ],
            "Necessária análise de viabilidade."
        ),

        servico(
            "abertura-lp",
            "Abertura de empresa - Lucro Presumido",
            95000, "variavel", true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social"
            ],
            "Necessária análise societária e tributária."
        ),

        servico(
            "abertura-lr",
            "Abertura de empresa - Lucro Real",
            120000, "variavel", true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social",
                "Projeção de faturamento"
            ],
            "Necessária análise contábil e fiscal."
        ),

        servico(
            "alteracao",
            "Alteração empresarial",
            60000, "variavel", true,
            [
                "Contrato social",
                "CNPJ",
                "Descrição da alteração"
            ],
            "Necessária análise dos atos empresariais."
        ),

        servico(
            "baixa",
            "Baixa empresarial",
            80000, "variavel", true,
            [
                "Contrato social",
                "CNPJ",
                "Situação fiscal",
                "Informações sobre obrigações pendentes"
            ],
            "Necessária análise das obrigações."
        ),

        servico(
            "mensal",
            "Contabilidade mensal",
            40000, "mensal", true,
            [
                "CNPJ e ato constitutivo",
                "Documentos fiscais",
                "Informações de folha"
            ],
            "Honorários sujeitos à aprovação e contrato."
        ),

        servico(
            "regularizacao",
            "Regularização empresarial",
            35000, "diagnostico", true,
            [
                "CNPJ",
                "Relatórios de pendências",
                "Notificações recebidas"
            ],
            "Execução orçada separadamente."
        ),

        servico(
            "recuperacao-creditos",
            "Recuperação de créditos tributários",
            50000, "diagnostico", true,
            [
                "Documentos fiscais",
                "Apurações tributárias",
                "Comprovantes de recolhimento"
            ],
            "Necessária análise dos créditos."
        ),

        servico(
            "balanco-retroativo",
            "Balanço patrimonial retroativo",
            35000, "diagnostico", true,
            [
                "Balancetes existentes",
                "Extratos bancários",
                "Documentos contábeis"
            ],
            "Valor da execução sujeito à análise."
        ),

        servico(
            "escrituracao-retroativa",
            "Escrituração contábil retroativa",
            40000, "diagnostico", true,
            [
                "Documentos contábeis",
                "Documentos fiscais",
                "Períodos pendentes"
            ],
            "Necessário avaliar o volume de documentos."
        ),

        servico(
            "revisao-fiscal",
            "Revisão fiscal",
            62500, "diagnostico", true,
            [
                "Apurações fiscais",
                "Declarações transmitidas",
                "Documentos fiscais"
            ],
            "Necessária definição do escopo."
        ),

        servico(
            "diagnostico-endividamento",
            "Diagnóstico de endividamento",
            35000, "diagnostico", true,
            [
                "Relação de dívidas",
                "Contratos financeiros",
                "Informações de receitas e despesas"
            ],
            "Necessária análise financeira."
        ),

        servico(
            "reestruturacao",
            "Reestruturação empresarial",
            62500, "diagnostico", true,
            [
                "Contrato social",
                "Demonstrações contábeis",
                "Descrição dos objetivos empresariais"
            ],
            "Necessária definição individual do projeto."
        ),

        servico(
            "pericia",
            "Perícia contábil",
            50000, "diagnostico", true,
            [
                "Descrição da demanda",
                "Documentos relacionados ao objeto da perícia"
            ],
            "Sujeito à habilitação profissional.",
            false
        ),

        servico(
            "auditoria",
            "Auditoria contábil",
            75000, "diagnostico", true,
            [
                "Demonstrações contábeis",
                "Descrição do objeto da auditoria"
            ],
            "Sujeito à habilitação profissional.",
            false
        )

    ];

    // ==========================================
    // 02. ESTADO DO CARRINHO
    // ==========================================

    const carrinho = new Map();

    const documentosMarcados = new Set();

    const tabelaMensal =
        Array.isArray(window.PRECOS_MENSAIS)
            ? window.PRECOS_MENSAIS
            : [];

    // ==========================================
    // 03. SALVAMENTO DO CARRINHO
    // ==========================================

    function salvarCarrinho() {

        const itens = Array.from(carrinho.values())
            .map(item => ({

                ...item,

                documentosDisponiveis:
                    item.documentos.filter(
                        doc => documentosMarcados.has(doc)
                    )

            }));

        try {

            localStorage.setItem(
                CHAVE,
                JSON.stringify(itens)
            );

            // Remove o armazenamento antigo
            // somente depois de salvar corretamente.

            try {
                sessionStorage.removeItem(CHAVE);
            } catch {
                // O carrinho já foi salvo.
            }

            return true;

        } catch (erro) {

            console.error(
                "Erro ao salvar carrinho:",
                erro
            );

            return false;
        }
    }

    // ==========================================
    // 04. RECUPERAÇÃO DO CARRINHO
    // ==========================================

    function restaurarCarrinho() {

        carrinho.clear();
        documentosMarcados.clear();

        try {

            const conteudo =
                localStorage.getItem(CHAVE) ??
                sessionStorage.getItem(CHAVE) ??
                "[]";

            const itens = JSON.parse(conteudo);

            if (!Array.isArray(itens)) return;

            for (const salvo of itens.slice(0, 28)) {

                if (
                    !salvo ||
                    typeof salvo !== "object"
                ) {
                    continue;
                }

                // Recupera os preços do catálogo atual.
                // Não utiliza preços antigos salvos
                // diretamente no navegador.

                const base = CATALOGO.find(
                    s =>
                        s.codigo === salvo.codigo &&
                        s.ativo
                );

                if (!base) continue;

                let item = { ...base };

                // Recalcula os honorários mensais.

                if (base.tipo === "mensal") {

                    const d = salvo.dadosSimulacao;

                    if (!d) continue;

                    const valor = obterValorMensal(d);

                    if (valor === null) continue;

                    item = {

                        ...base,

                        preco: valor,

                        nome:
                            "Contabilidade mensal — " +
                            d.regime,

                        dadosSimulacao: {
                            regime: d.regime,
                            faixa: d.faixa,
                            setor: d.setor,
                            vinculos: d.vinculos
                        }

                    };
                }

                carrinho.set(item.codigo, item);

                if (
                    Array.isArray(
                        salvo.documentosDisponiveis
                    )
                ) {

                    for (
                        const doc of
                        salvo.documentosDisponiveis
                    ) {

                        if (
                            item.documentos.includes(doc)
                        ) {
                            documentosMarcados.add(doc);
                        }
                    }
                }
            }

        } catch (erro) {

            console.error(
                "Erro ao recuperar carrinho:",
                erro
            );

            carrinho.clear();

            documentosMarcados.clear();
        }
    }

    // ==========================================
    // 05. ADICIONAR E REMOVER SERVIÇOS
    // ==========================================

    function adicionarServico(item) {

        if (!item.ativo) return;

        carrinho.set(
            item.codigo,
            { ...item }
        );

        renderizarCarrinho();
    }

    function removerServico(codigo) {

        carrinho.delete(codigo);

        renderizarCarrinho();
    }

    // ==========================================
    // 06. REGRAS COMERCIAIS
    // ==========================================

    function apresentarPreco(item) {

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

            default:

                return "A partir de " +
                    money(item.preco);
        }
    }

    function potencialPagamentoDireto(item) {

        return (
            item.ativo === true &&
            item.consultaPrevia === false &&
            item.pagamentoAntecipado === true &&
            ["fixo", "sessao"].includes(item.tipo) &&
            item.preco > 0
        );
    }

    function situacaoServico(item) {

        if (!item.ativo) {

            return "🔒 Temporariamente indisponível";
        }

        if (item.tipo === "gratuito") {

            return "Sem cobrança";
        }

        if (item.consultaPrevia) {

            return "🔒 Consulta prévia obrigatória";
        }

        if (potencialPagamentoDireto(item)) {

            return "Serviço padronizado";
        }

        return "Sujeito à análise";
    }

    // ==========================================
    // 07. EXIBIÇÃO DO CATÁLOGO
    // ==========================================

    function renderizarCatalogo() {

        $("catalogo").replaceChildren();

        const servicosAvulsos = CATALOGO.filter(
            item => item.codigo !== "mensal"
        );

        const visiveis = servicosAvulsos.slice(
            0,
            limiteCatalogo
        );

        for (const item of visiveis) {

            const card = elemento("article");

            const preco = elemento(
                "p",
                apresentarPreco(item)
            );

            preco.style.fontWeight = "700";
            preco.style.color = "#0A2540";

            const status = elemento(
                "p",
                situacaoServico(item)
            );

            status.style.fontSize = "13px";

            status.style.color =
                item.consultaPrevia || !item.ativo
                    ? "#92400E"
                    : "#475569";

            card.append(

                elemento("h3", item.nome),

                preco,

                status

            );

            if (item.motivo) {

                card.append(
                    elemento("p", item.motivo)
                );
            }

            if (item.tipo === "diagnostico") {

                card.append(

                    elemento(
                        "p",
                        "A execução será orçada separadamente."
                    )

                );
            }

            const selecionado =
                carrinho.has(item.codigo);

            const adicionar = botao(

                !item.ativo
                    ? "Indisponível"
                    : selecionado
                        ? "✓ Adicionado"
                        : "+ Adicionar ao carrinho",

                () => adicionarServico(item)

            );

            adicionar.disabled =
                !item.ativo || selecionado;

            card.append(adicionar);

            $("catalogo").append(card);
        }

        // Controle da quantidade de cartões.

        $("ver-mais").hidden =
            limiteCatalogo >= servicosAvulsos.length;

        $("ver-menos").hidden =
            limiteCatalogo <= SERVICOS_POR_PAGINA;

        const restantes = Math.max(
            0,
            servicosAvulsos.length - limiteCatalogo
        );

        $("ver-mais").textContent =
            "+ Ver mais serviços (" +
            restantes +
            " restantes)";

        $("ver-mais").setAttribute(
            "aria-expanded",
            String(
                limiteCatalogo > SERVICOS_POR_PAGINA
            )
        );
    }

    // ==========================================
    // 08. CÁLCULO DOS TOTAIS
    // ==========================================

    function calcularTotais() {

        const t = {

            direto: 0,

            analise: 0,

            diagnostico: 0,

            mensal: 0,

            avulso: 0,

            pagamentoLiberado: 0,

            gratuitos: 0

        };

        for (const item of carrinho.values()) {

            if (!item.ativo) continue;

            if (item.tipo === "gratuito") {

                t.gratuitos++;

            } else if (item.tipo === "mensal") {

                t.mensal += item.preco;

            } else if (item.tipo === "diagnostico") {

                t.diagnostico += item.preco;

            } else if (
                potencialPagamentoDireto(item)
            ) {

                t.direto += item.preco;

            } else {

                t.analise += item.preco;
            }
        }

        t.avulso =
            t.direto +
            t.analise +
            t.diagnostico;

        // Nenhum pagamento é autorizado
        // exclusivamente pelo navegador.

        t.pagamentoLiberado = 0;

        return t;
    }

    // ==========================================
    // 09. CONTROLES DO CARRINHO
    // ==========================================

    function atualizarControlesCarrinho() {

        $("quantidade-carrinho").textContent =
            String(carrinho.size);

        $("limpar-carrinho").disabled =
            carrinho.size === 0;

        $("salvar-carrinho").disabled =
            carrinho.size === 0;

        $("continuar").disabled =
            carrinho.size === 0;
    }

    // ==========================================
    // 10. EXIBIÇÃO DO CARRINHO
    // ==========================================

    function renderizarCarrinho() {

        $("carrinho").replaceChildren();

        $("total").replaceChildren();

        if (!carrinho.size) {

            $("carrinho").append(

                elemento(
                    "p",
                    "Seu carrinho está vazio."
                )

            );

        } else {

            for (const item of carrinho.values()) {

                const linha = elemento("div");

                linha.className = "cc-line";

                const info = elemento("div");

                info.append(

                    elemento("strong", item.nome),

                    elemento(
                        "p",
                        apresentarPreco(item)
                    ),

                    elemento(
                        "p",
                        situacaoServico(item)
                    )

                );

                const remover = botao(

                    "Remover",

                    () => removerServico(item.codigo)

                );

                remover.setAttribute(
                    "aria-label",
                    "Remover " + item.nome
                );

                linha.append(info, remover);

                $("carrinho").append(linha);
            }

            const t = calcularTotais();

            $("total").append(

                elemento(
                    "p",
                    "Serviços padronizados: " +
                    money(t.direto)
                ),

                elemento(
                    "p",
                    "Serviços sob análise: " +
                    money(t.analise)
                ),

                elemento(
                    "p",
                    "Diagnósticos iniciais: " +
                    money(t.diagnostico)
                ),

                elemento(
                    "strong",
                    "Total avulso de referência: " +
                    money(t.avulso)
                ),

                elemento(
                    "p",
                    "Honorários mensais estimados: " +
                    money(t.mensal) +
                    " / mês"
                ),

                elemento(
                    "p",
                    "Disponível para pagamento agora: " +
                    money(t.pagamentoLiberado)
                ),

                elemento(
                    "p",
                    "Tributos, taxas públicas e despesas adicionais não inclusos."
                )

            );

            if (t.gratuitos > 0) {

                $("total").append(

                    elemento(
                        "p",
                        "Serviços gratuitos: " +
                        t.gratuitos
                    )

                );
            }
        }

        renderizarDocumentos();

        renderizarCatalogo();

        atualizarControlesCarrinho();

        const salvo = salvarCarrinho();

        $("status-carrinho").textContent =
            !salvo
                ? "Não foi possível salvar o carrinho neste navegador."
                : carrinho.size === 0
                    ? "Nenhum serviço selecionado."
                    : "✓ Seu carrinho está salvo neste navegador.";
    }

    // ==========================================
    // 11. CHECKLIST DE DOCUMENTOS
    // ==========================================

    function renderizarDocumentos() {

        $("docs").replaceChildren();

        const documentos = new Set();

        for (const item of carrinho.values()) {

            item.documentos.forEach(
                doc => documentos.add(doc)
            );
        }

        // Remove marcações de documentos
        // que não são mais necessários.

        for (const doc of documentosMarcados) {

            if (!documentos.has(doc)) {

                documentosMarcados.delete(doc);
            }
        }

        if (!documentos.size) {

            $("docs").append(

                elemento(
                    "p",
                    "Adicione serviços para consultar a documentação."
                )

            );

            return;
        }

        $("docs").append(

            elemento(
                "p",
                "Marque os documentos que você já possui."
            )

        );

        const progresso = elemento("p");

        progresso.setAttribute(
            "aria-live",
            "polite"
        );

        function atualizarProgresso() {

            progresso.textContent =
                documentosMarcados.size +
                " de " +
                documentos.size +
                " documentos disponíveis.";
        }

        atualizarProgresso();

        $("docs").append(progresso);

        for (const doc of documentos) {

            const label = elemento("label");

            label.className = "cc-check";

            const checkbox =
                document.createElement("input");

            checkbox.type = "checkbox";

            checkbox.checked =
                documentosMarcados.has(doc);

            checkbox.addEventListener(
                "change",
                () => {

                    if (checkbox.checked) {

                        documentosMarcados.add(doc);

                    } else {

                        documentosMarcados.delete(doc);
                    }

                    atualizarProgresso();

                    const salvo = salvarCarrinho();

                    if (!salvo) {

                        $("status-carrinho").textContent =
                            "Não foi possível salvar a documentação marcada.";
                    }
                }
            );

            label.append(

                checkbox,

                document.createTextNode(doc)

            );

            $("docs").append(label);
        }
    }

    // ==========================================
    // 12. SIMULADOR DE HONORÁRIOS
    // ==========================================

    function preencherOpcoes(id, valores) {

        $(id).replaceChildren(

            ...valores.map(
                v => new Option(v, v)
            )

        );
    }

    function obterValorMensal(d) {

        if (!d || typeof d !== "object") {

            return null;
        }

        const linha = tabelaMensal.find(r =>

            r.regime === d.regime &&

            r.faixa === d.faixa &&

            r.setor === d.setor

        );

        const n = d.vinculos;

        if (

            !linha ||

            !Number.isInteger(n) ||

            n < 0 ||

            n > 10000 ||

            !Number.isFinite(Number(linha.valor)) ||

            Number(linha.valor) <= 0

        ) {

            return null;
        }

        // ======================================
        // DEPARTAMENTO PESSOAL
        // Valor unitário por vínculo em centavos
        // ======================================

        const unitario =

            n <= 2 ? 16550 :

            n <= 5 ? 14560 :

            n <= 10 ? 12950 :

            n <= 20 ? 11820 :

            n <= 40 ? 10750 :

            8730;

        const honorarioContabil =
            Math.round(
                Number(linha.valor) * 100
            );

        const honorarioDepartamentoPessoal =
            n * unitario;

        const total =

            honorarioContabil +

            honorarioDepartamentoPessoal;

        return Number.isSafeInteger(total)

            ? total

            : null;
    }

    function dadosSimulacao() {

        return {

            regime: $("regime").value,

            faixa: $("faixa").value,

            setor: $("setor").value,

            vinculos:
                $("vinculos").value.trim() === ""

                    ? NaN

                    : Number($("vinculos").value)

        };
    }

    function calcularMensal() {

        const valor = obterValorMensal(
            dadosSimulacao()
        );

        $("mensal").disabled =
            valor === null;

        $("estimativa").textContent =

            valor === null

                ? "Não foi possível calcular. Necessária consulta."

                : "Honorário mensal estimado: " +
                    money(valor) +
                    " / mês — sujeito à aprovação do contador.";

        return valor;
    }

    function sincronizarFaixas() {

        const regime = $("regime").value;

        preencherOpcoes(

            "faixa",

            [...new Set(

                tabelaMensal

                    .filter(
                        r => r.regime === regime
                    )

                    .map(
                        r => r.faixa
                    )

            )]

        );

        calcularMensal();
    }

    // ==========================================
    // 13. INICIALIZAÇÃO DO SIMULADOR
    // ==========================================

    function inicializarSimulador() {

        preencherOpcoes(

            "regime",

            [...new Set(

                tabelaMensal.map(
                    r => r.regime
                )

            )]

        );

        preencherOpcoes(

            "setor",

            [...new Set(

                tabelaMensal.map(
                    r => r.setor
                )

            )]

        );

        $("regime").addEventListener(

            "change",

            sincronizarFaixas

        );

        for (
            const id of [
                "faixa",
                "setor",
                "vinculos"
            ]
        ) {

            $(id).addEventListener(

                "input",

                calcularMensal

            );
        }

        $("mensal").addEventListener(
            "click",
            () => {

                const valor = calcularMensal();

                if (valor === null) return;

                const d = dadosSimulacao();

                const base = CATALOGO.find(
                    s => s.codigo === "mensal"
                );

                adicionarServico({

                    ...base,

                    preco: valor,

                    nome:
                        "Contabilidade mensal — " +
                        d.regime,

                    dadosSimulacao: d

                });
            }
        );

        sincronizarFaixas();

        restaurarSimulador();
    }

    function restaurarSimulador() {

        const salvo =
            carrinho.get("mensal")?.dadosSimulacao;

        if (!salvo) return;

        $("regime").value = salvo.regime;

        sincronizarFaixas();

        $("faixa").value = salvo.faixa;

        $("setor").value = salvo.setor;

        $("vinculos").value = salvo.vinculos;

        calcularMensal();
    }

    // ==========================================
    // 14. LIMPEZA DO CARRINHO
    // ==========================================

    function limparCarrinho() {

        if (!carrinho.size) return;

        const confirmado = window.confirm(

            "Deseja remover todos os serviços " +

            "e documentos marcados do carrinho?"

        );

        if (!confirmado) return;

        carrinho.clear();

        documentosMarcados.clear();

        $("vinculos").value = "0";

        if ($("regime").options.length) {

            $("regime").selectedIndex = 0;
        }

        if ($("setor").options.length) {

            $("setor").selectedIndex = 0;
        }

        sincronizarFaixas();

        renderizarCarrinho();

        // Salva uma lista vazia para impedir
        // a recuperação de itens antigos.

        const salvo = salvarCarrinho();

        $("status-carrinho").textContent =

            salvo

                ? "Carrinho limpo com sucesso."

                : "Carrinho limpo nesta página, mas não foi possível atualizar o armazenamento.";
    }

    // ==========================================
    // 15. NAVEGAÇÃO E CONTROLES COMERCIAIS
    // ==========================================

    function configurarControlesComerciais() {

        // Exibir mais quatro serviços.

        $("ver-mais").addEventListener(
            "click",
            () => {

                limiteCatalogo +=
                    SERVICOS_POR_PAGINA;

                renderizarCatalogo();
            }
        );

        // Retornar aos quatro serviços iniciais.

        $("ver-menos").addEventListener(
            "click",
            () => {

                limiteCatalogo =
                    SERVICOS_POR_PAGINA;

                renderizarCatalogo();

                $("catalogo").scrollIntoView({

                    behavior: "smooth",

                    block: "start"

                });
            }
        );

        // Salvar e retornar à página inicial.

        $("salvar-carrinho").addEventListener(
            "click",
            () => {

                if (!salvarCarrinho()) {

                    alert(

                        "Não foi possível salvar o carrinho. " +

                        "Verifique as configurações do navegador."

                    );

                    return;
                }

                window.location.href =
                    "index.html";
            }
        );

        // Limpar carrinho.

        $("limpar-carrinho").addEventListener(

            "click",

            limparCarrinho

        );
    }

    // ==========================================
    // 16. FINALIZAÇÃO DA CONTRATAÇÃO
    // ==========================================

    function finalizarContratacao() {

        if (!carrinho.size) {

            alert(
                "Selecione pelo menos um serviço."
            );

            return;
        }

        if (!salvarCarrinho()) {

            alert(

                "Não foi possível transferir o carrinho. " +

                "Confira as configurações do navegador."

            );

            return;
        }

        // O cadastro será realizado
        // exclusivamente na página de checkout.

        window.location.href = "checkout.html";
    }

    // ==========================================
    // 17. INICIALIZAÇÃO DO SISTEMA
    // ==========================================

    function iniciar() {

        const ids = [

            "catalogo",

            "regime",

            "faixa",

            "setor",

            "vinculos",

            "estimativa",

            "mensal",

            "carrinho",

            "total",

            "docs",

            "continuar",

            "ver-mais",

            "ver-menos",

            "quantidade-carrinho",

            "limpar-carrinho",

            "salvar-carrinho",

            "status-carrinho"

        ];

        const ausentes = ids.filter(
            id => !$(id)
        );

        if (ausentes.length) {

            console.error(

                "Elementos HTML ausentes:",

                ausentes

            );

            return;
        }

        if (!tabelaMensal.length) {

            console.warn(

                "Tabela de honorários não carregada. " +

                "Verifique o arquivo precos.js."

            );
        }

        restaurarCarrinho();

        inicializarSimulador();

        configurarControlesComerciais();

        $("continuar").addEventListener(

            "click",

            finalizarContratacao

        );

        renderizarCarrinho();

        console.info(

            "Casa Contábil — Atendimento 1.4"

        );
    }

    // ==========================================
    // 18. CARREGAMENTO DA PÁGINA
    // ==========================================

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            iniciar

        );

    } else {

        iniciar();
    }

    // ==========================================
    // 19. RECUPERAÇÃO AO VOLTAR PARA A PÁGINA
    // ==========================================

    window.addEventListener(
        "pageshow",
        evento => {

            if (
                evento.persisted &&
                $("carrinho")
            ) {

                restaurarCarrinho();

                restaurarSimulador();

                renderizarCarrinho();
            }
        }
    );

    // ==========================================
    // 20. SINCRONIZAÇÃO ENTRE ABAS
    // ==========================================

    window.addEventListener(
        "storage",
        evento => {

            if (

                (evento.key === CHAVE ||
                 evento.key === null) &&

                $("carrinho")

            ) {

                restaurarCarrinho();

                restaurarSimulador();

                renderizarCarrinho();
            }
        }
    );

})();

// ==========================================
// FIM DO ARQUIVO ATENDIMENTO.JS
// CASA CONTÁBIL — VERSÃO 1.4
// ==========================================
