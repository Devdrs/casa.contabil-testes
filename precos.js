
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: precos.js
   VERSAO: 3.0.0

   CENTRAL DE PRECIFICACAO
   HONORARIOS CONTABEIS
   DEPARTAMENTO PESSOAL
   SIMULACAO COMERCIAL

   IMPORTANTE:

   1. Todos os valores sao referencias comerciais.
   2. Os calculos financeiros utilizam centavos.
   3. O servidor determina o valor definitivo.
   4. Este arquivo nao autoriza pagamentos.
   5. Preserva a compatibilidade com PRECOS_MENSAIS.
   ========================================================== */

(function () {

    "use strict";

    /* ======================================================
       01. CONFIGURACOES
       ====================================================== */

    const VERSAO = "3.0.0";

    const MOEDA = "BRL";

    const LIMITE_VINCULOS = 10000;

    const METODO_DP_PADRAO = "faixa_integral";

    /* ======================================================
       02. SETORES ECONOMICOS
       ====================================================== */

    const SETORES = [

        "Serviço",

        "Comércio",

        "Indústria",

        "Multissetorial"

    ];

    /* ======================================================
       03. FAIXAS COMERCIAIS

       As faixas nao determinam automaticamente
       o enquadramento tributario da empresa.
       ====================================================== */

    const FAIXAS = [

        {
            id: "mei_81000",
            porte: "MEI",
            descricao: "Até R$ 81.000,00",
            minimoCentavos: 0,
            maximoCentavos: 8100000
        },

        {
            id: "me_180000",
            porte: "ME",
            descricao: "Até R$ 180.000,00",
            minimoCentavos: 0,
            maximoCentavos: 18000000
        },

        {
            id: "me_360000",
            porte: "ME",
            descricao:
                "R$ 180.000,01 a R$ 360.000,00",
            minimoCentavos: 18000001,
            maximoCentavos: 36000000
        },

        {
            id: "epp_720000",
            porte: "EPP",
            descricao:
                "R$ 360.000,01 a R$ 720.000,00",
            minimoCentavos: 36000001,
            maximoCentavos: 72000000
        },

        {
            id: "epp_1800000",
            porte: "EPP",
            descricao:
                "R$ 720.000,01 a R$ 1.800.000,00",
            minimoCentavos: 72000001,
            maximoCentavos: 180000000
        },

        {
            id: "epp_3600000",
            porte: "EPP",
            descricao:
                "R$ 1.800.000,01 a R$ 3.600.000,00",
            minimoCentavos: 180000001,
            maximoCentavos: 360000000
        },

        {
            id: "epp_4800000",
            porte: "EPP",
            descricao:
                "R$ 3.600.000,01 a R$ 4.800.000,00",
            minimoCentavos: 360000001,
            maximoCentavos: 480000000
        }

    ];

    /* ======================================================
       04. TABELAS ORIGINAIS

       Valores em reais.

       Ordem:
       Servico | Comercio | Industria | Multissetorial
       ====================================================== */

    const TABELAS = {

        "Simples Nacional": [

            [400, 550, 700, 800],

            [800, 1100, 1250, 1350],

            [1200, 1850, 2100, 2250],

            [2250, 2450, 2650, 3120],

            [3250, 3505, 3625, 4120],

            [4680, 4985, 5245, 6120],

            [5850, 6450, 6875, 7850]

        ],

        "Lucro Presumido": [

            null,

            [950, 1220, 1320, 1750],

            [2120, 2320, 2485, 2950],

            [4395, 4645, 4765, 5510],

            [5205, 5450, 5500, 6485],

            [6285, 6530, 6685, 7650],

            [8450, 8710, 8830, 10320]

        ],

        "Lucro Real": [

            null,

            [1650, 1880, 2000, 2150],

            [3200, 3420, 3625, 3995],

            [3950, 4210, 4420, 5200],

            [6200, 6450, 6850, 7120],

            [9100, 10120, 10295, 11200],

            [13120, 13350, 13450, 15800]

        ]

    };

    /* ======================================================
       05. DEPARTAMENTO PESSOAL

       Valores unitarios em centavos.
       ====================================================== */

    const TABELA_DP = [

        {
            minimo: 1,
            maximo: 2,
            valorCentavos: 16550
        },

        {
            minimo: 3,
            maximo: 5,
            valorCentavos: 14560
        },

        {
            minimo: 6,
            maximo: 10,
            valorCentavos: 12950
        },

        {
            minimo: 11,
            maximo: 20,
            valorCentavos: 11820
        },

        {
            minimo: 21,
            maximo: 40,
            valorCentavos: 10750
        },

        {
            minimo: 41,
            maximo: LIMITE_VINCULOS,
            valorCentavos: 8730
        }

    ];

    /* ======================================================
       06. FUNCOES AUXILIARES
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

    function centavosValidos(valor) {

        return (

            Number.isSafeInteger(valor) &&

            valor >= 0

        );

    }

    function formatarMoeda(centavos) {

        if (!centavosValidos(centavos)) {

            return "—";

        }

        return new Intl.NumberFormat(

            "pt-BR",

            {

                style: "currency",

                currency: MOEDA

            }

        ).format(centavos / 100);

    }

    function quantidadeValida(quantidade) {

        return (

            Number.isSafeInteger(quantidade) &&

            quantidade >= 0 &&

            quantidade <= LIMITE_VINCULOS

        );

    }

    /* ======================================================
       07. VALIDACAO DAS TABELAS
       ====================================================== */

    function validarTabelas() {

        if (

            SETORES.length !== 4 ||

            FAIXAS.length !== 7

        ) {

            throw new Error(

                "Casa Contábil: estrutura de preços inválida."

            );

        }

        for (

            const [regime, linhas] of

            Object.entries(TABELAS)

        ) {

            if (

                !Array.isArray(linhas) ||

                linhas.length !== FAIXAS.length

            ) {

                throw new Error(

                    "Tabela inválida: " + regime

                );

            }

            linhas.forEach((linha, indice) => {

                const deveSerNula =

                    indice === 0 &&

                    regime !== "Simples Nacional";

                if (deveSerNula) {

                    if (linha !== null) {

                        throw new Error(

                            "Combinação MEI inválida."

                        );

                    }

                    return;

                }

                if (

                    !Array.isArray(linha) ||

                    linha.length !== SETORES.length

                ) {

                    throw new Error(

                        "Linha de preços inválida."

                    );

                }

                linha.forEach(valor => {

                    if (

                        typeof valor !== "number" ||

                        !Number.isFinite(valor) ||

                        valor <= 0 ||

                        !Number.isSafeInteger(

                            valor * 100

                        )

                    ) {

                        throw new Error(

                            "Valor de honorário inválido."

                        );

                    }

                });

            });

        }

        let proximoMinimo = 1;

        for (const faixa of TABELA_DP) {

            if (

                !Number.isSafeInteger(faixa.minimo) ||

                !Number.isSafeInteger(faixa.maximo) ||

                faixa.minimo !== proximoMinimo ||

                faixa.maximo < faixa.minimo ||

                !centavosValidos(faixa.valorCentavos) ||

                faixa.valorCentavos === 0

            ) {

                throw new Error(

                    "Tabela de departamento pessoal inválida."

                );

            }

            proximoMinimo = faixa.maximo + 1;

        }

        if (proximoMinimo !== LIMITE_VINCULOS + 1) {

            throw new Error(

                "Cobertura das faixas de vínculos inválida."

            );

        }

    }

    validarTabelas();

    /* ======================================================
       08. ORGANIZACAO DA TABELA MENSAL

       Preserva os campos utilizados pelo atendimento.js.
       ====================================================== */

    const precosMensais = [];

    const chaves = new Set();

    for (

        const [regime, linhas] of

        Object.entries(TABELAS)

    ) {

        linhas.forEach((linha, indice) => {

            if (linha === null) {

                return;

            }

            const faixa = FAIXAS[indice];

            linha.forEach((valor, setorIndice) => {

                const setor = SETORES[setorIndice];

                const chave = JSON.stringify([

                    regime,

                    faixa.descricao,

                    setor

                ]);

                if (chaves.has(chave)) {

                    throw new Error(

                        "Combinação comercial duplicada."

                    );

                }

                chaves.add(chave);

                precosMensais.push({

                    regime: regime,

                    porte: faixa.porte,

                    faixa: faixa.descricao,

                    setor: setor,

                    valor: valor,

                    valorCentavos: valor * 100,

                    faixaId: faixa.id,

                    faturamentoMinimoCentavos:

                        faixa.minimoCentavos,

                    faturamentoMaximoCentavos:

                        faixa.maximoCentavos

                });

            });

        });

    }

    if (precosMensais.length !== 76) {

        throw new Error(

            "Quantidade de combinações comerciais inválida."

        );

    }

    /* ======================================================
       09. CONSULTA DE HONORARIO BASE
       ====================================================== */

    function consultarHonorarioBase(dados) {

        if (

            !dados ||

            typeof dados !== "object" ||

            Array.isArray(dados)

        ) {

            return null;

        }

        const registro = precosMensais.find(item =>

            item.regime === dados.regime &&

            item.faixa === dados.faixa &&

            item.setor === dados.setor

        );

        return registro || null;

    }

    /* ======================================================
       10. CALCULO ORIGINAL DO DEPARTAMENTO PESSOAL

       Aplica o valor unitario da faixa
       a todos os vinculos.

       Mantido para compatibilidade comercial.
       ====================================================== */

    function calcularDPIntegral(quantidade) {

        if (!quantidadeValida(quantidade)) {

            return null;

        }

        if (quantidade === 0) {

            return 0;

        }

        const faixa = TABELA_DP.find(item =>

            quantidade >= item.minimo &&

            quantidade <= item.maximo

        );

        if (!faixa) {

            return null;

        }

        const total =

            quantidade * faixa.valorCentavos;

        return centavosValidos(total)

            ? total

            : null;

    }

    /* ======================================================
       11. CALCULO PROGRESSIVO

       Disponivel para simulacao comparativa.

       Nao utilizado como preco oficial
       enquanto o servidor nao for atualizado.
       ====================================================== */

    function calcularDPProgressivo(quantidade) {

        if (!quantidadeValida(quantidade)) {

            return null;

        }

        let total = 0;

        for (const faixa of TABELA_DP) {

            if (quantidade < faixa.minimo) {

                break;

            }

            const quantidadeNaFaixa =

                Math.min(

                    quantidade,

                    faixa.maximo

                ) - faixa.minimo + 1;

            total +=

                quantidadeNaFaixa *

                faixa.valorCentavos;

        }

        return centavosValidos(total)

            ? total

            : null;

    }

    /* ======================================================
       12. SIMULACAO DE HONORARIOS MENSAIS
       ====================================================== */

    function simularHonorarios(dados) {

        if (

            !dados ||

            typeof dados !== "object" ||

            !quantidadeValida(dados.vinculos)

        ) {

            return null;

        }

        const base =

            consultarHonorarioBase(dados);

        if (!base) {

            return null;

        }

        const valorDP =

            calcularDPIntegral(dados.vinculos);

        if (valorDP === null) {

            return null;

        }

        const total =

            base.valorCentavos + valorDP;

        if (!centavosValidos(total)) {

            return null;

        }

        return congelar({

            sucesso: true,

            versao: VERSAO,

            moeda: MOEDA,

            natureza: "estimativa_comercial",

            regime: base.regime,

            porte: base.porte,

            faixa: base.faixa,

            faixaId: base.faixaId,

            setor: base.setor,

            vinculos: dados.vinculos,

            metodoDepartamentoPessoal:

                METODO_DP_PADRAO,

            honorarioContabilCentavos:

                base.valorCentavos,

            departamentoPessoalCentavos:

                valorDP,

            totalCentavos: total,

            honorarioContabilFormatado:

                formatarMoeda(base.valorCentavos),

            departamentoPessoalFormatado:

                formatarMoeda(valorDP),

            totalFormatado:

                formatarMoeda(total),

            exigirAnaliseProfissional: true,

            exigirValidacaoServidor: true,

            exigirContrato: true,

            pagamentoAutorizado: false

        });

    }

    /* ======================================================
       13. COMPARACAO DE METODOS DE COBRANCA
       ====================================================== */

    function compararMetodosDP(quantidade) {

        if (!quantidadeValida(quantidade)) {

            return null;

        }

        const integral =

            calcularDPIntegral(quantidade);

        const progressivo =

            calcularDPProgressivo(quantidade);

        if (

            integral === null ||

            progressivo === null

        ) {

            return null;

        }

        return congelar({

            vinculos: quantidade,

            moeda: MOEDA,

            integralCentavos: integral,

            progressivoCentavos: progressivo,

            diferencaCentavos:

                progressivo - integral,

            metodoVigente: METODO_DP_PADRAO,

            comparacaoInformativa: true,

            pagamentoAutorizado: false

        });

    }

    /* ======================================================
       14. CONSULTA DE REGIMES
       ====================================================== */

    function listarRegimes() {

        return Object.keys(TABELAS);

    }

    /* ======================================================
       15. CONSULTA DE FAIXAS POR REGIME
       ====================================================== */

    function listarFaixas(regime) {

        if (

            typeof regime !== "string" ||

            !Object.hasOwn(TABELAS, regime)

        ) {

            return [];

        }

        return FAIXAS.filter(

            (_, indice) =>

                TABELAS[regime][indice] !== null

        ).map(item => item.descricao);

    }

    /* ======================================================
       16. CONSULTA DE SETORES
       ====================================================== */

    function listarSetores(regime, faixa) {

        return precosMensais.filter(item =>

            item.regime === regime &&

            item.faixa === faixa

        ).map(item => item.setor);

    }

    /* ======================================================
       17. VALIDACAO DE COMPATIBILIDADE

       Nao permite interpretar uma simulacao
       como autorizacao de cobranca.
       ====================================================== */

    function validarSimulacao(dados) {

        const resultado =

            simularHonorarios(dados);

        return resultado !== null;

    }

    /* ======================================================
       18. PROTECAO DAS TABELAS

       O congelamento evita alteracoes acidentais.

       Nao substitui a seguranca do servidor.
       ====================================================== */

    congelar(SETORES);

    congelar(FAIXAS);

    congelar(TABELAS);

    congelar(TABELA_DP);

    congelar(precosMensais);

    /* ======================================================
       19. INTERFACE PUBLICA
       ====================================================== */

    const API = congelar({

        versao: VERSAO,

        moeda: MOEDA,

        limiteVinculos: LIMITE_VINCULOS,

        metodoDepartamentoPessoal:

            METODO_DP_PADRAO,

        setores: SETORES,

        faixas: FAIXAS,

        tabelaDepartamentoPessoal:

            TABELA_DP,

        tabelaMensal:

            precosMensais,

        formatarMoeda,

        consultarHonorarioBase,

        calcularDPIntegral,

        calcularDPProgressivo,

        compararMetodosDP,

        simularHonorarios,

        validarSimulacao,

        listarRegimes,

        listarFaixas,

        listarSetores

    });

    /* ======================================================
       20. COMPATIBILIDADE COM O SISTEMA ATUAL
       ====================================================== */

    window.PRECOS_MENSAIS = precosMensais;

    window.CCPrecos = API;

})();

/* ==========================================================
   FIM DO ARQUIVO precos.js

   VERSAO: 3.0.0

   PRECIFICACAO COMERCIAL
   VALORES EM CENTAVOS
   COMPATIBILIDADE COM AUTOATENDIMENTO
   SIMULACAO DE HONORARIOS
   PREPARACAO PARA INTEGRACAO FINANCEIRA

   A AUTORIZACAO FINANCEIRA PERMANECE
   SOB RESPONSABILIDADE DO SERVIDOR.
   ========================================================== */
