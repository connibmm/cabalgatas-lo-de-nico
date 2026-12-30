/* ========================================
   CARGA DEL HTML DE LA RULETA
======================================== */

async function cargarRuleta() {
  try {
    const ruta = new URL("../ruleta.html", import.meta.url);

    const respuesta = await fetch(ruta);

    if (!respuesta.ok) {
      throw new Error("No se pudo cargar el HTML de la ruleta.");
    }

    const html = await respuesta.text();

    document.body.insertAdjacentHTML("beforeend", html);

    await import("./ruleta.js");
  } catch (error) {
    console.error("Error al cargar la ruleta:", error);
  }
}

cargarRuleta();
