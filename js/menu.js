const toggleMenu = document.querySelector("#toggle-menu");
const enlacesMenu = document.querySelectorAll(".navbar-list a");

enlacesMenu.forEach(enlace => {
    enlace.addEventListener("click", () => {
        toggleMenu.checked = false;
    });
});