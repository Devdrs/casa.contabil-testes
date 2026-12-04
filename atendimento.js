
"use strict";

(() => {

    // ==================================================
    // CASA CONTABIL
    // ATENDIMENTO.JS
    // VERSAO 3.0.0
    //
    // CATALOGO DE SERVICOS
    // SIMULADOR DE HONORARIOS
    // CARRINHO AUTOMATICO
    // INTEGRACAO COM CHECKOUT
    // ==================================================

    const VERSAO = "3.0.0";

    const CHAVE = "cc_carrinho_v2";

    const SERVICOS_POR_PAGINA = 4;

    const LIMITE_SERVICOS = 28;

    let limiteCatalogo = SERVICOS_POR_PAGINA;

    let iniciado = false;

    const $ = id => document.getElementById(id);

    const money = centavos =>
        new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(centavos / 100);

    // ==================================================
    // 01. FUNCOES AUXILIARES
    // ==================================================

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

    function informarStatus(mensagem) {

        const status = $("status-carrinho");

        if (status) {

            status.textContent = mensagem;
        }
    }

    // ==================================================
    // 02. ESTRUTURA DOS SERVICOS
    //
    // Valores expressos em centavos.
    //
    // A documentacao permanece no cadastro interno.
    // Nao sera exibida durante a contratacao.
    //
    // Nenhum pagamento sera autorizado pelo navegador.
    // ==================================================

    function servico(
        codigo,
        nome,
        preco,
        tipo,
        consultaPrevia,
        documentos,
        motivo = "",
        ativo = true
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

    // ==================================================
    // 03. CATALOGO DE SERVICOS
    // ==================================================

    const CATALOGO = [

        // ----------------------------------------------
        // MICROEMPREENDEDOR INDIVIDUAL
        // ----------------------------------------------

        servico(
            "mei-abertura",
            "Formalização de MEI",
            0,
            "gratuito",
            false,
            [
                "Atividade pretendida",
                "Endereço pretendido",
                "Informações cadastrais"
            ]
        ),

        servico(
            "mei-alteracao",
            "Alteração de MEI",
            40000,
            "fixo",
            false,
            [
                "CCMEI",
                "Descrição da alteração"
            ]
        ),

        servico(
            "mei-baixa",
            "Baixa de MEI",
            60000,
            "variavel",
            true,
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
            25000,
            "fixo",
            false,
            [
                "CNPJ",
                "Receitas anuais",
                "Informações sobre empregados",
                "Ano da declaração"
            ]
        ),

        // ----------------------------------------------
        // PESSOA FISICA E PRODUTOR RURAL
        // ----------------------------------------------

        servico(
            "dirpf",
            "Declaração de Imposto de Renda PF",
            30000,
            "variavel",
            true,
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
            35000,
            "variavel",
            true,
            [
                "CIB",
                "Dados do imóvel rural",
                "CCIR, quando aplicável",
                "Informações sobre utilização da terra"
            ],
            "Necessária análise dos dados do imóvel rural."
        ),

        // ----------------------------------------------
        // DOCUMENTOS FISCAIS E CERTIDOES
        // ----------------------------------------------

        servico(
            "nfse",
            "Emissão de NFS-e",
            5000,
            "fixo",
            false,
            [
                "Dados da operação",
                "Dados do tomador",
                "Inscrição municipal, quando aplicável"
            ]
        ),

        servico(
            "nfe",
            "Emissão de NF-e",
            10000,
            "variavel",
            true,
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
            20000,
            "fixo",
            false,
            [
                "Identificação do contribuinte",
                "Tipo de certidão solicitada"
            ]
        ),

        // ----------------------------------------------
        // CONSULTORIAS
        // ----------------------------------------------

        servico(
            "consultoria",
            "Consultoria contábil",
            25000,
            "sessao",
            false,
            [
                "Descrição da demanda",
                "Documentos relacionados ao assunto"
            ]
        ),

        servico(
            "tributaria",
            "Consultoria tributária",
            62500,
            "sessao",
            false,
            [
                "Regime tributário",
                "Descrição da demanda",
                "Informações fiscais"
            ]
        ),

        servico(
            "planejamento",
            "Planejamento tributário",
            76000,
            "variavel",
            true,
            [
                "Regime tributário",
                "Faturamento",
                "Atividades empresariais",
                "Informações sobre despesas"
            ],
            "Necessária avaliação técnica."
        ),

        // ----------------------------------------------
        // DEPARTAMENTO PESSOAL
        // ----------------------------------------------

        servico(
            "rescisao",
            "Cálculo de rescisão trabalhista",
            10000,
            "variavel",
            true,
            [
                "Dados do vínculo empregatício",
                "Histórico de remuneração",
                "Motivo do desligamento",
                "Convenção coletiva aplicável"
            ],
            "Necessária análise das condições trabalhistas."
        ),

        // ----------------------------------------------
        // ABERTURA DE EMPRESAS
        // ----------------------------------------------

        servico(
            "abertura-sn",
            "Abertura de empresa - Simples Nacional",
            80000,
            "variavel",
            true,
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
            95000,
            "variavel",
            true,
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
            120000,
            "variavel",
            true,
            [
                "Atividades pretendidas",
                "Dados dos sócios",
                "Endereço pretendido",
                "Capital social",
                "Projeção de faturamento"
            ],
            "Necessária análise contábil e fiscal."
        ),

        // ----------------------------------------------
        // ALTERACAO E ENCERRAMENTO EMPRESARIAL
        // ----------------------------------------------

        servico(
            "alteracao",
            "Alteração empresarial",
            60000,
            "variavel",
            true,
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
            80000,
            "variavel",
            true,
            [
                "Contrato social",
                "CNPJ",
                "Situação fiscal",
                "Informações sobre obrigações pendentes"
            ],
            "Necessária análise das obrigações."
        ),

        // ----------------------------------------------
        // CONTABILIDADE RECORRENTE
        // ----------------------------------------------

        servico(
            "mensal",
            "Contabilidade mensal",
            40000,
            "mensal",
            true,
            [
                "CNPJ e ato constitutivo",
                "Documentos fiscais",
                "Informações de folha"
            ],
            "Honorários sujeitos à aprovação e contrato."
        ),

        // ----------------------------------------------
        // REGULARIZACAO E DIAGNOSTICOS
        // ----------------------------------------------

        servico(
            "regularizacao",
            "Regularização empresarial",
            35000,
            "diagnostico",
            true,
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
            50000,
            "diagnostico",
            true,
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
            35000,
            "diagnostico",
            true,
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
            40000,
            "diagnostico",
            true,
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
            62500,
            "diagnostico",
            true,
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
            35000,
            "diagnostico",
            true,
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
            62500,
            "diagnostico",
            true,
            [
                "Contrato social",
                "Demonstrações contábeis",
                "Informações financeiras"
            ],
            "Necessária análise empresarial."
        ),

        // ----------------------------------------------
        // SERVICOS TEMPORARIAMENTE INDISPONIVEIS
        // ----------------------------------------------

        servico(
            "pericia",
            "Perícia contábil",
            50000,
            "diagnostico",
            true,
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
            75000,
            "diagnostico",
            true,
            [
                "Demonstrações contábeis",
                "Descrição do objeto da auditoria"
            ],
            "Sujeito à habilitação profissional.",
            false
        )

    ];

    // ==================================================
    // 04. ESTADO DO CARRINHO
    // ==================================================

    const carrinho = new Map();

    const tabelaMensal =
        Array.isArray(window.PRECOS_MENSAIS)
            ? window.PRECOS_MENSAIS
            : [];

    // ==================================================
    // 05. SALVAMENTO AUTOMATICO
    //
    // Mantem o formato utilizado pelo checkout anterior.
    //
    // documentosDisponiveis permanece como lista vazia.
    // O cliente nao precisa marcar documentos.
    // ==================================================

    function salvarCarrinho() {

        const itens = Array.from(
            carrinho.values()
        ).map(item => ({

            ...item,

            quantidade: 1,

            documentos: [...item.documentos],

            documentosDisponiveis: []

        }));

        try {

            localStorage.setItem(
                CHAVE,
                JSON.stringify(itens)
            );

            try {

                sessionStorage.removeItem(CHAVE);

            } catch {

                // O carrinho principal ja foi salvo.

            }

            window.dispatchEvent(

                new CustomEvent(
                    "cc:carrinho-atualizado",
                    {
                        detail: {
                            quantidade: itens.length
                        }
                    }
                )

            );

            return true;

        } catch (erro) {

            console.error(
                "Não foi possível salvar o carrinho.",
                erro
            );

            return false;
        }
    }

    // ==================================================
    // 06. RECUPERACAO DO CARRINHO
    // ==================================================

    function restaurarCarrinho() {

        carrinho.clear();

        try {

            const conteudo =
                localStorage.getItem(CHAVE) ??
                sessionStorage.getItem(CHAVE) ??
                "[]";

            const itens = JSON.parse(conteudo);

            if (!Array.isArray(itens)) {

                return;
            }

            for (
                const salvo of itens.slice(
                    0,
                    LIMITE_SERVICOS
                )
            ) {

                if (
                    !salvo ||
                    typeof salvo !== "object"
                ) {

                    continue;
                }

                const base = CATALOGO.find(

                    s =>
                        s.codigo === salvo.codigo &&
                        s.ativo === true

                );

                if (!base) {

                    continue;
                }

                // Reutiliza os dados do catalogo atual.
                // Nao confia em precos antigos armazenados.

                let item = {

                    ...base,

                    documentos: [...base.documentos],

                    documentosDisponiveis: []

                };

                if (base.tipo === "mensal") {

                    const d = salvo.dadosSimulacao;

                    if (!d) {

                        continue;
                    }

                    const valor = obterValorMensal(d);

                    if (valor === null) {

                        continue;
                    }

                    item = {

                        ...item,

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

                carrinho.set(
                    item.codigo,
                    item
                );
            }

        } catch (erro) {

            carrinho.clear();

            console.error(
                "Não foi possível recuperar o carrinho.",
                erro
            );
        }
    }

    // ==================================================
    // 07. ADICIONAR SERVICOS
    // ==================================================

    function adicionarServico(item) {

        if (!item || !item.ativo) {

            return;
        }

        if (
            !carrinho.has(item.codigo) &&
            carrinho.size >= LIMITE_SERVICOS
        ) {

            informarStatus(
                "Limite de serviços atingido."
            );

            return;
        }

        carrinho.set(

            item.codigo,

            {

                ...item,

                quantidade: 1,

                documentos: [...item.documentos],

                documentosDisponiveis: []

            }

        );

        renderizarCarrinho(true);
    }

    // ==================================================
    // 08. REMOVER SERVICOS
    // ==================================================

    function removerServico(codigo) {

        if (!carrinho.has(codigo)) {

            return;
        }

        carrinho.delete(codigo);

        renderizarCarrinho(true);
    }

    // ==================================================
    // 09. REGRAS DE APRESENTACAO COMERCIAL
    // ==================================================

    function apresentarPreco(item) {

        switch (item.tipo) {

            case "gratuito":

                return "Gratuito";

            case "fixo":

                return money(item.preco);

            case "sessao":

                return (
                    money(item.preco) +
                    " por sessão"
                );

            case "diagnostico":

                return (
                    money(item.preco) +
                    " — diagnóstico inicial"
                );

            case "mensal":

                return (
                    money(item.preco) +
                    " / mês — estimativa"
                );

            default:

                return (
                    "A partir de " +
                    money(item.preco)
                );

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

    // ==================================================
    // 10. RENDERIZACAO DO CATALOGO
    // ==================================================

    function renderizarCatalogo() {

        const catalogo = $("catalogo");

        catalogo.replaceChildren();

        const servicosAvulsos = CATALOGO.filter(

            item => item.codigo !== "mensal"

        );

        const visiveis = servicosAvulsos.slice(

            0,

            limiteCatalogo

        );

        for (const item of visiveis) {

            const card = elemento("article");

            card.dataset.codigo = item.codigo;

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

            adicionar.setAttribute(

                "aria-label",

                selecionado

                    ? item.nome + " adicionado"

                    : "Adicionar " + item.nome

            );

            card.append(adicionar);

            catalogo.append(card);
        }

        $("ver-mais").hidden =

            limiteCatalogo >= servicosAvulsos.length;

        $("ver-menos").hidden =

            limiteCatalogo <= SERVICOS_POR_PAGINA;

        const restantes = Math.max(

            0,

            servicosAvulsos.length -
                limiteCatalogo

        );

        $("ver-mais").textContent =

            "+ Ver mais serviços (" +

            restantes +

            " restantes)";

        $("ver-mais").setAttribute(

            "aria-expanded",

            String(
                limiteCatalogo >
                SERVICOS_POR_PAGINA
            )

        );
    }

    // ==================================================
    // 11. CALCULO DOS TOTAIS
    //
    // Valores exclusivamente informativos.
    // O servidor continua responsavel pela validacao.
    // ==================================================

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

            if (!item.ativo) {

                continue;
            }

            if (item.tipo === "gratuito") {

                t.gratuitos++;

            } else if (item.tipo === "mensal") {

                t.mensal += item.preco;

            } else if (
                item.tipo === "diagnostico"
            ) {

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

        // Trava financeira preservada.

        t.pagamentoLiberado = 0;

        return t;
    }

    // ==================================================
    // 12. CONTADOR E CONTROLES DO CARRINHO
    // ==================================================

    function atualizarControlesCarrinho() {

        const quantidade = carrinho.size;

        const contador =
            $("quantidade-carrinho");

        if (contador) {

            contador.textContent =
                String(quantidade);

            contador.setAttribute(

                "aria-label",

                quantidade +
                " serviços no carrinho"

            );
        }

        document.querySelectorAll(
            "[data-cart-count]"
        ).forEach(elemento => {

            elemento.textContent =
                String(quantidade);

            elemento.hidden =
                quantidade === 0;

        });

        $("limpar-carrinho").disabled =

            quantidade === 0;

        $("continuar").disabled =

            quantidade === 0;
    }

    // ==================================================
    // 13. RENDERIZACAO DO CARRINHO
    // ==================================================

    function renderizarCarrinho(
        persistir = false
    ) {

        const lista = $("carrinho");

        const resumo = $("total");

        lista.replaceChildren();

        resumo.replaceChildren();

        if (!carrinho.size) {

            lista.append(

                elemento(
                    "p",
                    "Seu carrinho está vazio."
                )

            );

            resumo.hidden = true;

        } else {

            resumo.hidden = false;

            for (const item of carrinho.values()) {

                const linha = elemento("div");

                linha.className = "cc-line";

                const info = elemento("div");

                info.append(

                    elemento(
                        "strong",
                        item.nome
                    ),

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

                linha.append(

                    info,

                    remover

                );

                lista.append(linha);
            }

            const t = calcularTotais();

            resumo.append(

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

                resumo.append(

                    elemento(
                        "p",
                        "Serviços gratuitos: " +
                        t.gratuitos
                    )

                );
            }
        }

        renderizarCatalogo();

        atualizarControlesCarrinho();

        // Persiste apenas quando existe alteracao.
        // Evita regravacoes desnecessarias entre abas.

        const salvo = persistir

            ? salvarCarrinho()

            : true;

        informarStatus(

            !salvo

                ? "Não foi possível salvar o carrinho neste navegador."

                : carrinho.size === 0

                    ? "Nenhum serviço selecionado."

                    : "Serviços selecionados: " +
                        carrinho.size

        );
    }

    // ==================================================
    // 14. SIMULADOR DE HONORARIOS
    // ==================================================

    function preencherOpcoes(id, valores) {

        const select = $(id);

        const anterior = select.value;

        select.replaceChildren();

        for (const valor of valores) {

            const opcao =
                document.createElement("option");

            opcao.value = String(valor);

            opcao.textContent = String(valor);

            select.append(opcao);
        }

        if (
            valores.some(
                valor =>
                    String(valor) === anterior
            )
        ) {

            select.value = anterior;
        }
    }

    function obterValorMensal(dados) {

        if (
            !dados ||
            typeof dados !== "object"
        ) {

            return null;
        }

        const {

            regime,

            faixa,

            setor,

            vinculos

        } = dados;

        if (

            typeof regime !== "string" ||

            typeof faixa !== "string" ||

            typeof setor !== "string"

        ) {

            return null;
        }

        const n = vinculos;

        if (

            !Number.isSafeInteger(n) ||

            n < 0 ||

            n > 10000

        ) {

            return null;
        }

        const linha = tabelaMensal.find(

            r =>

                r.regime === regime &&

                r.faixa === faixa &&

                r.setor === setor

        );

        if (!linha) {

            return null;
        }

        const valorBase = Number(linha.valor);

        if (
            !Number.isFinite(valorBase) ||
            valorBase < 0
        ) {

            return null;
        }

        // Valores por vinculo em centavos.
        // Tabela progressiva por quantidade de vinculos.

        const unitario =

            n <= 2 ? 16550 :

            n <= 5 ? 14560 :

            n <= 10 ? 12950 :

            n <= 20 ? 11820 :

            n <= 40 ? 10750 :

            8730;

        const honorarioContabil =

            Math.round(valorBase * 100);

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

                    : Number(
                        $("vinculos").value
                    )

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

    // ==================================================
    // 15. RESTAURACAO DO SIMULADOR
    // ==================================================

    function restaurarSimulador() {

        const salvo =

            carrinho.get("mensal")
                ?.dadosSimulacao;

        if (!salvo) {

            return;
        }

        $("regime").value = salvo.regime;

        sincronizarFaixas();

        $("faixa").value = salvo.faixa;

        $("setor").value = salvo.setor;

        $("vinculos").value =

            String(salvo.vinculos);

        calcularMensal();
    }

    // ==================================================
    // 16. INICIALIZACAO DO SIMULADOR
    // ==================================================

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

                if (valor === null) {

                    return;
                }

                const d = dadosSimulacao();

                const base = CATALOGO.find(

                    s => s.codigo === "mensal"

                );

                if (!base || !base.ativo) {

                    return;
                }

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

    // ==================================================
    // 17. LIMPEZA DO CARRINHO
    // ==================================================

    function limparCarrinho() {

        if (!carrinho.size) {

            return;
        }

        const confirmado = window.confirm(

            "Deseja remover todos os serviços do carrinho?"

        );

        if (!confirmado) {

            return;
        }

        carrinho.clear();

        $("vinculos").value = "0";

        if ($("regime").options.length) {

            $("regime").selectedIndex = 0;
        }

        if ($("setor").options.length) {

            $("setor").selectedIndex = 0;
        }

        sincronizarFaixas();

        renderizarCarrinho(true);
    }

    // ==================================================
    // 18. CONTROLES COMERCIAIS
    //
    // Botao salvar-carrinho removido.
    // Checklist documental removido.
    // ==================================================

    function configurarControlesComerciais() {

        $("ver-mais").addEventListener(

            "click",

            () => {

                limiteCatalogo +=

                    SERVICOS_POR_PAGINA;

                renderizarCatalogo();

            }

        );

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

        $("limpar-carrinho").addEventListener(

            "click",

            limparCarrinho

        );
    }

    // ==================================================
    // 19. FINALIZACAO DA CONTRATACAO
    //
    // Mantem o checkout existente.
    //
    // O login obrigatorio sera implementado
    // nas proximas etapas.
    //
    // Nao cria cobrancas.
    // Nao registra pagamentos.
    // Nao altera o banco de dados.
    // ==================================================

    function finalizarContratacao() {

        if (!carrinho.size) {

            informarStatus(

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

        $("continuar").disabled = true;

        window.location.href = "checkout.html";
    }

    // ==================================================
    // 20. INICIALIZACAO DO SISTEMA
    // ==================================================

    function iniciar() {

        if (iniciado) {

            return;
        }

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

            "continuar",

            "ver-mais",

            "ver-menos",

            "quantidade-carrinho",

            "limpar-carrinho",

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

            informarStatus(

                "A central de serviços está temporariamente indisponível."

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

        iniciado = true;

        renderizarCarrinho(false);

        console.info(

            "Casa Contábil — Atendimento " +

            VERSAO

        );
    }

    // ==================================================
    // 21. CARREGAMENTO DA PAGINA
    // ==================================================

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            iniciar,

            { once: true }

        );

    } else {

        iniciar();
    }

    // ==================================================
    // 22. RECUPERACAO AO VOLTAR PARA A PAGINA
    // ==================================================

    window.addEventListener(

        "pageshow",

        evento => {

            if (

                evento.persisted &&

                iniciado

            ) {

                restaurarCarrinho();

                restaurarSimulador();

                renderizarCarrinho(false);
            }
        }

    );

    // ==================================================
    // 23. SINCRONIZACAO ENTRE ABAS
    // ==================================================

    window.addEventListener(

        "storage",

        evento => {

            if (!iniciado) {

                return;
            }

            if (

                evento.key === CHAVE ||

                evento.key === null

            ) {

                restaurarCarrinho();

                restaurarSimulador();

                renderizarCarrinho(false);
            }
        }

    );

})();

// ==================================================
// FIM DO ARQUIVO
// ATENDIMENTO.JS V3.0.0
// CASA CONTABIL
// ==================================================
