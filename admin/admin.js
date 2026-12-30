import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://anztavfehxbmnekzcvqd.supabase.co";

const SUPABASE_KEY = "sb_publishable_ONQY1tph9KNiFlrrMwAPeg_am0N0-H3";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: "ldn-admin-auth",
  },
});

/* Elementos del formulario */

const formularioLogin = document.getElementById("formulario-login");

const inputEmail = document.getElementById("login-email");

const inputPassword = document.getElementById("login-password");

const botonLogin = document.getElementById("boton-login");

const mensajeLogin = document.getElementById("login-mensaje");

let iniciandoSesion = false;

/* Mensajes */

function mostrarMensajeLogin(texto, color = "#7f5539") {
  mensajeLogin.textContent = texto;
  mensajeLogin.style.color = color;
}

/* Verificación de permisos */

async function verificarAdministrador() {
  const { data, error } = await supabase.rpc("es_administrador");

  if (error) throw error;

  return data === true;
}

/* Inicio de sesión */

formularioLogin.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (iniciandoSesion) return;

  iniciandoSesion = true;
  botonLogin.disabled = true;
  botonLogin.textContent = "Ingresando...";

  mostrarMensajeLogin("");

  try {
    const email = inputEmail.value.trim().toLowerCase();

    const password = inputPassword.value;

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      mostrarMensajeLogin(
        "El correo o la contraseña son incorrectos, o no pudimos iniciar sesión.",
        "#b33a3a",
      );

      return;
    }

    const autorizado = await verificarAdministrador();

    if (!autorizado) {
      await supabase.auth.signOut({
        scope: "local",
      });

      mostrarMensajeLogin(
        "Esta cuenta no tiene permisos administrativos.",
        "#b33a3a",
      );

      return;
    }

    mostrarPanelAdmin();
  } catch (error) {
    console.error("Error de autenticación:", error);

    await supabase.auth.signOut({
      scope: "local",
    });

    mostrarMensajeLogin(
      "No pudimos verificar el acceso. Intentá nuevamente.",
      "#b33a3a",
    );
  } finally {
    iniciandoSesion = false;
    botonLogin.disabled = false;
    botonLogin.textContent = "Iniciar sesión";
    inputPassword.value = "";
  }
});

/* Pantallas */

const pantallaLogin = document.getElementById("pantalla-login");

const pantallaAdmin = document.getElementById("pantalla-admin");

const botonCerrarSesion = document.getElementById("boton-cerrar-sesion");

function mostrarPanelAdmin() {
  pantallaLogin.hidden = true;
  pantallaAdmin.hidden = false;
  mostrarMensajeLogin("");

  seleccionarFechaReservas(0);
}

function mostrarPantallaLogin() {
  limpiarListadoCupones();
  pantallaAdmin.hidden = true;
  pantallaLogin.hidden = false;
  formularioLogin.reset();
  formularioBuscarCupon.reset();
  limpiarBusquedaCupon();
  limpiarListadoReservas();
  botonLogin.disabled = false;
}

/* Recuperar sesión guardada */

async function recuperarSesionAdmin() {
  botonLogin.disabled = true;

  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    if (data.session) {
      const autorizado = await verificarAdministrador();

      if (autorizado) {
        mostrarPanelAdmin();
        return;
      }

      await supabase.auth.signOut({
        scope: "local",
      });
    }

    mostrarPantallaLogin();
  } catch (error) {
    console.error("Error al recuperar sesión:", error);

    mostrarPantallaLogin();

    mostrarMensajeLogin(
      "No pudimos verificar tu sesión. Volvé a ingresar.",
      "#b33a3a",
    );
  }
}

/* Cerrar sesión */

botonCerrarSesion.addEventListener("click", async () => {
  botonCerrarSesion.disabled = true;

  const mensajeAdmin = document.getElementById("admin-mensaje");

  try {
    const { error } = await supabase.auth.signOut({
      scope: "local",
    });

    if (error) throw error;

    mensajeAdmin.textContent = "";

    mostrarPantallaLogin();

    mostrarMensajeLogin("Cerraste sesión correctamente.", "#387044");
  } catch (error) {
    console.error("Error al cerrar sesión:", error);

    mensajeAdmin.textContent =
      "No pudimos cerrar la sesión. Intentá nuevamente.";
  } finally {
    botonCerrarSesion.disabled = false;
  }
});

/* Buscador de cupones */

const formularioBuscarCupon = document.getElementById(
  "formulario-buscar-cupon",
);

const inputBuscarCodigo = document.getElementById("buscar-codigo");

const botonBuscarCupon = document.getElementById("boton-buscar-cupon");

const buscarMensaje = document.getElementById("buscar-mensaje");

const buscarResultado = document.getElementById("buscar-resultado");

let buscandoCupon = false;
let cuponSeleccionado = null;

function mostrarMensajeBusqueda(texto, color = "#7f5539") {
  buscarMensaje.textContent = texto;
  buscarMensaje.style.color = color;
}

function formatearFechaAdmin(fecha) {
  if (!fecha) return "—";

  return (
    new Date(fecha).toLocaleString("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }) + " h"
  );
}

function agregarDatoCupon(contenedor, etiqueta, valor) {
  const fila = document.createElement("div");
  fila.className = "admin-dato";

  const titulo = document.createElement("span");
  titulo.textContent = etiqueta;

  const contenido = document.createElement("strong");
  contenido.textContent = valor ?? "—";

  fila.append(titulo, contenido);
  contenedor.appendChild(fila);
}

function mostrarResultadoCupon(cupon) {
  cuponSeleccionado = cupon;

  const estados = {
    disponible: "Disponible",
    reservado: "Reservado",
    utilizado: "Utilizado",
    cancelado: "Cancelado",
    vencido: "Vencido",
  };

  buscarResultado.innerHTML = `
    <div class="admin-cupon">

      <div class="admin-cupon-encabezado">
        <span class="admin-cupon-autentico">
          ✓ Cupón auténtico
        </span>

        <span id="admin-cupon-estado"></span>
      </div>

      <h3 id="admin-cupon-beneficio"></h3>
      <p id="admin-cupon-codigo"></p>

      <div id="admin-cupon-datos"
           class="admin-cupon-datos"></div>

      <button type="button"
              id="admin-registrar-reserva"
              class="admin-btn"
              disabled
              hidden>
        Registrar reserva
      </button>

<div id="admin-corregir-realizacion" hidden>

  <p class="admin-aviso-realizacion-automatica">
    Esta cabalgata fue marcada automáticamente
    como realizada por el sistema.
  </p>

  <button type="button"
          id="admin-boton-corregir"
          class="admin-btn">
    Corregir realización automática
  </button>

</div>

<div id="admin-gestionar-reserva" hidden>

<h4 id="admin-gestion-titulo">Gestionar reserva</h4>

  <button type="button"
          id="admin-reprogramar-reserva"
          class="admin-btn"
          disabled>
    Reprogramar reserva
  </button>

  <button type="button"
          id="admin-cancelar-reserva"
          class="admin-btn admin-btn-peligro"
          disabled>
    Cancelar reserva
  </button>

  <button type="button"
          id="admin-registrar-inasistencia"
          class="admin-btn-secundario admin-btn-inasistencia"
          disabled>
    Registrar inasistencia
  </button>

  <button type="button"
        id="admin-volver-correccion"
        class="admin-btn-secundario"
        hidden>
    Volver
  </button>
</div>

    </div>
  `;

  const estado = document.getElementById("admin-cupon-estado");

  estado.textContent = estados[cupon.estado] || cupon.estado;

  estado.className = "admin-estado estado-" + cupon.estado;

  document.getElementById("admin-cupon-beneficio").textContent =
    cupon.beneficio;

  document.getElementById("admin-cupon-codigo").textContent = cupon.codigo;

  const datos = document.getElementById("admin-cupon-datos");

  agregarDatoCupon(
    datos,
    "Temporada",
    `${cupon.temporada}/${cupon.temporada + 1}`,
  );

  agregarDatoCupon(datos, "Correo del ganador", cupon.email);

  agregarDatoCupon(
    datos,
    "Fecha de emisión",
    formatearFechaAdmin(cupon.fecha_emision),
  );

  agregarDatoCupon(
    datos,
    "Vencimiento",
    formatearFechaAdmin(cupon.fecha_vencimiento),
  );

  agregarDatoCupon(
    datos,
    "Reserva",
    cupon.reserva ? "Tiene una reserva registrada" : "Sin reserva registrada",
  );

  if (cupon.reserva) {
    agregarDatoCupon(datos, "Nombre del cliente", cupon.reserva.nombre_cliente);

    agregarDatoCupon(datos, "Teléfono", cupon.reserva.telefono);

    agregarDatoCupon(
      datos,
      "Cabalgata",
      cupon.reserva.cabalgata === "super"
        ? "Súper Cabalgata"
        : "Puesta del Sol",
    );

    agregarDatoCupon(
      datos,
      "Cantidad de personas",
      cupon.reserva.cantidad_personas,
    );

    agregarDatoCupon(
      datos,
      "Fecha de la cabalgata",
      formatearFechaAdmin(cupon.reserva.fecha_cabalgata),
    );

    agregarDatoCupon(datos, "Estado de la reserva", cupon.reserva.estado);
  }

  if (cupon.fecha_utilizacion) {
    agregarDatoCupon(
      datos,
      "Fecha de utilización",
      formatearFechaAdmin(cupon.fecha_utilizacion),
    );
  }

  const botonRegistrarReserva = document.getElementById(
    "admin-registrar-reserva",
  );

  botonRegistrarReserva.hidden = cupon.estado !== "disponible";

  botonRegistrarReserva.disabled = cupon.estado !== "disponible";

  botonRegistrarReserva.addEventListener("click", mostrarFormularioReserva);

  const reservaActiva =
    cupon.estado === "reservado" && cupon.reserva?.estado === "confirmada";

  document.getElementById("admin-gestionar-reserva").hidden = !reservaActiva;

  /* Botón de reprogramación */

  const botonReprogramarReserva = document.getElementById(
    "admin-reprogramar-reserva",
  );

  botonReprogramarReserva.disabled = !reservaActiva;

  botonReprogramarReserva.addEventListener(
    "click",
    mostrarFormularioReprogramacion,
  );

  /* Botón de cancelación */

  const botonCancelarReserva = document.getElementById(
    "admin-cancelar-reserva",
  );

  botonCancelarReserva.disabled = !reservaActiva;

  botonCancelarReserva.addEventListener("click", () =>
    mostrarFormularioCancelacion(false),
  );

  /* Botón de inasistencia */

  const botonRegistrarInasistencia = document.getElementById(
    "admin-registrar-inasistencia",
  );

  const horarioAlcanzado =
    reservaActiva && new Date(cupon.reserva.fecha_cabalgata) <= new Date();

  botonRegistrarInasistencia.disabled = !horarioAlcanzado;

  botonRegistrarInasistencia.title = horarioAlcanzado
    ? ""
    : "Disponible a partir del horario de la cabalgata.";

  botonRegistrarInasistencia.addEventListener("click", () =>
    mostrarFormularioCancelacion(true),
  );

  /* Corrección de realizaciones automáticas */

  const puedeCorregir = cupon.puede_corregir_realizacion === true;

  const panelCorreccion = document.getElementById("admin-corregir-realizacion");

  const botonCorregir = document.getElementById("admin-boton-corregir");

  const panelGestion = document.getElementById("admin-gestionar-reserva");

  const tituloGestion = document.getElementById("admin-gestion-titulo");

  const botonVolverCorreccion = document.getElementById(
    "admin-volver-correccion",
  );

  panelCorreccion.hidden = !puedeCorregir;

  botonCorregir.addEventListener("click", () => {
    if (cuponSeleccionado?.puede_corregir_realizacion !== true) {
      return;
    }

    panelCorreccion.hidden = true;
    panelGestion.hidden = false;

    tituloGestion.textContent = "Corregir realización automática";

    botonReprogramarReserva.disabled = false;
    botonCancelarReserva.disabled = false;
    botonRegistrarInasistencia.disabled = false;

    botonRegistrarInasistencia.title = "";

    botonVolverCorreccion.hidden = false;
  });

  botonVolverCorreccion.addEventListener("click", () => {
    panelGestion.hidden = true;
    panelCorreccion.hidden = false;

    tituloGestion.textContent = "Gestionar reserva";

    botonReprogramarReserva.disabled = true;
    botonCancelarReserva.disabled = true;
    botonRegistrarInasistencia.disabled = true;

    botonVolverCorreccion.hidden = true;
  });

  agregarHistorialCupon(cupon);

  buscarResultado.hidden = false;
}

function limpiarBusquedaCupon() {
  cuponSeleccionado = null;

  ocultarFormularioReserva();
  ocultarFormularioReprogramacion();
  ocultarFormularioCancelacion();

  buscarResultado.replaceChildren();
  buscarResultado.hidden = true;

  mostrarMensajeBusqueda("");
}

formularioBuscarCupon.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (buscandoCupon) return;

  limpiarBusquedaCupon();

  const codigo = inputBuscarCodigo.value.trim().toUpperCase();

  if (!/^LDN-[A-F0-9]{12}$/.test(codigo)) {
    mostrarMensajeBusqueda("Ingresá un código de cupón válido.", "#b33a3a");
    return;
  }

  buscandoCupon = true;
  botonBuscarCupon.disabled = true;
  botonBuscarCupon.textContent = "Buscando...";
  botonCerrarSesion.disabled = true;

  try {
    const { data, error } = await supabase.rpc("admin_buscar_cupon", {
      p_codigo: codigo,
    });

    if (error) throw error;

    if (data?.resultado === "no_encontrado") {
      mostrarMensajeBusqueda(
        "No encontramos ningún cupón con ese código.",
        "#b33a3a",
      );
      return;
    }

    if (data?.resultado !== "encontrado" || !data.cupon) {
      throw new Error("Respuesta inesperada.");
    }

    mostrarResultadoCupon(data.cupon);
  } catch (error) {
    console.error("Error al buscar cupón:", error);

    mostrarMensajeBusqueda(
      "No pudimos consultar el cupón. Verificá tu sesión e intentá nuevamente.",
      "#b33a3a",
    );
  } finally {
    buscandoCupon = false;
    botonBuscarCupon.disabled = false;
    botonBuscarCupon.textContent = "Buscar cupón";
    botonCerrarSesion.disabled = false;
  }
});

botonBuscarCupon.disabled = false;

/* Formulario de reservas */

const registroReserva = document.getElementById("registro-reserva");

const formularioReserva = document.getElementById("formulario-reserva");

const botonConfirmarReserva = document.getElementById(
  "boton-confirmar-reserva",
);

const botonCancelarRegistro = document.getElementById(
  "boton-cancelar-registro",
);

const reservaMensaje = document.getElementById("reserva-mensaje");

const inputReservaFecha = document.getElementById("reserva-fecha");

const inputReservaPersonas = document.getElementById("reserva-personas");

function obtenerFechaArgentina(fecha) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(fecha));

  const valores = Object.fromEntries(
    partes.map((parte) => [parte.type, parte.value]),
  );

  return `${valores.year}-${valores.month}-${valores.day}`;
}

function mostrarFormularioReserva() {
  if (!cuponSeleccionado || cuponSeleccionado.estado !== "disponible") {
    return;
  }

  if (new Date(cuponSeleccionado.fecha_vencimiento) <= new Date()) {
    mostrarMensajeBusqueda(
      "El cupón está vencido. Volvé a consultarlo.",
      "#b33a3a",
    );
    return;
  }

  formularioReserva.reset();
  reservaMensaje.textContent = "";

  document.getElementById("reserva-beneficio").textContent =
    cuponSeleccionado.beneficio;

  document.getElementById("reserva-codigo").textContent =
    cuponSeleccionado.codigo;

  /* Restricciones de fecha */

  inputReservaFecha.min = obtenerFechaArgentina(new Date());

  inputReservaFecha.max = obtenerFechaArgentina(
    cuponSeleccionado.fecha_vencimiento,
  );

  /* Restricciones de cantidad de personas */

  const minimoPersonas = cuponSeleccionado.tipo === "2x1" ? 2 : 1;

  inputReservaPersonas.min = minimoPersonas;
  inputReservaPersonas.value = minimoPersonas;

  registroReserva.hidden = false;

  document.getElementById("admin-registrar-reserva").hidden = true;

  botonConfirmarReserva.disabled = false;

  registroReserva.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

function ocultarFormularioReserva() {
  registroReserva.hidden = true;
  formularioReserva.reset();
  reservaMensaje.textContent = "";

  document.getElementById("reserva-beneficio").textContent = "";

  document.getElementById("reserva-codigo").textContent = "";

  const botonRegistrar = document.getElementById("admin-registrar-reserva");

  if (botonRegistrar) {
    botonRegistrar.hidden =
      !cuponSeleccionado || cuponSeleccionado.estado !== "disponible";
  }
}

botonCancelarRegistro.addEventListener("click", ocultarFormularioReserva);

/* Confirmación de reservas */

let registrandoReserva = false;

function mostrarMensajeReserva(texto, color = "#7f5539") {
  reservaMensaje.textContent = texto;
  reservaMensaje.style.color = color;
}

formularioReserva.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (
    registrandoReserva ||
    !cuponSeleccionado ||
    cuponSeleccionado.estado !== "disponible"
  ) {
    return;
  }

  const codigo = cuponSeleccionado.codigo;

  const nombre = document.getElementById("reserva-nombre").value.trim();

  const telefono = document.getElementById("reserva-telefono").value.trim();

  const cabalgata = document.getElementById("reserva-cabalgata").value;

  const personas = Number(inputReservaPersonas.value);

  const fecha = inputReservaFecha.value;

  const hora = document.getElementById("reserva-hora").value;

  const observaciones = document
    .getElementById("reserva-observaciones")
    .value.trim();

  /* Fecha y horario de Argentina */

  const fechaCabalgata = new Date(`${fecha}T${hora}:00-03:00`);

  if (Number.isNaN(fechaCabalgata.getTime()) || fechaCabalgata <= new Date()) {
    mostrarMensajeReserva(
      "Seleccioná una fecha y un horario futuros.",
      "#b33a3a",
    );
    return;
  }

  if (fechaCabalgata > new Date(cuponSeleccionado.fecha_vencimiento)) {
    mostrarMensajeReserva(
      "La cabalgata debe realizarse antes del vencimiento del cupón.",
      "#b33a3a",
    );
    return;
  }

  if (cuponSeleccionado.tipo === "2x1" && personas < 2) {
    mostrarMensajeReserva(
      "El beneficio 2x1 requiere al menos dos personas.",
      "#b33a3a",
    );
    return;
  }

  registrandoReserva = true;

  const controles = Array.from(formularioReserva.elements);

  controles.forEach((control) => {
    control.disabled = true;
  });

  botonBuscarCupon.disabled = true;
  inputBuscarCodigo.disabled = true;
  botonCerrarSesion.disabled = true;

  botonConfirmarReserva.textContent = "Registrando reserva...";

  mostrarMensajeReserva("");

  let reservaRegistrada = false;

  try {
    const { data, error } = await supabase.rpc("admin_registrar_reserva", {
      p_codigo: codigo,
      p_nombre_cliente: nombre,
      p_telefono: telefono,
      p_cabalgata: cabalgata,
      p_cantidad_personas: personas,
      p_fecha_cabalgata: fechaCabalgata.toISOString(),
      p_observaciones: observaciones || null,
    });

    if (error) throw error;

    if (data?.resultado !== "reserva_registrada") {
      throw new Error("Respuesta inesperada.");
    }

    reservaRegistrada = true;

    /* Actualizar la información del cupón */

    const { data: consulta, error: errorConsulta } = await supabase.rpc(
      "admin_buscar_cupon",
      {
        p_codigo: codigo,
      },
    );

    if (errorConsulta) throw errorConsulta;

    if (!consulta?.cupon) {
      throw new Error("No se pudo actualizar el cupón.");
    }

    ocultarFormularioReserva();

    mostrarResultadoCupon(consulta.cupon);
    cargarListadoReservas();

    if (!panelCupones.hidden) {
      cargarListadoCupones();
    }

    mostrarMensajeBusqueda("¡Reserva registrada correctamente!", "#387044");

    buscarResultado.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (error) {
    console.error("Error al registrar reserva:", error);

    if (reservaRegistrada) {
      limpiarBusquedaCupon();

      mostrarMensajeBusqueda(
        "La reserva fue registrada. Volvé a buscar el cupón para actualizar su información.",
        "#387044",
      );
    } else {
      mostrarMensajeReserva(
        error.message ||
          "No pudimos confirmar la reserva. Consultá el cupón antes de reintentar.",
        "#b33a3a",
      );
    }
  } finally {
    registrandoReserva = false;

    controles.forEach((control) => {
      control.disabled = false;
    });

    botonBuscarCupon.disabled = false;
    inputBuscarCodigo.disabled = false;
    botonCerrarSesion.disabled = false;

    botonConfirmarReserva.textContent = "Confirmar reserva";
  }
});

/* Formulario de reprogramación */

const reprogramarReserva = document.getElementById("reprogramar-reserva");

const formularioReprogramar = document.getElementById("formulario-reprogramar");

const inputReprogramarFecha = document.getElementById("reprogramar-fecha");

const botonConfirmarReprogramacion = document.getElementById(
  "boton-confirmar-reprogramacion",
);

const botonCancelarReprogramacion = document.getElementById(
  "boton-cancelar-reprogramacion",
);

const reprogramarMensaje = document.getElementById("reprogramar-mensaje");

function esRealizacionAutomaticaCorregible(cupon) {
  return (
    cupon?.estado === "utilizado" &&
    cupon.reserva?.estado === "realizada" &&
    cupon.puede_corregir_realizacion === true
  );
}

function puedeGestionarReserva(cupon) {
  return (
    (cupon?.estado === "reservado" && cupon.reserva?.estado === "confirmada") ||
    esRealizacionAutomaticaCorregible(cupon)
  );
}

function mostrarFormularioReprogramacion() {
  if (!puedeGestionarReserva(cuponSeleccionado)) {
    return;
  }

  formularioReprogramar.reset();
  reprogramarMensaje.textContent = "";

  document.getElementById("reprogramar-beneficio").textContent =
    cuponSeleccionado.beneficio;

  document.getElementById("reprogramar-codigo").textContent =
    cuponSeleccionado.codigo;

  document.getElementById("reprogramar-fecha-original").textContent =
    formatearFechaAdmin(cuponSeleccionado.reserva.fecha_cabalgata);

  inputReprogramarFecha.min = obtenerFechaArgentina(new Date());

  document.getElementById("admin-gestionar-reserva").hidden = true;

  reprogramarReserva.hidden = false;

  botonConfirmarReprogramacion.disabled = false;

  reprogramarReserva.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

function ocultarFormularioReprogramacion() {
  reprogramarReserva.hidden = true;
  formularioReprogramar.reset();
  reprogramarMensaje.textContent = "";

  document.getElementById("reprogramar-beneficio").textContent = "";

  document.getElementById("reprogramar-codigo").textContent = "";

  document.getElementById("reprogramar-fecha-original").textContent = "";

  const gestionarReserva = document.getElementById("admin-gestionar-reserva");

  if (gestionarReserva) {
    gestionarReserva.hidden = !puedeGestionarReserva(cuponSeleccionado);
  }
}

botonCancelarReprogramacion.addEventListener(
  "click",
  ocultarFormularioReprogramacion,
);

/* Confirmación de reprogramaciones */

let reprogramandoReserva = false;

function mostrarMensajeReprogramacion(texto, color = "#7f5539") {
  reprogramarMensaje.textContent = texto;
  reprogramarMensaje.style.color = color;
}

formularioReprogramar.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (
    reprogramandoReserva ||
    !cuponSeleccionado ||
    !puedeGestionarReserva(cuponSeleccionado)
  ) {
    return;
  }

  const codigo = cuponSeleccionado.codigo;

  const esCorreccion = esRealizacionAutomaticaCorregible(cuponSeleccionado);

  const fecha = inputReprogramarFecha.value;

  const hora = document.getElementById("reprogramar-hora").value;

  const motivo = document.getElementById("reprogramar-motivo").value.trim();

  const nuevaFecha = new Date(`${fecha}T${hora}:00-03:00`);

  /* Validar la nueva fecha */

  if (Number.isNaN(nuevaFecha.getTime()) || nuevaFecha <= new Date()) {
    mostrarMensajeReprogramacion(
      "Seleccioná una fecha y un horario futuros.",
      "#b33a3a",
    );
    return;
  }

  const fechaOriginal = new Date(cuponSeleccionado.reserva.fecha_cabalgata);

  if (nuevaFecha.getTime() === fechaOriginal.getTime()) {
    mostrarMensajeReprogramacion(
      "La nueva fecha o el horario deben ser diferentes.",
      "#b33a3a",
    );
    return;
  }

  reprogramandoReserva = true;

  const controles = Array.from(formularioReprogramar.elements);

  controles.forEach((control) => {
    control.disabled = true;
  });

  botonBuscarCupon.disabled = true;
  inputBuscarCodigo.disabled = true;
  botonCerrarSesion.disabled = true;

  botonConfirmarReprogramacion.textContent = "Reprogramando reserva...";

  mostrarMensajeReprogramacion("");

  let reservaReprogramada = false;

  try {
    const { data, error } = await supabase.rpc(
      esCorreccion ? "admin_corregir_realizacion" : "admin_reprogramar_reserva",
      {
        p_codigo: codigo,
        p_nueva_fecha: nuevaFecha.toISOString(),
        p_motivo: motivo || null,
        ...(esCorreccion ? { p_accion: "reprogramar" } : {}),
      },
    );

    if (error) throw error;

    if (
      data?.resultado !==
      (esCorreccion ? "realizacion_corregida" : "reserva_reprogramada")
    ) {
      throw new Error("Respuesta inesperada.");
    }

    reservaReprogramada = true;

    /* Actualizar la información del cupón */

    const { data: consulta, error: errorConsulta } = await supabase.rpc(
      "admin_buscar_cupon",
      {
        p_codigo: codigo,
      },
    );

    if (errorConsulta) throw errorConsulta;

    if (!consulta?.cupon) {
      throw new Error("No se pudo actualizar el cupón.");
    }

    ocultarFormularioReprogramacion();

    mostrarResultadoCupon(consulta.cupon);
    cargarListadoReservas();

    if (!panelCupones.hidden) {
      cargarListadoCupones();
    }

    mostrarMensajeBusqueda("¡Reserva reprogramada correctamente!", "#387044");

    buscarResultado.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (error) {
    console.error("Error al reprogramar reserva:", error);

    if (reservaReprogramada) {
      limpiarBusquedaCupon();

      mostrarMensajeBusqueda(
        "La reserva fue reprogramada. Volvé a buscar el cupón para actualizar su información.",
        "#387044",
      );
    } else {
      mostrarMensajeReprogramacion(
        error.message ||
          "No pudimos confirmar la reprogramación. Consultá el cupón antes de reintentar.",
        "#b33a3a",
      );
    }
  } finally {
    reprogramandoReserva = false;

    controles.forEach((control) => {
      control.disabled = false;
    });

    botonBuscarCupon.disabled = false;
    inputBuscarCodigo.disabled = false;
    botonCerrarSesion.disabled = false;

    botonConfirmarReprogramacion.textContent = "Confirmar reprogramación";
  }
});

/* Cancelación de reservas */

const cancelarReserva = document.getElementById("cancelar-reserva");

const formularioCancelarReserva = document.getElementById(
  "formulario-cancelar-reserva",
);

const aceptarCancelacion = document.getElementById("aceptar-cancelacion");

const botonConfirmarCancelacion = document.getElementById(
  "boton-confirmar-cancelacion",
);

const botonVolverCancelacion = document.getElementById(
  "boton-volver-cancelacion",
);

const cancelarMensaje = document.getElementById("cancelar-mensaje");

let cancelandoReserva = false;
let registrandoInasistencia = false;

function mostrarFormularioCancelacion(inasistencia = false) {
  if (!puedeGestionarReserva(cuponSeleccionado)) {
    return;
  }

  formularioCancelarReserva.reset();
  cancelarMensaje.textContent = "";

  registrandoInasistencia = inasistencia === true;

  document.getElementById("cancelar-reserva-titulo").textContent =
    registrandoInasistencia ? "Registrar inasistencia" : "Cancelar reserva";

  document.getElementById("cancelar-aviso").textContent =
    registrandoInasistencia
      ? "Se registrará que el cliente no se presentó a la cabalgata. Su reserva será cancelada y perderá definitivamente el beneficio."
      : "Esta acción cancelará la reserva e invalidará definitivamente el beneficio del cliente. No podrá volver a utilizar este cupón.";

  document.getElementById("cancelar-confirmacion-texto").textContent =
    registrandoInasistencia
      ? "Confirmo que el cliente no se presentó a la cabalgata."
      : "Confirmo que deseo cancelar esta reserva e invalidar el beneficio.";

  botonConfirmarCancelacion.textContent = registrandoInasistencia
    ? "Confirmar inasistencia"
    : "Confirmar cancelación";

  document.getElementById("cancelar-beneficio").textContent =
    cuponSeleccionado.beneficio;

  document.getElementById("cancelar-codigo").textContent =
    cuponSeleccionado.codigo;

  document.getElementById("cancelar-cliente").textContent =
    cuponSeleccionado.reserva.nombre_cliente;

  document.getElementById("cancelar-fecha").textContent = formatearFechaAdmin(
    cuponSeleccionado.reserva.fecha_cabalgata,
  );

  document.getElementById("admin-gestionar-reserva").hidden = true;

  cancelarReserva.hidden = false;

  botonConfirmarCancelacion.disabled = true;

  cancelarReserva.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

function ocultarFormularioCancelacion() {
  cancelarReserva.hidden = true;
  formularioCancelarReserva.reset();
  cancelarMensaje.textContent = "";

  botonConfirmarCancelacion.disabled = true;

  const gestionarReserva = document.getElementById("admin-gestionar-reserva");

  if (gestionarReserva) {
    gestionarReserva.hidden = !puedeGestionarReserva(cuponSeleccionado);
  }
}

aceptarCancelacion.addEventListener("change", () => {
  botonConfirmarCancelacion.disabled =
    !aceptarCancelacion.checked || cancelandoReserva;
});

botonVolverCancelacion.addEventListener("click", ocultarFormularioCancelacion);

formularioCancelarReserva.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (
    cancelandoReserva ||
    !aceptarCancelacion.checked ||
    !puedeGestionarReserva(cuponSeleccionado)
  ) {
    return;
  }

  const codigo = cuponSeleccionado.codigo;

  const esInasistencia = registrandoInasistencia;

  const esCorreccion = esRealizacionAutomaticaCorregible(cuponSeleccionado);

  const motivo = document.getElementById("cancelar-motivo").value.trim();

  cancelandoReserva = true;

  const controles = Array.from(formularioCancelarReserva.elements);

  controles.forEach((control) => {
    control.disabled = true;
  });

  botonBuscarCupon.disabled = true;
  inputBuscarCodigo.disabled = true;
  botonCerrarSesion.disabled = true;

  botonConfirmarCancelacion.textContent = esInasistencia
    ? "Registrando inasistencia..."
    : "Cancelando reserva...";

  cancelarMensaje.textContent = "";

  let reservaCancelada = false;

  try {
    const { data, error } = await supabase.rpc(
      esCorreccion ? "admin_corregir_realizacion" : "admin_cancelar_reserva",
      esCorreccion
        ? {
            p_codigo: codigo,
            p_accion: esInasistencia ? "inasistencia" : "cancelar",
            p_motivo: motivo || null,
          }
        : {
            p_codigo: codigo,
            p_motivo: motivo || null,
            p_inasistencia: esInasistencia,
          },
    );

    if (error) throw error;

    if (
      data?.resultado !==
      (esCorreccion ? "realizacion_corregida" : "reserva_cancelada")
    ) {
      throw new Error("Respuesta inesperada.");
    }

    reservaCancelada = true;

    const { data: consulta, error: errorConsulta } = await supabase.rpc(
      "admin_buscar_cupon",
      {
        p_codigo: codigo,
      },
    );

    if (errorConsulta) throw errorConsulta;

    if (!consulta?.cupon) {
      throw new Error("No se pudo actualizar el cupón.");
    }

    ocultarFormularioCancelacion();

    mostrarResultadoCupon(consulta.cupon);
    cargarListadoReservas();

    if (!panelCupones.hidden) {
      cargarListadoCupones();
    }

    mostrarMensajeBusqueda(
      esInasistencia
        ? "Inasistencia registrada correctamente."
        : "Reserva cancelada correctamente.",
      "#387044",
    );

    buscarResultado.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (error) {
    console.error("Error al cancelar reserva:", error);

    if (reservaCancelada) {
      limpiarBusquedaCupon();

      mostrarMensajeBusqueda(
        esInasistencia
          ? "La inasistencia fue registrada. Volvé a consultar el cupón."
          : "La reserva fue cancelada. Volvé a consultar el cupón.",
        "#387044",
      );
    } else {
      cancelarMensaje.textContent =
        error.message ||
        "No se pudo confirmar la cancelación. Volvé a consultar el cupón.";

      cancelarMensaje.style.color = "#b33a3a";
    }
  } finally {
    cancelandoReserva = false;

    controles.forEach((control) => {
      control.disabled = false;
    });

    botonConfirmarCancelacion.disabled = !aceptarCancelacion.checked;

    botonBuscarCupon.disabled = false;
    inputBuscarCodigo.disabled = false;
    botonCerrarSesion.disabled = false;

    botonConfirmarCancelacion.textContent = esInasistencia
      ? "Confirmar inasistencia"
      : "Confirmar cancelación";
  }
});

/* LISTADO GENERAL DE RESERVAS */

const formularioFiltrosReservas = document.getElementById(
  "formulario-filtros-reservas",
);

const reservasDesde = document.getElementById("reservas-desde");

const reservasHasta = document.getElementById("reservas-hasta");

const reservasEstado = document.getElementById("reservas-estado");

const listadoReservasMensaje = document.getElementById(
  "listado-reservas-mensaje",
);

const resultadoListadoReservas = document.getElementById(
  "resultado-listado-reservas",
);

const resumenReservas = document.getElementById("resumen-reservas");

const botonFiltrarReservas = document.getElementById("boton-filtrar-reservas");

let cargandoReservas = false;
let versionListadoReservas = 0;

function agregarTextoReserva(contenedor, etiqueta, valor) {
  const parrafo = document.createElement("p");

  const titulo = document.createElement("strong");
  titulo.textContent = etiqueta + ": ";

  parrafo.append(titulo, document.createTextNode(valor ?? "—"));

  contenedor.appendChild(parrafo);
}

function mostrarListadoReservas(reservas) {
  resultadoListadoReservas.replaceChildren();

  const estados = {
    confirmada: "Confirmada",
    realizada: "Realizada",
    cancelada: "Cancelada",
  };

  document.getElementById("total-confirmadas").textContent = reservas.filter(
    (r) => r.estado === "confirmada",
  ).length;

  document.getElementById("total-realizadas").textContent = reservas.filter(
    (r) => r.estado === "realizada",
  ).length;

  document.getElementById("total-canceladas").textContent = reservas.filter(
    (r) => r.estado === "cancelada",
  ).length;

  resumenReservas.hidden = false;

  if (reservas.length === 0) {
    listadoReservasMensaje.textContent =
      "No hay reservas para los filtros seleccionados.";

    return;
  }

  listadoReservasMensaje.textContent = `${reservas.length} reserva(s) encontrada(s).`;

  reservas.forEach((reserva) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "admin-reserva-item";

    const encabezado = document.createElement("div");
    encabezado.className = "admin-reserva-item-encabezado";

    const fecha = document.createElement("span");
    fecha.className = "admin-reserva-item-fecha";

    fecha.textContent = formatearFechaAdmin(reserva.fecha_cabalgata);

    const estado = document.createElement("span");

    estado.className = "admin-estado admin-reserva-" + reserva.estado;

    estado.textContent = estados[reserva.estado] || reserva.estado;

    encabezado.append(fecha, estado);

    const nombre = document.createElement("h3");
    nombre.textContent = reserva.nombre_cliente;

    tarjeta.append(encabezado, nombre);

    agregarTextoReserva(
      tarjeta,
      "Cabalgata",
      reserva.cabalgata === "super" ? "Súper Cabalgata" : "Puesta del Sol",
    );

    agregarTextoReserva(tarjeta, "Personas", reserva.cantidad_personas);

    agregarTextoReserva(tarjeta, "Beneficio", reserva.beneficio);

    agregarTextoReserva(tarjeta, "Teléfono", reserva.telefono);

    agregarTextoReserva(tarjeta, "Cupón", reserva.codigo);

    if (reserva.observaciones) {
      agregarTextoReserva(tarjeta, "Observaciones", reserva.observaciones);
    }

    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "admin-btn";
    boton.textContent = "Ver reserva";

    boton.addEventListener("click", () => {
      if (botonBuscarCupon.disabled || inputBuscarCodigo.disabled) {
        return;
      }

      inputBuscarCodigo.value = reserva.codigo;

      formularioBuscarCupon.requestSubmit();

      formularioBuscarCupon.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    tarjeta.appendChild(boton);

    resultadoListadoReservas.appendChild(tarjeta);
  });
}

async function cargarListadoReservas() {
  if (cargandoReservas) return;

  listadoReservasMensaje.textContent = "";

  if (
    reservasDesde.value &&
    reservasHasta.value &&
    reservasDesde.value > reservasHasta.value
  ) {
    listadoReservasMensaje.textContent =
      "La fecha Desde no puede ser posterior a Hasta.";

    return;
  }

  cargandoReservas = true;

  const version = ++versionListadoReservas;

  const controles = [
    ...formularioFiltrosReservas.elements,
    document.getElementById("reservas-hoy"),
    document.getElementById("reservas-manana"),
    document.getElementById("reservas-todas"),
  ];

  controles.forEach((control) => {
    control.disabled = true;
  });

  botonFiltrarReservas.textContent = "Buscando...";

  resultadoListadoReservas.replaceChildren();

  resumenReservas.hidden = true;

  try {
    const { data, error } = await supabase.rpc("admin_listar_reservas", {
      p_fecha_desde: reservasDesde.value || null,
      p_fecha_hasta: reservasHasta.value || null,
      p_estado: reservasEstado.value || null,
    });

    if (version !== versionListadoReservas) return;

    if (error) throw error;

    mostrarListadoReservas(Array.isArray(data) ? data : []);
  } catch (error) {
    if (version !== versionListadoReservas) return;

    console.error("Error al listar reservas:", error);

    listadoReservasMensaje.textContent = "No se pudieron cargar las reservas.";
  } finally {
    if (version === versionListadoReservas) {
      cargandoReservas = false;

      controles.forEach((control) => {
        control.disabled = false;
      });

      botonFiltrarReservas.textContent = "Buscar reservas";
    }
  }
}

function marcarAccesoFecha(id) {
  document.querySelectorAll(".admin-accesos-fechas button").forEach((boton) => {
    boton.classList.toggle("activo", boton.id === id);
    boton.setAttribute("aria-pressed", String(boton.id === id));
  });
}

function seleccionarFechaReservas(dias) {
  marcarAccesoFecha(dias === 0 ? "reservas-hoy" : "reservas-manana");
  const fecha = new Date(Date.now() + dias * 86400000);

  const fechaArgentina = obtenerFechaArgentina(fecha);

  reservasDesde.value = fechaArgentina;
  reservasHasta.value = fechaArgentina;
  reservasEstado.value = "";

  cargarListadoReservas();
}

function limpiarListadoReservas() {
  versionListadoReservas++;
  cargandoReservas = false;

  formularioFiltrosReservas.reset();

  resultadoListadoReservas.replaceChildren();

  resumenReservas.hidden = true;

  listadoReservasMensaje.textContent = "";

  [
    ...formularioFiltrosReservas.elements,
    document.getElementById("reservas-hoy"),
    document.getElementById("reservas-manana"),
    document.getElementById("reservas-todas"),
  ].forEach((control) => {
    control.disabled = false;
  });

  botonFiltrarReservas.textContent = "Buscar reservas";
}

formularioFiltrosReservas.addEventListener("submit", (event) => {
  event.preventDefault();
  marcarAccesoFecha(null);
  cargarListadoReservas();
});

document.getElementById("reservas-hoy").addEventListener("click", () => {
  seleccionarFechaReservas(0);
});

document.getElementById("reservas-manana").addEventListener("click", () => {
  seleccionarFechaReservas(1);
});

document.getElementById("reservas-todas").addEventListener("click", () => {
  marcarAccesoFecha("reservas-todas");
  reservasDesde.value = "";
  reservasHasta.value = "";
  reservasEstado.value = "";

  cargarListadoReservas();
});

/* HISTORIAL DE CUPONES */

const nombresAccionesHistorial = {
  emision: "Emisión del cupón",

  reserva_confirmada: "Reserva confirmada",

  reserva_reprogramada: "Reserva reprogramada",

  reserva_cancelada: "Reserva cancelada",

  reserva_inasistencia: "Inasistencia registrada",

  reserva_realizada: "Cabalgata realizada",

  reserva_realizada_automaticamente: "Realización automática",

  realizacion_automatica_reprogramada: "Corrección: reserva reprogramada",

  realizacion_automatica_cancelada: "Corrección: reserva cancelada",

  realizacion_automatica_inasistencia: "Corrección: inasistencia registrada",
};

function agregarHistorialCupon(cupon) {
  const seccion = document.createElement("section");
  seccion.className = "admin-historial";

  const titulo = document.createElement("h4");
  titulo.textContent = "Historial del cupón";

  const boton = document.createElement("button");

  boton.type = "button";
  boton.className = "admin-btn-secundario";
  boton.textContent = "Ver historial";

  boton.setAttribute("aria-expanded", "false");

  const contenido = document.createElement("div");

  contenido.className = "admin-historial-contenido";
  contenido.hidden = true;

  let historialCargado = false;

  boton.addEventListener("click", async () => {
    if (!contenido.hidden) {
      contenido.hidden = true;
      boton.textContent = "Ver historial";
      boton.setAttribute("aria-expanded", "false");

      return;
    }

    contenido.hidden = false;
    boton.textContent = "Ocultar historial";
    boton.setAttribute("aria-expanded", "true");

    if (historialCargado) return;

    boton.disabled = true;
    contenido.textContent = "Cargando historial...";

    try {
      const { data, error } = await supabase.rpc("admin_historial_cupon", {
        p_codigo: cupon.codigo,
      });

      if (error) throw error;

      contenido.replaceChildren();

      const historial = Array.isArray(data) ? data : [];

      if (historial.length === 0) {
        contenido.textContent = "No hay acciones registradas.";
      }

      historial.forEach((registro) => {
        const item = document.createElement("div");
        item.className = "admin-historial-item";

        const accion = document.createElement("strong");

        accion.textContent =
          nombresAccionesHistorial[registro.accion] || registro.accion;

        const fecha = document.createElement("span");
        fecha.className = "admin-historial-fecha";

        fecha.textContent = formatearFechaAdmin(registro.fecha);

        const responsable = document.createElement("p");

        responsable.textContent = "Responsable: " + registro.responsable;

        const detalle = document.createElement("p");
        detalle.textContent = registro.detalle || "";

        item.append(accion, fecha, responsable, detalle);

        contenido.appendChild(item);
      });

      historialCargado = true;
    } catch (error) {
      console.error("Error al consultar historial:", error);

      contenido.textContent = "No se pudo cargar el historial.";
    } finally {
      boton.disabled = false;
    }
  });

  seccion.append(titulo, boton, contenido);

  buscarResultado.querySelector(".admin-cupon").appendChild(seccion);
}

const botonVerCupones = document.getElementById("boton-ver-cupones");

const panelCupones = document.getElementById("panel-cupones");

const formularioFiltrosCupones = document.getElementById(
  "formulario-filtros-cupones",
);

const resultadoListadoCupones = document.getElementById(
  "resultado-listado-cupones",
);

const cuponesMensaje = document.getElementById("cupones-mensaje");

const filtroPremioCupones = document.getElementById("cupones-premio");

const estadosListadoCupones = {
  disponible: "Disponible",
  reservado: "Reservado",
  utilizado: "Utilizado",
  vencido: "Vencido",
  cancelado: "Cancelado",
};

let cuponesEmitidos = [];
let versionCargaCupones = 0;

function mostrarListadoCupones() {
  const premio = filtroPremioCupones.value;

  const cupones = cuponesEmitidos.filter(
    (cupon) => !premio || cupon.beneficio === premio,
  );

  resultadoListadoCupones.replaceChildren();

  const resumen = document.getElementById("resumen-cupones");

  resumen.replaceChildren();

  const contadores = [
    ["Total", cupones.length],
    ["Disponibles", cupones.filter((c) => c.estado === "disponible").length],
    ["Reservados", cupones.filter((c) => c.estado === "reservado").length],
    ["Utilizados", cupones.filter((c) => c.estado === "utilizado").length],
    ["Vencidos", cupones.filter((c) => c.estado === "vencido").length],
    ["Cancelados", cupones.filter((c) => c.estado === "cancelado").length],
  ];

  contadores.forEach(([nombre, cantidad]) => {
    const item = document.createElement("div");
    item.className = "resumen-cupon-item";
    item.textContent = nombre;

    const numero = document.createElement("strong");
    numero.textContent = cantidad;

    item.appendChild(numero);
    resumen.appendChild(item);
  });

  cuponesMensaje.textContent = cupones.length
    ? `${cupones.length} cupones encontrados.`
    : "No se encontraron cupones.";

  cupones.forEach((cupon) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-cupon-emitido";

    const titulo = document.createElement("h3");
    titulo.textContent = cupon.beneficio;
    tarjeta.appendChild(titulo);

    const estado = document.createElement("span");
    estado.className = "estado-cupon-listado " + cupon.estado;

    estado.textContent = estadosListadoCupones[cupon.estado] || cupon.estado;

    tarjeta.appendChild(estado);

    const datos = [
      ["Código", cupon.codigo],
      ["Correo", cupon.email],
      ["Emisión", formatearFechaAdmin(cupon.fecha_emision)],
      ["Vencimiento", formatearFechaAdmin(cupon.fecha_vencimiento)],
    ];

    datos.forEach(([nombre, valor]) => {
      const parrafo = document.createElement("p");
      const etiqueta = document.createElement("strong");

      etiqueta.textContent = nombre + ": ";

      parrafo.appendChild(etiqueta);
      parrafo.appendChild(document.createTextNode(valor || "-"));

      tarjeta.appendChild(parrafo);
    });

    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = "Ver cupón";

    boton.addEventListener("click", () => {
      const buscador = document.getElementById("buscar-codigo");

      buscador.value = cupon.codigo;

      document.getElementById("formulario-buscar-cupon").requestSubmit();

      buscador.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });

    tarjeta.appendChild(boton);
    resultadoListadoCupones.appendChild(tarjeta);
  });
}

async function cargarListadoCupones() {
  const version = ++versionCargaCupones;

  const desde = document.getElementById("cupones-desde").value;

  const hasta = document.getElementById("cupones-hasta").value;

  const estado = document.getElementById("cupones-estado").value;

  cuponesEmitidos = [];
  resultadoListadoCupones.replaceChildren();

  document.getElementById("resumen-cupones").replaceChildren();

  if (desde && hasta && desde > hasta) {
    cuponesMensaje.textContent = "Revisá el rango de fechas.";
    return;
  }

  cuponesMensaje.textContent = "Cargando cupones...";

  try {
    const { data, error } = await supabase.rpc("admin_listar_cupones", {
      p_fecha_desde: desde || null,
      p_fecha_hasta: hasta || null,
      p_estado: estado || null,
    });

    if (version !== versionCargaCupones) return;

    if (error) throw error;

    cuponesEmitidos = data || [];

    const premioAnterior = filtroPremioCupones.value;

    filtroPremioCupones.replaceChildren(new Option("Todos", ""));

    const premios = [
      ...new Set(cuponesEmitidos.map((cupon) => cupon.beneficio)),
    ].sort();

    premios.forEach((premio) => {
      filtroPremioCupones.add(new Option(premio, premio));
    });

    if (premios.includes(premioAnterior)) {
      filtroPremioCupones.value = premioAnterior;
    }

    mostrarListadoCupones();
  } catch (error) {
    if (version !== versionCargaCupones) return;

    console.error(error);

    cuponesMensaje.textContent = "No se pudieron cargar los cupones.";
  }
}

function limpiarListadoCupones() {
  versionCargaCupones++;

  cuponesEmitidos = [];

  formularioFiltrosCupones.reset();

  filtroPremioCupones.replaceChildren(new Option("Todos", ""));

  resultadoListadoCupones.replaceChildren();

  document.getElementById("resumen-cupones").replaceChildren();

  cuponesMensaje.textContent = "";

  panelCupones.hidden = true;

  botonVerCupones.textContent = "Ver cupones emitidos";

  botonVerCupones.setAttribute("aria-expanded", "false");
}

botonVerCupones.addEventListener("click", () => {
  panelCupones.hidden = !panelCupones.hidden;

  botonVerCupones.textContent = panelCupones.hidden
    ? "Ver cupones emitidos"
    : "Ocultar cupones emitidos";

  botonVerCupones.setAttribute("aria-expanded", String(!panelCupones.hidden));

  if (!panelCupones.hidden) {
    cargarListadoCupones();
  }
});

formularioFiltrosCupones.addEventListener("submit", (event) => {
  event.preventDefault();
  cargarListadoCupones();
});

filtroPremioCupones.addEventListener("change", mostrarListadoCupones);

document
  .getElementById("limpiar-filtros-cupones")
  .addEventListener("click", () => {
    formularioFiltrosCupones.reset();
    cargarListadoCupones();
  });

recuperarSesionAdmin();
