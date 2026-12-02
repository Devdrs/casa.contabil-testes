
// ================================================
// CASA CONTABIL
// LOGIN ADMINISTRATIVO - V1.0.0
// AMBIENTE DE TESTES
// ================================================

const CONFIG = Object.freeze({

    ambiente: "teste",

    origem: "https://devdrs.github.io",

    caminho: "/casa.contabil-testes/login.html",

    supabaseUrl:
        "https://fxpvnvhwmlmazxqbcgyj.supabase.co",

   supabaseKey:
    "sb_publishable_XDw3LhtIM9X8N9sRiDsoEA_mSwv0nzm",

   adminApi:
    "https://fxpvnvhwmlmazxqbcgyj.supabase.co/functions/v1/bright-function",

    paginaAdmin:
        "/casa.contabil-testes/admin.html",

    sessao:
        "cc_admin_sessao_teste_v1",

    versaoApi:
        "1.0.0",

    timeout:
        15000

});

// ================================================
// ELEMENTOS
// ================================================

const form = document.getElementById("form-login");

const email = document.getElementById("email");

const senha = document.getElementById("senha");

const botao = document.getElementById("botao-entrar");

const mensagem = document.getElementById("mensagem");

const alternarSenha =
    document.getElementById("alternar-senha");

let supabase = null;

let processando = false;

// ================================================
// INTERFACE
// ================================================

function informar(texto, tipo = "") {

    mensagem.textContent = texto;

    mensagem.className = "mensagem";

    if (tipo) {
        mensagem.classList.add(tipo);
    }

    mensagem.hidden = !texto;

}

function carregando(ativo) {

    processando = ativo;

    botao.disabled = ativo;
    email.disabled = ativo;
    senha.disabled = ativo;
    alternarSenha.disabled = ativo;

    botao.textContent = ativo
        ? "Validando acesso..."
        : "Entrar no painel";

    form.setAttribute(
        "aria-busy",
        String(ativo)
    );

}

alternarSenha.addEventListener("click", () => {

    const mostrar = senha.type === "password";

    senha.type = mostrar ? "text" : "password";

    alternarSenha.textContent =
        mostrar ? "Ocultar" : "Mostrar";

    alternarSenha.setAttribute(
        "aria-pressed",
        String(mostrar)
    );

});

// ================================================
// VALIDAR CONFIGURACAO PUBLICA
// ================================================

function validarChave(chave) {

    if (
        typeof chave !== "string" ||
        chave.includes("COLE_SUA")
    ) {
        return false;
    }

    if (chave.startsWith("sb_publishable_")) {
        return true;
    }

    // Compatibilidade com a chave anon antiga.
    // Nunca aceitar uma service_role.

    try {

        const partes = chave.split(".");

        if (partes.length !== 3) {
            return false;
        }

        const payload = partes[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const dados = JSON.parse(atob(payload));

        return dados.role === "anon" &&
            dados.ref === "fxpvnvhwmlmazxqbcgyj";

    } catch {

        return false;

    }

}

// ================================================
// CONSULTAR AUTORIZACAO ADMINISTRATIVA
// ================================================

async function validarAdministrador(token, usuarioId) {

    const controller = new AbortController();

    const timer = setTimeout(
        () => controller.abort(),
        CONFIG.timeout
    );

    try {

        const response = await fetch(CONFIG.adminApi, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
                "apikey": CONFIG.supabaseKey
            },

            body: JSON.stringify({
                acao: "sessao",
                ambiente: CONFIG.ambiente
            }),

            credentials: "omit",

            cache: "no-store",

            redirect: "error",

            signal: controller.signal

        });

        if (response.status === 401) {
            throw new Error("SESSAO_INVALIDA");
        }

        if (response.status === 403) {
            throw new Error("ACESSO_NEGADO");
        }

        if (!response.ok) {
            throw new Error("API_INDISPONIVEL");
        }

        const dados = await response.json();

        if (
            dados.sucesso !== true ||
            dados.versao !== CONFIG.versaoApi ||
            dados.ambiente !== CONFIG.ambiente ||
            dados.administrador?.ativo !== true ||
            dados.administrador?.usuario_id !== usuarioId ||
            typeof dados.administrador?.nome !== "string"
        ) {
            throw new Error("RESPOSTA_INVALIDA");
        }

        return dados.administrador;

    } finally {

        clearTimeout(timer);

    }

}

// ================================================
// ENCERRAR SESSAO
// ================================================

async function limparSessao() {

    try {

        if (supabase) {

            await supabase.auth.signOut({
                scope: "local"
            });

        }

    } catch {

        // Limpar armazenamento mesmo se
        // o servidor estiver indisponivel.

    } finally {

        sessionStorage.removeItem(CONFIG.sessao);

    }

}

// ================================================
// MENSAGENS SEGURAS
// ================================================

function traduzirErro(erro) {

    switch (erro.message) {

        case "CREDENCIAIS_INVALIDAS":
            return "E-mail ou senha inválidos.";

        case "ACESSO_NEGADO":
            return "Acesso administrativo não autorizado.";

        case "SESSAO_INVALIDA":
            return "Não foi possível validar sua sessão.";

        case "API_INDISPONIVEL":
            return "Serviço administrativo indisponível.";

        case "LIMITE_REQUISICOES":
            return "Muitas tentativas. Aguarde alguns minutos.";

        case "RESPOSTA_INVALIDA":
            return "Resposta administrativa incompatível.";

        default:
            return "Não foi possível acessar o sistema. Tente novamente.";

    }

}

// ================================================
// REALIZAR LOGIN
// ================================================

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (processando || !supabase) {
        return;
    }

    const emailInformado =
        email.value.trim().toLowerCase();

    const senhaInformada = senha.value;

    if (!emailInformado || !senhaInformada) {

        informar(
            "Informe seu e-mail e sua senha.",
            "erro"
        );

        return;

    }

    carregando(true);

    informar("Autenticando usuário...");

    try {

        const { data, error } =
            await supabase.auth.signInWithPassword({

                email: emailInformado,

                password: senhaInformada

            });

        senha.value = "";

        if (error) {

            if (error.status === 429) {
                throw new Error("LIMITE_REQUISICOES");
            }

            throw new Error("CREDENCIAIS_INVALIDAS");

        }

        if (
            !data?.session?.access_token ||
            !data?.user?.id
        ) {
            throw new Error("SESSAO_INVALIDA");
        }

        informar("Verificando permissões administrativas...");

        await validarAdministrador(

            data.session.access_token,

            data.user.id

        );

        informar(
            "Acesso autorizado. Abrindo painel...",
            "sucesso"
        );

        window.location.replace(CONFIG.paginaAdmin);

    } catch (erro) {

        await limparSessao();

        informar(
            traduzirErro(erro),
            "erro"
        );

    } finally {

        senha.value = "";

        carregando(false);

    }

});

// ================================================
// INICIALIZAR SISTEMA
// ================================================

async function iniciar() {

    botao.disabled = true;

    try {

        if (
            window.location.origin !== CONFIG.origem ||
            window.location.pathname !== CONFIG.caminho
        ) {
            throw new Error("AMBIENTE_INVALIDO");
        }

        if (!validarChave(CONFIG.supabaseKey)) {

            informar(
                "Chave pública do Supabase não configurada.",
                "erro"
            );

            return;

        }

        informar("Preparando ambiente seguro...");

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

        // A sessao permanece na aba atual.
        // Nenhuma senha e armazenada.

        carregando(true);

        const { data, error } =
            await supabase.auth.getSession();

        if (!error && data?.session) {

            try {

                await validarAdministrador(

                    data.session.access_token,

                    data.session.user.id

                );

                window.location.replace(
                    CONFIG.paginaAdmin
                );

                return;

            } catch {

                await limparSessao();

            }

        } else if (error) {

            await limparSessao();

        }

        informar("");

        carregando(false);

        email.focus();

    } catch {

        informar(
            "Falha ao inicializar o ambiente administrativo.",
            "erro"
        );

        botao.disabled = true;

        processando = false;

    }

}

iniciar();

