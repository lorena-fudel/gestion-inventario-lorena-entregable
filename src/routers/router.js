import { loadView } from '../views/viewLoader.js';

// Importar controladores
import { authenticateUser } from '../controllers/authController.js';
import { inventarioController } from '../controllers/inventarioController.js';
import { productoNuevoController } from '../controllers/productoNuevoController.js';
import { pedidosController } from '../controllers/pedidosController.js'; 
import { albaranesController } from '../controllers/albaranesController.js';    
import { recepcionController } from '../controllers/recepcionController.js';
import { inicioController } from '../controllers/inicioController.js';

const routes = {
    '': { view: 'landing', controller: null },
    '#login': { view: 'login', controller: authenticateUser },
    '#inicio': { view: 'inicio', controller: inicioController },
    '#almacen': { view: 'almacen', controller: inventarioController },
    '#productoNuevo': { view: 'productoNuevo', controller: productoNuevoController },
    '#pedidos': { view: 'pedidos', controller: pedidosController }, 
    '#albaranes': { view: 'albaranes', controller: albaranesController },
    '#recepcion': { view: 'recepcionPedidos', controller: recepcionController },
};

export const router = async () => {
    const path = window.location.hash;
    const routeInfo = routes[path] || routes[''];

    // 1. Manejo del Landing
    if (path === '') {
        await loadView('landing');
        const nav = document.getElementById('main-nav');
        if (nav) nav.style.display = 'none'; // Ocultar nav en landing
        bindLandingEvents();
        return;
    }

    // 2. Protección de rutas (Si no hay usuario, manda al login)
    const user = localStorage.getItem('user');
    if (!user && path !== '#login') {
        window.location.hash = '#login';
        return;
    }

    // 3. Cargar Vista
    await loadView(routeInfo.view);

    // 4. ACTUALIZAR BARRA DE NAVEGACIÓN
    updateNav(path);

    // 5. EJECUTAR CONTROLADOR
    if (routeInfo.controller) {
        if (typeof routeInfo.controller.init === 'function') {
            await routeInfo.controller.init();
        } 
        else if (typeof routeInfo.controller === 'function') {
            routeInfo.controller();
        }
    }
};

// --- FUNCIONES AUXILIARES ---

function updateNav(currentPath) {
    const nav = document.getElementById('main-nav');
    const user = localStorage.getItem('user');
    
    // 1. Visibilidad del Nav
    if (nav) {
        if (user && currentPath !== '#login') {
            nav.style.display = 'block';
        } else {
            nav.style.display = 'none';
        }

        // 2. Clase Active en enlaces
        const links = nav.querySelectorAll('a');
        links.forEach(link => {
            if (link.getAttribute('href') === currentPath) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
            
            // Cerrar menú al hacer clic (Móvil)
            link.addEventListener('click', () => {
                const lista = document.getElementById('nav-list');
                if (lista) lista.classList.remove('show');
            });
        });
    }

    // Lógica Botón Hamburguesa
    const btnHamburguesa = document.getElementById('mobile-menu-btn');
    const listaMenu = document.getElementById('nav-list');

    if (btnHamburguesa && listaMenu) {
        btnHamburguesa.onclick = () => {
            listaMenu.classList.toggle('show'); 
        };
    }

    // Lógica Cerrar Sesión
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.onclick = (e) => {
            e.preventDefault();
            logout();
        };
    }
}

function logout() {
    if(confirm('¿Seguro que quieres cerrar sesión?')) {
        localStorage.removeItem('user');
        window.location.hash = '';
    }
}

export const bindLandingEvents = () => {
    const btnAcceder = document.getElementById('btn-show-login');
    if (btnAcceder) {
        btnAcceder.addEventListener('click', () => {
            window.location.hash = '#login';
        });
    }
};

// --- NUEVA FUNCIÓN: EFECTO SCROLL HEADER (GLASSMORPHISM) ---
function initHeaderScrollEffect() {
    const header = document.querySelector('header');
    
    // Verificamos si existe el header para evitar errores
    if (!header) return;

    window.addEventListener('scroll', () => {
        // Si bajamos más de 50px, activamos el modo oscuro/glass
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// ==========================================
// 🚀 INICIALIZACIÓN DE LA APP
// ==========================================

window.addEventListener('load', () => {
    router();
    initHeaderScrollEffect(); // <--- AQUÍ INICIALIZAMOS EL EFECTO SCROLL
});

window.addEventListener('hashchange', router);