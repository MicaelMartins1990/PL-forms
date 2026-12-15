// ===== Validação client-side do formulário =====
// Carregado com "defer": quando corre, o HTML já foi todo lido.

const form = document.getElementById("orderForm");

// Desligar as mensagens nativas do browser e usar as nossas.
// (Feito em JS: se o JavaScript estiver desligado, a validação HTML5 continua a funcionar.)
form.noValidate = true;

// ---------- Mensagens de erro para cada campo ----------
const messages = {
    firstName:  { valueMissing: "Indique o primeiro nome." },
    lastName:   { valueMissing: "Indique o apelido." },
    email: {
        valueMissing: "Indique o email.",
        typeMismatch: "Email inválido. Exemplo: nome@dominio.com",
        patternMismatch: "Email inválido. Exemplo: nome@dominio.com"
    },
    street:     { valueMissing: "Indique a rua." },
    city:       { valueMissing: "Indique a cidade." },
    postalCode: {
        valueMissing: "Indique o código postal.",
        patternMismatch: "O código postal deve ter o formato DDDD-DDD (ex: 2400-441)."
    },
    country:    { valueMissing: "Escolha um país." },
    cardType:   { valueMissing: "Escolha o tipo de cartão." },
    cardNumber: {
        valueMissing: "Indique o número do cartão.",
        patternMismatch: "O número do cartão deve ter entre 13 e 19 dígitos (só números).",
        tooShort: "O número do cartão deve ter entre 13 e 19 dígitos (só números)."
    },
    expiryDate: {
        valueMissing: "Indique a data de validade.",
        customError: "O cartão está expirado."
    },
    terms:      { valueMissing: "Tem de aceitar os termos e condições." }
};

// ---------- Criar um <span> de erro para cada campo ----------
// Fica logo a seguir ao campo (ou ao grupo, no caso dos radio buttons).
function getErrorElement(field) {
    const id = field.name + "-error";
    let span = document.getElementById(id);

    if (!span) {
        span = document.createElement("span");
        span.id = id;
        span.className = "error-message";
        span.setAttribute("aria-live", "polite");

        if (field.type === "radio") {
            // depois do fieldset interior dos cartões
            field.closest("fieldset").after(span);
        } else {
            // depois do <p> que contém o campo
            field.closest("p").append(span);
        }
    }
    return span;
}

// ---------- Regras extra que o HTML sozinho não cobre ----------
function customChecks(field) {
    field.setCustomValidity("");   // limpar erro anterior

    // Email: obrigar a ter domínio com ponto (username@domain.xxx)
    if (field.name === "email" && field.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field.value)) {
        field.setCustomValidity(messages.email.typeMismatch);
    }

    // Validade: não pode ser um mês que já passou
    if (field.name === "expiryDate" && field.value) {
        const [year, month] = field.value.split("-").map(Number);
        const today = new Date();
        const thisMonth = today.getFullYear() * 12 + today.getMonth() + 1;
        if (year * 12 + month < thisMonth) {
            field.setCustomValidity(messages.expiryDate.customError);
        }
    }
}

// ---------- Validar um campo e mostrar/esconder a mensagem ----------
function validateField(field) {
    customChecks(field);

    const errorEl = getErrorElement(field);
    const v = field.validity;
    const fieldMessages = messages[field.name] || {};
    let msg = "";

    if (!v.valid) {
        if (v.valueMissing)         msg = fieldMessages.valueMissing;
        else if (v.typeMismatch)    msg = fieldMessages.typeMismatch;
        else if (v.patternMismatch) msg = fieldMessages.patternMismatch;
        else if (v.tooShort)        msg = fieldMessages.tooShort;
        else if (v.customError)     msg = field.validationMessage;
        msg = msg || "Valor inválido.";
    }

    errorEl.textContent = msg;

    // Marcar o campo (ou todos os radios do grupo) como válido/inválido
    const group = field.type === "radio"
        ? form.querySelectorAll(`input[name="${field.name}"]`)
        : [field];

    group.forEach(el => {
        el.classList.toggle("invalid", !v.valid);
        el.setAttribute("aria-invalid", !v.valid);
        if (msg) el.setAttribute("aria-describedby", errorEl.id);
    });

    return v.valid;
}

// ---------- Validação "ao vivo" ----------
const fields = Array.from(form.querySelectorAll("input:not([type=submit]), select"));

fields.forEach(field => {
    // Ao sair do campo: valida
    field.addEventListener("blur", () => validateField(field));

    // Enquanto escreve: só revalida se já estava com erro (para não incomodar)
    field.addEventListener("input", () => {
        if (field.classList.contains("invalid")) validateField(field);
    });

    // selects, radios, checkbox e month disparam "change"
    field.addEventListener("change", () => validateField(field));
});

// ---------- Ao submeter ----------
form.addEventListener("submit", event => {
    let firstInvalid = null;

    fields.forEach(field => {
        const ok = validateField(field);
        if (!ok && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
        event.preventDefault();   // não envia
        firstInvalid.focus();     // leva o utilizador ao primeiro erro
    } else {
        event.preventDefault();   // não há servidor: só mostramos sucesso
        alert("Formulário válido! Obrigado pela sua encomenda.");
        form.reset();
        fields.forEach(f => {
            f.classList.remove("invalid");
            f.removeAttribute("aria-invalid");
        });
        form.querySelectorAll(".error-message").forEach(s => (s.textContent = ""));
    }
});
