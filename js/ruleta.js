/* ========================================
   CONEXIÓN CON SUPABASE
======================================== */

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://anztavfehxbmnekzcvqd.supabase.co";

const SUPABASE_KEY = "sb_publishable_ONQY1tph9KNiFlrrMwAPeg_am0N0-H3";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: "ldn-ruleta-auth",
  },
});

const modal = document.getElementById("ruleta-modal");
const botonPrincipal = document.getElementById("ruleta-abrir");
const botonFlotante = document.getElementById("ruleta-flotante");
const botonCerrar = document.getElementById("ruleta-cerrar");

let overflowAnterior = "";

async function abrirRuleta() {
  if (modal.open) return;

  overflowAnterior = document.body.style.overflow;

  modal.showModal();

  document.body.style.overflow = "hidden";

  if (correoVerificado && cuponActual) {
    await actualizarEstadoCupon();

    void recuperarEnviosPendientes();
  }
}

function cerrarRuleta() {
  modal.close();
}

modal.addEventListener("close", () => {
  document.body.style.overflow = overflowAnterior;
});

botonPrincipal?.addEventListener("click", abrirRuleta);
botonFlotante.addEventListener("click", abrirRuleta);
botonCerrar.addEventListener("click", cerrarRuleta);

if (botonPrincipal) {
  const observador = new IntersectionObserver(
    ([entrada]) => {
      botonFlotante.hidden = entrada.isIntersecting;
    },
    {
      threshold: 0.1,
    },
  );

  observador.observe(botonPrincipal);
} else {
  botonFlotante.hidden = false;
}

/* ========================================
   ELEMENTOS Y VARIABLES DE LA RULETA
======================================== */

const pasoEmail = document.getElementById("ruleta-paso-email");
const pasoCodigo = document.getElementById("ruleta-paso-codigo");
const pasoGirar = document.getElementById("ruleta-paso-girar");
const pasoResultado = document.getElementById("ruleta-paso-resultado");

const mensaje = document.getElementById("ruleta-mensaje");
const botonEnviar = document.getElementById("ruleta-enviar");
const botonVerificar = document.getElementById("ruleta-verificar");
const botonReenviar = document.getElementById("ruleta-reenviar");
const botonCambiarEmail = document.getElementById("ruleta-cambiar-email");
const botonCentro = document.getElementById("ruleta-centro");
const botonGirar = document.getElementById("ruleta-girar");

let email = "";
let correoVerificado = false;
let aceptaTerminos = false;
let aceptaPromociones = false;
let enviandoCodigo = false;
let verificandoCodigo = false;

function mostrarMensaje(texto, color = "#7f5539") {
  mensaje.textContent = texto;
  mensaje.style.color = color;
}

function mostrarPaso(paso) {
  pasoEmail.hidden = paso !== pasoEmail;
  pasoCodigo.hidden = paso !== pasoCodigo;
  pasoGirar.hidden = paso !== pasoGirar;
  pasoResultado.hidden = paso !== pasoResultado;
}

/* ========================================
   ENVÍO DEL CÓDIGO DE VERIFICACIÓN
======================================== */

async function enviarCodigo() {
  if (enviandoCodigo || verificandoCodigo) return;

  enviandoCodigo = true;

  botonEnviar.disabled = true;
  botonReenviar.disabled = true;
  botonCambiarEmail.disabled = true;
  botonVerificar.disabled = true;

  mostrarMensaje("Enviando código...");

  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: email,
      options: {
        shouldCreateUser: true,
      },
    });

    if (error) throw error;

    document.getElementById("ruleta-codigo").value = "";

    mostrarPaso(pasoCodigo);

    mostrarMensaje("Código enviado. Revisá tu correo electrónico.", "#387044");

    document.getElementById("ruleta-codigo").focus();
  } catch (error) {
    mostrarMensaje(
      "No pudimos enviar el código. Esperá un momento e intentá nuevamente.",
      "#b33a3a",
    );

    console.error(error);
  } finally {
    enviandoCodigo = false;

    botonEnviar.disabled = false;
    botonReenviar.disabled = false;
    botonCambiarEmail.disabled = false;
    botonVerificar.disabled = false;
  }
}

pasoEmail.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (enviandoCodigo) return;

  email = document.getElementById("ruleta-email").value.trim().toLowerCase();

  await enviarCodigo();
});

/* ========================================
   REENVIAR CÓDIGO
======================================== */

botonReenviar.addEventListener("click", async () => {
  if (email && !verificandoCodigo) {
    await enviarCodigo();
  }
});

/* ========================================
   CAMBIAR CORREO ELECTRÓNICO
======================================== */

botonCambiarEmail.addEventListener("click", () => {
  if (enviandoCodigo || verificandoCodigo) return;

  correoVerificado = false;
  botonCentro.disabled = true;

  document.getElementById("ruleta-codigo").value = "";

  mostrarMensaje("");
  mostrarPaso(pasoEmail);

  document.getElementById("ruleta-email").focus();
});

/* ========================================
   VERIFICACIÓN DEL CORREO ELECTRÓNICO
======================================== */

pasoCodigo.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (verificandoCodigo || enviandoCodigo) return;

  const token = document.getElementById("ruleta-codigo").value.trim();

  verificandoCodigo = true;

  botonVerificar.disabled = true;
  botonReenviar.disabled = true;
  botonCambiarEmail.disabled = true;

  mostrarMensaje("Verificando código...");

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: email,
      token: token,
      type: "email",
    });

    if (error) throw error;

    if (!data.user?.email_confirmed_at || !data.session) {
      throw new Error("No se pudo confirmar la sesión.");
    }

    correoVerificado = true;

    mostrarMensaje("Consultando tus beneficios...");

    await consultarCupon();
  } catch (error) {
    mostrarMensaje(
      "El código es incorrecto o venció. Revisalo o solicitá uno nuevo.",
      "#b33a3a",
    );

    console.error(error);
  } finally {
    verificandoCodigo = false;

    botonVerificar.disabled = false;
    botonReenviar.disabled = false;
    botonCambiarEmail.disabled = false;
  }
});

/* ========================================
   ANIMACIÓN DE LA RULETA
======================================== */

const disco = document.getElementById("ruleta-disco");

let girando = false;
let rotacionActual = 0;
let cuponActual = null;

let beneficiosActuales = [];
let puedeVolverAGirar = false;
let temporadaActual = null;

const posicionesPremios = {
  "porcentaje:5": 0,
  "2x1:2": 1,
  "porcentaje:10": 2,
  "porcentaje:20": 3,
  "porcentaje:15": 4,
  "monto_fijo:5000": 5,
};

async function animarRuleta(cupon) {
  const clave = `${cupon.tipo}:${cupon.valor}`;
  const posicion = posicionesPremios[clave];

  if (posicion === undefined) {
    throw new Error("Premio no reconocido.");
  }

  const anguloObjetivo = (360 - posicion * 60) % 360;

  const anguloActual = ((rotacionActual % 360) + 360) % 360;

  const diferencia = (anguloObjetivo - anguloActual + 360) % 360;

  rotacionActual += 360 * 6 + diferencia;

  const reducirMovimiento = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  disco.style.transform = `rotate(${rotacionActual}deg)`;

  await new Promise((resolve) => {
    setTimeout(resolve, reducirMovimiento ? 50 : 5100);
  });
}

/* ========================================
   PRESENTACIÓN DEL CUPÓN
======================================== */

function mostrarCupon(cupon) {
  cuponActual = cupon;

  const etiquetaTemporada = document.getElementById(
    "ruleta-temporada-principal",
  );

  const temporada = Number(cupon.temporada);

  if (Number.isInteger(temporada) && temporada > 0) {
    etiquetaTemporada.textContent = `Temporada ${temporada}/${temporada + 1}`;

    etiquetaTemporada.hidden = false;
  } else {
    etiquetaTemporada.textContent = "";
    etiquetaTemporada.hidden = true;
  }

  const vencimiento = new Date(cupon.vencimiento).toLocaleDateString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
  });

  const estados = {
    disponible: "Disponible",
    reservado: "Reserva confirmada",
    utilizado: "Utilizado",
    cancelado: "Cancelado",
    vencido: "Vencido",
  };

  document.getElementById("ruleta-resultado-titulo").textContent =
    cupon.resultado === "ya_participo"
      ? "¡Este es tu beneficio!"
      : "¡Felicitaciones!";

  document.getElementById("ruleta-beneficio").textContent = cupon.beneficio;

  document.getElementById("ruleta-cupon-codigo").textContent = cupon.codigo;

  document.getElementById("ruleta-vencimiento").textContent =
    "Válido hasta el " + vencimiento;

  document.getElementById("ruleta-estado").textContent =
    "Estado: " + (estados[cupon.estado] || cupon.estado);

  const enlaceWhatsApp = document.getElementById("ruleta-usar-cupon");

  const textoWhatsApp =
    "¡Hola! Participé de la ruleta de Cabalgatas Lo de Nico " +
    "y quiero reservar utilizando mi beneficio.\n\n" +
    "Beneficio: " +
    cupon.beneficio +
    "\n" +
    "Código: " +
    cupon.codigo +
    "\n" +
    "Vencimiento: " +
    vencimiento;

  enlaceWhatsApp.href =
    "https://wa.me/5492255509562?text=" + encodeURIComponent(textoWhatsApp);

  enlaceWhatsApp.hidden = cupon.estado !== "disponible";

  document.getElementById("ruleta-contenedor").hidden = true;

  document.querySelector(".ruleta-aclaracion").hidden = true;

  document.getElementById("ruleta-nota").hidden = true;

  if (botonPrincipal) {
    botonPrincipal.textContent = "🎁 Usar cupón";
  }

  botonFlotante.setAttribute("aria-label", "Consultar mi cupón");

  botonCentro.disabled = true;

  mostrarMensaje("");
  mostrarPaso(pasoResultado);
}

/* ========================================
   SORTEO DEL BENEFICIO
======================================== */

async function girarRuleta() {
  if (girando || !correoVerificado) return;

  if (cuponActual) {
    mostrarCupon(cuponActual);
    return;
  }

  aceptaTerminos = document.getElementById("ruleta-terminos").checked;

  aceptaPromociones = document.getElementById("ruleta-promociones").checked;

  if (!aceptaTerminos) {
    mostrarMensaje("Debés aceptar los términos y condiciones.", "#b33a3a");

    return;
  }

  girando = true;

  botonCentro.disabled = true;
  botonGirar.disabled = true;
  botonCerrar.disabled = true;

  mostrarMensaje("Realizando sorteo...");

  try {
    const { data, error } = await supabase.rpc("girar_ruleta", {
      p_acepta_terminos: aceptaTerminos,
      p_acepta_promociones: aceptaPromociones,
    });

    if (error) throw error;

    if (!data?.codigo) {
      throw new Error("No se recibió el cupón.");
    }

    cuponActual = data;

    if (data.resultado === "premio_obtenido") {
      mostrarMensaje("¡Mucha suerte!");

      await animarRuleta(data);
    }

    mostrarCupon(data);

    await actualizarEstadoCupon();

    if (
      data.resultado === "premio_obtenido" ||
      data.resultado === "ya_participo"
    ) {
      mostrarMensaje("Enviando tu cupón por correo electrónico...");

      const correoEnviado = await enviarCuponPorEmail(data);

      if (correoEnviado) {
        mostrarMensaje(
          "¡También tenés tu cupón en tu correo electrónico!",
          "#387044",
        );
      } else {
        mostrarMensaje(
          "Tu beneficio está guardado, pero no pudimos enviarlo por correo electrónico.",
          "#b33a3a",
        );
      }
    }

    if (
      data.resultado === "premio_obtenido" &&
      beneficiosActuales.length === 1
    ) {
      document.getElementById("ruleta-resultado-titulo").textContent =
        "¡Felicitaciones!";
    }
  } catch (error) {
    console.error(error);

    if (cuponActual) {
      mostrarCupon(cuponActual);
    } else {
      mostrarMensaje(
        "No pudimos completar el sorteo. Intentá nuevamente.",
        "#b33a3a",
      );

      botonCentro.disabled = false;
      botonGirar.disabled = false;
    }
  } finally {
    girando = false;
    botonCerrar.disabled = false;
  }
}

botonCentro.addEventListener("click", girarRuleta);
botonGirar.addEventListener("click", async () => {
  if (botonGirar.textContent === "Reintentar consulta") {
    botonGirar.textContent = "¡Girar la ruleta!";

    await consultarCupon();

    return;
  }

  await girarRuleta();
});

modal.addEventListener("cancel", (event) => {
  if (girando) {
    event.preventDefault();
  }
});

document
  .getElementById("ruleta-seguir")
  .addEventListener("click", cerrarRuleta);

/* ========================================
   CONSULTA Y RECUPERACIÓN DE CUPONES
======================================== */

async function consultarCupon() {
  botonCentro.disabled = true;
  botonGirar.disabled = true;

  try {
    const { data, error } = await supabase.rpc("consultar_beneficios");

    if (error) throw error;

    if (!Array.isArray(data?.cupones)) {
      throw new Error("Respuesta inesperada de Supabase.");
    }

    mostrarBeneficios(data);

    if (data.cupones.length > 0) {
      void recuperarEnviosPendientes();
      return;
    }

    if (data.puede_girar === true) {
      cuponActual = null;
      botonRegresarBeneficios.hidden = true;

      mostrarPaso(pasoGirar);

      checkboxTerminos.checked = false;
      checkboxPromociones.checked = false;

      botonGirar.textContent = "¡Girar la ruleta!";
      botonCentro.disabled = true;
      botonGirar.disabled = true;

      mostrarMensaje("¡Correo verificado correctamente!", "#387044");

      return;
    }

    throw new Error("No se pudo determinar la participación.");
  } catch (error) {
    console.error(error);

    mostrarPaso(pasoGirar);

    botonCentro.disabled = true;
    botonGirar.disabled = false;

    botonGirar.textContent = "Reintentar consulta";

    mostrarMensaje(
      "No pudimos consultar tus beneficios. Intentá nuevamente.",
      "#b33a3a",
    );
  }
}

/* ========================================
   MEMORIA DEL NAVEGADOR
======================================== */

const CLAVE_CIERRE = "ldn-ruleta-ultimo-cierre";

const DIAS_REAPERTURA = 4;

const TIEMPO_REAPERTURA = DIAS_REAPERTURA * 24 * 60 * 60 * 1000;

function guardarCierreRuleta() {
  try {
    localStorage.setItem(CLAVE_CIERRE, Date.now().toString());
  } catch (error) {
    console.warn("No se pudo guardar el cierre.", error);
  }
}

function puedeAbrirseAutomaticamente() {
  try {
    const ultimoCierre = Number(localStorage.getItem(CLAVE_CIERRE));

    if (!ultimoCierre) return true;

    return Date.now() - ultimoCierre >= TIEMPO_REAPERTURA;
  } catch (error) {
    return false;
  }
}

modal.addEventListener("close", guardarCierreRuleta);

/* ========================================
   INICIALIZACIÓN DE LA RULETA
======================================== */

async function inicializarRuleta() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    if (data.session) {
      const { data: usuario, error: errorUsuario } =
        await supabase.auth.getUser();

      if (errorUsuario) throw errorUsuario;

      if (usuario.user?.email_confirmed_at) {
        correoVerificado = true;
        email = usuario.user.email;

        await consultarCupon();

        if (beneficiosActuales.length > 0) {
          return;
        }
      }
    }

    if (puedeAbrirseAutomaticamente()) {
      setTimeout(() => {
        if (!modal.open && !cuponActual && puedeAbrirseAutomaticamente()) {
          abrirRuleta();
        }
      }, 2000);
    }
  } catch (error) {
    console.error("Error al inicializar la ruleta:", error);
  }
}

inicializarRuleta();

/* ========================================
   CIERRE DE SESIÓN Y CAMBIO DE CUENTA
======================================== */

const botonCerrarSesion = document.getElementById("ruleta-cerrar-sesion");

botonCerrarSesion.addEventListener("click", async () => {
  if (girando) return;

  botonCerrarSesion.disabled = true;

  mostrarMensaje("Cerrando sesión...");

  try {
    const { error } = await supabase.auth.signOut({
      scope: "local",
    });

    if (error) throw error;

    correoVerificado = false;
    cuponActual = null;

    beneficiosActuales = [];
    puedeVolverAGirar = false;
    temporadaActual = null;

    mostrarCuponesAdicionales([]);

    document.getElementById("ruleta-nueva-temporada").hidden = true;

    aceptaTerminos = false;
    aceptaPromociones = false;
    email = "";

    pasoEmail.reset();
    pasoCodigo.reset();
    checkboxTerminos.checked = false;
    checkboxPromociones.checked = false;

    document.getElementById("ruleta-contenedor").hidden = false;

    document.querySelector(".ruleta-aclaracion").hidden = false;

    document.getElementById("ruleta-nota").hidden = false;

    document.getElementById("ruleta-cupon-codigo").textContent = "";

    document.getElementById("ruleta-usar-cupon").removeAttribute("href");

    disco.style.transition = "none";
    disco.style.transform = "rotate(0deg)";

    rotacionActual = 0;

    void disco.offsetWidth;

    disco.style.transition = "";

    botonCentro.disabled = true;
    botonGirar.disabled = true;

    botonGirar.textContent = "¡Girar la ruleta!";

    if (botonPrincipal) {
      botonPrincipal.textContent = "🎁 ¡Girá y ganá!";
    }

    botonFlotante.setAttribute("aria-label", "Abrir ruleta de beneficios");

    mostrarMensaje("");
    mostrarPaso(pasoEmail);

    document.getElementById("ruleta-email").focus();
  } catch (error) {
    console.error(error);

    mostrarMensaje(
      "No pudimos cerrar la sesión. Intentá nuevamente.",
      "#b33a3a",
    );
  } finally {
    botonCerrarSesion.disabled = false;
  }
});

/* ========================================
   ACEPTACIÓN DE TÉRMINOS
======================================== */

const checkboxTerminos = document.getElementById("ruleta-terminos");

const checkboxPromociones = document.getElementById("ruleta-promociones");

checkboxTerminos.addEventListener("change", () => {
  if (
    !correoVerificado ||
    girando ||
    cuponActual ||
    pasoGirar.hidden ||
    botonGirar.textContent === "Reintentar consulta"
  )
    return;

  botonCentro.disabled = !checkboxTerminos.checked;
  botonGirar.disabled = !checkboxTerminos.checked;
});

/* ========================================
   ACTUALIZACIÓN DEL ESTADO DEL CUPÓN
======================================== */

async function actualizarEstadoCupon() {
  const enlaceWhatsApp = document.getElementById("ruleta-usar-cupon");

  const adicionales = document.getElementById("ruleta-cupones-adicionales");

  const nuevaTemporada = document.getElementById("ruleta-nueva-temporada");

  enlaceWhatsApp.hidden = true;
  adicionales.hidden = true;
  nuevaTemporada.hidden = true;

  botonCerrarSesion.disabled = true;

  mostrarMensaje("Actualizando tus beneficios...");

  try {
    const { data, error } = await supabase.rpc("consultar_beneficios");

    if (error) throw error;

    if (Array.isArray(data?.cupones) && data.cupones.length > 0) {
      mostrarBeneficios(data);
    } else {
      throw new Error("No se encontraron beneficios.");
    }
  } catch (error) {
    console.error(error);

    mostrarMensaje(
      "No pudimos actualizar tus beneficios. Cerrá la ventana y volvé a abrirla.",
      "#b33a3a",
    );
  } finally {
    botonCerrarSesion.disabled = false;
  }
}

/* ========================================
   BENEFICIOS DE DISTINTAS TEMPORADAS
======================================== */

function mostrarCuponesAdicionales(cupones) {
  const contenedor = document.getElementById("ruleta-cupones-adicionales");

  contenedor.replaceChildren();

  contenedor.hidden = cupones.length === 0;

  const estados = {
    disponible: "Disponible",
    reservado: "Reserva confirmada",
    utilizado: "Utilizado",
    cancelado: "Cancelado",
    vencido: "Vencido",
  };

  cupones.forEach((cupon) => {
    const tarjeta = document.createElement("div");

    tarjeta.className = "ruleta-cupon-adicional";

    const vencimiento = new Date(cupon.vencimiento).toLocaleDateString(
      "es-AR",
      {
        timeZone: "America/Argentina/Buenos_Aires",
      },
    );

    tarjeta.innerHTML = `
      <p class="ruleta-cupon-temporada"></p>

      <h3></h3>

      <div class="ruleta-cupon">
        <span>TU CÓDIGO DE BENEFICIO</span>
        <strong></strong>
      </div>

      <p class="vencimiento-adicional"></p>

      <p class="estado-adicional"></p>
    `;

    tarjeta.querySelector(".ruleta-cupon-temporada").textContent =
      `Temporada ${cupon.temporada}/${cupon.temporada + 1}`;

    tarjeta.querySelector("h3").textContent = cupon.beneficio;

    tarjeta.querySelector("strong").textContent = cupon.codigo;

    tarjeta.querySelector(".vencimiento-adicional").textContent =
      "Válido hasta el " + vencimiento;

    tarjeta.querySelector(".estado-adicional").textContent =
      "Estado: " + (estados[cupon.estado] || cupon.estado);

    if (cupon.estado === "disponible") {
      const enlace = document.createElement("a");

      enlace.className = "ruleta-btn";
      enlace.textContent = "Usar mi cupón";
      enlace.target = "_blank";
      enlace.rel = "noopener noreferrer";

      const textoWhatsApp =
        "¡Hola! Participé de la ruleta de Cabalgatas " +
        "Lo de Nico y quiero reservar utilizando mi beneficio.\n\n" +
        "Beneficio: " +
        cupon.beneficio +
        "\n" +
        "Código: " +
        cupon.codigo +
        "\n" +
        "Vencimiento: " +
        vencimiento;

      enlace.href =
        "https://wa.me/5492255509562?text=" + encodeURIComponent(textoWhatsApp);

      tarjeta.appendChild(enlace);
    }

    contenedor.appendChild(tarjeta);
  });
}

function mostrarBeneficios(data) {
  beneficiosActuales = data.cupones || [];

  puedeVolverAGirar = data.puede_girar === true;

  temporadaActual = data.temporada_actual;

  const nuevaTemporada = document.getElementById("ruleta-nueva-temporada");

  nuevaTemporada.hidden = true;

  if (beneficiosActuales.length === 0) {
    return;
  }

  const cuponPrincipal = beneficiosActuales[0];

  mostrarCupon({
    ...cuponPrincipal,
    resultado: "ya_participo",
  });

  mostrarCuponesAdicionales(beneficiosActuales.slice(1));

  if (beneficiosActuales.length > 1) {
    document.getElementById("ruleta-resultado-titulo").textContent =
      "¡Tus beneficios!";
  }

  nuevaTemporada.hidden = !puedeVolverAGirar;
}

/* ========================================
   NUEVA PARTICIPACIÓN POR TEMPORADA
======================================== */

const botonVolverGirar = document.getElementById("ruleta-volver-girar");

botonVolverGirar.addEventListener("click", () => {
  if (!correoVerificado || !puedeVolverAGirar || girando) return;

  cuponActual = null;

  aceptaTerminos = false;
  aceptaPromociones = false;

  checkboxTerminos.checked = false;
  checkboxPromociones.checked = false;

  document.getElementById("ruleta-contenedor").hidden = false;

  document.querySelector(".ruleta-aclaracion").hidden = false;

  document.getElementById("ruleta-nota").hidden = false;

  disco.style.transition = "none";
  disco.style.transform = "rotate(0deg)";

  rotacionActual = 0;

  void disco.offsetWidth;

  disco.style.transition = "";

  botonCentro.disabled = true;
  botonGirar.disabled = true;

  botonGirar.textContent = "¡Girar la ruleta!";

  mostrarPaso(pasoGirar);
  botonRegresarBeneficios.hidden = false;

  mostrarMensaje("¡Bienvenido a la nueva temporada!", "#387044");
});

const botonRegresarBeneficios = document.getElementById(
  "ruleta-regresar-beneficios",
);

botonRegresarBeneficios.addEventListener("click", async () => {
  if (girando) return;

  await consultarCupon();
});

async function enviarCuponPorEmail(cupon) {
  if (!cupon?.codigo) return false;

  try {
    const { data, error } = await supabase.functions.invoke("enviar-cupon", {
      body: {
        codigo: cupon.codigo,
      },
    });

    if (error) throw error;

    return data?.resultado === "enviado" || data?.resultado === "ya_enviado";
  } catch (error) {
    console.error("Error al enviar el cupón:", error);
    return false;
  }
}

let recuperandoEnvios = false;

async function recuperarEnviosPendientes() {
  if (!correoVerificado || recuperandoEnvios || girando) return;

  recuperandoEnvios = true;

  try {
    const cupones = beneficiosActuales.filter(
      (cupon) => cupon.estado === "disponible",
    );

    for (const cupon of cupones) {
      if (!correoVerificado) break;

      await enviarCuponPorEmail(cupon);
    }
  } catch (error) {
    console.error("Error al recuperar los envíos:", error);
  } finally {
    recuperandoEnvios = false;
  }
}

const resultadoRuleta = document.getElementById("ruleta-paso-resultado");

const mensajeRuleta = document.getElementById("ruleta-mensaje");

const ubicacionOriginalMensaje = document.createComment(
  "Ubicación original del mensaje",
);

mensajeRuleta.before(ubicacionOriginalMensaje);

function reubicarMensajeRuleta() {
  if (!resultadoRuleta.hidden) {
    document.getElementById("ruleta-usar-cupon").after(mensajeRuleta);
  } else {
    ubicacionOriginalMensaje.after(mensajeRuleta);
  }
}

const observadorMensajeRuleta = new MutationObserver(reubicarMensajeRuleta);

observadorMensajeRuleta.observe(resultadoRuleta, {
  attributes: true,
  attributeFilter: ["hidden"],
});

reubicarMensajeRuleta();
