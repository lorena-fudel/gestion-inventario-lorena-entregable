import { dataService } from '../services/dataService.js';

// --- ESTADO LOCAL ---
let todosLosAlbaranes = [];
let albaranesEnriquecidos = []; // Albaranes con datos del proveedor pegados
let albaranesFiltrados = [];
let proveedores = [];
let pedidos = [];
let productos = []; 

let paginaActual = 1;
const ITEMS_POR_PAGINA = 10;

export const albaranesController = {
    
    init: async () => {
        console.log("🚀 Controlador de Albaranes INICIADO");

        try {
            // 1. CARGAR TODOS LOS DATOS NECESARIOS (Albaranes, Proveedores, Pedidos, Productos)
            // Necesitamos los pedidos para saber de qué proveedor es el albarán
            const [albs, provs, peds, prods] = await Promise.all([
                dataService.getAllAlbaranes(),
                dataService.getAllProveedores(),
                dataService.getAllPedidos(),
                dataService.getProductos()
            ]);

            todosLosAlbaranes = albs;
            proveedores = provs;
            pedidos = peds;
            productos = prods;

            // 2. ENRIQUECER ALBARANES (Cruzar datos)
            // Añadimos el proveedorId y nombreProveedor a cada albarán para facilitar el filtrado
            albaranesEnriquecidos = todosLosAlbaranes.map(alb => {
                const pedidoAsociado = pedidos.find(p => p.id == alb.pedidoId);
                const proveedorAsociado = pedidoAsociado 
                    ? proveedores.find(pr => pr.id == pedidoAsociado.proveedorId) 
                    : null;

                return {
                    ...alb,
                    proveedorId: proveedorAsociado ? proveedorAsociado.id : null,
                    proveedorNombre: proveedorAsociado ? proveedorAsociado.nombre : 'Desconocido'
                };
            });

            // Copia inicial para filtrar
            albaranesFiltrados = [...albaranesEnriquecidos];

        } catch (e) {
            console.error("Error cargando datos:", e);
        }

        // 3. Renderizar
        renderizarSelectProveedores();
        renderizarTabla(); 

        // 4. Eventos
        configurarFiltros();
        configurarModal();
    }
};

// --- RENDERIZADO TABLA (CON PAGINACIÓN) ---

function renderizarTabla() {
    const tbody = document.getElementById('tablaAlbaranesBody');
    const contenedorPaginacion = document.getElementById('paginacion-albaranes');
    
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!albaranesFiltrados || albaranesFiltrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="texto-centro">No se encontraron albaranes.</td></tr>';
        if(contenedorPaginacion) contenedorPaginacion.innerHTML = '';
        return;
    }

    // CÁLCULO DE PAGINACIÓN
    const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const fin = inicio + ITEMS_POR_PAGINA;
    const albaranesPagina = albaranesFiltrados.slice(inicio, fin);

    // Renderizar Filas
    albaranesPagina.forEach(alb => {
        const fecha = new Date(alb.fechaRecepcion).toLocaleDateString('es-ES');

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${alb.id}</strong></td>
            <td><span class="badge badge-pendiente">#${alb.pedidoId}</span></td>
            <td>${fecha}</td>
            <td>${alb.proveedorNombre}</td> <td style="font-size: 0.9em; color: #666; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${alb.observacionesGenerales || '-'}
            </td>
            <td class="texto-centro">
                <button class="btn-secondary btn-ver" data-id="${alb.id}">👁️ Ver</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    renderizarBotonesPaginacion();
}

function renderizarBotonesPaginacion() {
    const container = document.getElementById('paginacion-albaranes');
    if (!container) return;
    container.innerHTML = '';

    const totalPaginas = Math.ceil(albaranesFiltrados.length / ITEMS_POR_PAGINA);
    if (totalPaginas <= 1) return;

    // Anterior
    const btnPrev = document.createElement('button');
    btnPrev.className = 'btn-paginacion';
    btnPrev.innerText = '«';
    btnPrev.disabled = paginaActual === 1;
    btnPrev.onclick = () => { if(paginaActual > 1) { paginaActual--; renderizarTabla(); }};
    container.appendChild(btnPrev);

    // Números
    for (let i = 1; i <= totalPaginas; i++) {
        const btn = document.createElement('button');
        btn.className = `btn-paginacion ${i === paginaActual ? 'active' : ''}`;
        btn.innerText = i;
        btn.onclick = () => { paginaActual = i; renderizarTabla(); };
        container.appendChild(btn);
    }

    // Siguiente
    const btnNext = document.createElement('button');
    btnNext.className = 'btn-paginacion';
    btnNext.innerText = '»';
    btnNext.disabled = paginaActual === totalPaginas;
    btnNext.onclick = () => { if(paginaActual < totalPaginas) { paginaActual++; renderizarTabla(); }};
    container.appendChild(btnNext);
}

function renderizarSelectProveedores() {
    const select = document.getElementById('filtroProveedor');
    if (!select) return;
    select.innerHTML = '<option value="">Todos los proveedores</option>';
    proveedores.forEach(p => select.innerHTML += `<option value="${p.id}">${p.nombre}</option>`);
}

// --- LOGICA DEL MODAL ---

function configurarModal() {
    const modal = document.getElementById('modalOverlayAlb');
    const tbody = document.getElementById('tablaAlbaranesBody');
    const btnCerrarX = document.getElementById('btnCerrarX');
    const btnCerrarBtn = document.getElementById('btnCerrarModal');

    // Delegación de eventos para los botones dinámicos
    tbody.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-ver')) {
            const id = e.target.getAttribute('data-id');
            mostrarDetalle(id);
        }
    });

    const cerrar = () => { if(modal) modal.style.display = 'none'; };

    if (btnCerrarX) btnCerrarX.addEventListener('click', cerrar);
    if (btnCerrarBtn) btnCerrarBtn.addEventListener('click', cerrar);
    window.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
}

function mostrarDetalle(id) {
    const alb = albaranesEnriquecidos.find(a => a.id == id);
    if (!alb) return;

    // Rellenar cabecera
    document.getElementById('mId').textContent = alb.id;
    document.getElementById('mPedidoId').textContent = '#' + alb.pedidoId;
    document.getElementById('mFecha').value = new Date(alb.fechaRecepcion).toLocaleDateString('es-ES');
    document.getElementById('mProveedor').value = alb.proveedorNombre;
    document.getElementById('mNota').textContent = alb.observacionesGenerales || 'Sin notas';

    // Rellenar items
    const tbodyItems = document.getElementById('mTablaItemsBody');
    tbodyItems.innerHTML = '';
    
    let totalValorado = 0;

    if (alb.productos && alb.productos.length > 0) {
        alb.productos.forEach(item => {
            // Buscamos el producto en el catálogo para saber su nombre y precio actual si no viene en el item
            // Soporta item.productoId o item.id
            const pId = item.productoId || item.id;
            const prodCatalogo = productos.find(p => p.id == pId);
            const nombreProd = prodCatalogo ? prodCatalogo.nombre : 'ID: ' + pId;
            
            const precio = item.precio || (prodCatalogo ? prodCatalogo.precio : 0);
            const subtotal = precio * item.cantidad;
            totalValorado += subtotal;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${nombreProd}</td>
                <td class="texto-centro">${item.cantidad}</td>
                <td class="texto-derecha">${parseFloat(precio).toFixed(2)} €</td>
                <td class="texto-derecha"><strong>${parseFloat(subtotal).toFixed(2)} €</strong></td>
            `;
            tbodyItems.appendChild(tr);
        });
    } else {
        tbodyItems.innerHTML = '<tr><td colspan="4" class="texto-centro">Sin artículos</td></tr>';
    }

    document.getElementById('mTotalValorado').value = totalValorado.toFixed(2) + ' €';

    // Mostrar modal (usando estilo flex compatible con global.css)
    const modal = document.getElementById('modalOverlayAlb');
    modal.style.display = 'flex';
}

// --- FILTROS ---

function configurarFiltros() {
    const inputId = document.getElementById('filtroId');
    const selectProv = document.getElementById('filtroProveedor');
    const inputFecha = document.getElementById('filtroFecha');
    const btnLimpiar = document.getElementById('btnLimpiar');

    const filtrar = () => {
        const fId = inputId.value.toLowerCase();
        const fProv = selectProv.value; // ID del proveedor seleccionado
        const fFecha = inputFecha.value;

        albaranesFiltrados = albaranesEnriquecidos.filter(alb => {
            // 1. Filtro ID
            const matchId = alb.id.toString().toLowerCase().includes(fId);
            
            // 2. Filtro Proveedor (Ahora sí funciona porque enriquecimos los datos)
            const matchProv = fProv === "" || alb.proveedorId == fProv;
            
            // 3. Filtro Fecha
            const fechaAlb = alb.fechaRecepcion.split('T')[0];
            const matchFecha = fFecha === "" || fechaAlb === fFecha;
            
            return matchId && matchProv && matchFecha;
        });

        paginaActual = 1;
        renderizarTabla();
    };

    if(inputId) inputId.addEventListener('keyup', filtrar);
    if(selectProv) selectProv.addEventListener('change', filtrar); // Evento cambio de proveedor
    if(inputFecha) inputFecha.addEventListener('change', filtrar);

    if(btnLimpiar) btnLimpiar.addEventListener('click', () => {
        inputId.value = '';
        selectProv.value = '';
        inputFecha.value = '';
        albaranesFiltrados = [...albaranesEnriquecidos];
        paginaActual = 1;
        renderizarTabla();
    });
}