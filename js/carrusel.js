
const track = document.querySelector(".carrusel-track");
const miniaturas = document.querySelectorAll(".miniatura");
const botonAnterior = document.querySelector(".anterior");
const botonSiguiente = document.querySelector(".siguiente");

const imagenes = Array.from(track.querySelectorAll("img"));
const totalImagenes = imagenes.length;

let imagenActual = 1;
let intervaloCarrusel;
let animando = false;

if (totalImagenes > 1) {

    // Clonamos la primera y la última imagen
    const primeraImagen = imagenes[0].cloneNode(true);
    const ultimaImagen = imagenes[totalImagenes - 1].cloneNode(true);

    track.appendChild(primeraImagen);
    track.insertBefore(ultimaImagen, imagenes[0]);

    // Posicionamos el carrusel en la primera imagen real
    track.style.transition = "none";
    track.style.transform = "translateX(-100%)";

    // Actualiza la miniatura activa
    function actualizarMiniaturas() {
        const indiceReal =
            (imagenActual - 1 + totalImagenes) % totalImagenes;

        miniaturas.forEach((miniatura, i) => {
            miniatura.classList.toggle("activa", i === indiceReal);
        });
    }

    // Desliza hacia una imagen
    function mostrarImagen(indice) {
        if (animando) return;

        animando = true;
        imagenActual = indice;

        track.style.transition = "transform 0.5s ease-in-out";
        track.style.transform =
            `translateX(-${imagenActual * 100}%)`;

        actualizarMiniaturas();
    }

    // Corrige la posición al llegar a una imagen clonada
    track.addEventListener("transitionend", (evento) => {
        if (evento.propertyName !== "transform") return;

        if (imagenActual === totalImagenes + 1) {
            imagenActual = 1;

            track.style.transition = "none";
            track.style.transform = "translateX(-100%)";
        }

        if (imagenActual === 0) {
            imagenActual = totalImagenes;

            track.style.transition = "none";
            track.style.transform =
                `translateX(-${totalImagenes * 100}%)`;
        }

        animando = false;
    });

    // Inicia el cambio automático cada 4 segundos
    function iniciarCarrusel() {
        intervaloCarrusel = setInterval(() => {
            mostrarImagen(imagenActual + 1);
        }, 4000);
    }

    // Reinicia el contador después de una interacción
    function reiniciarCarrusel() {
        clearInterval(intervaloCarrusel);
        iniciarCarrusel();
    }

    // Flecha siguiente
    botonSiguiente.addEventListener("click", () => {
        mostrarImagen(imagenActual + 1);
        reiniciarCarrusel();
    });

    // Flecha anterior
    botonAnterior.addEventListener("click", () => {
        mostrarImagen(imagenActual - 1);
        reiniciarCarrusel();
    });

    // Clic en miniaturas
    miniaturas.forEach((miniatura, indice) => {
        miniatura.addEventListener("click", () => {

            if (animando) return;

            mostrarImagen(indice + 1);
            reiniciarCarrusel();
        });
    });

    actualizarMiniaturas();
    iniciarCarrusel();
}
