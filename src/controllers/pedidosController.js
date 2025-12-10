import { dataService } from '../services/dataService.js';

// --- ESTADO LOCAL ---
let todosLosPedidos = [];      // Copia maestra
let pedidosFiltrados = [];     // Lista actual (filtrada)
let todosLosProveedores = [];  // Para mapear nombres
let paginaActual = 1;
const ITEMS_POR_PAGINA = 10;

export const pedidosController = {
    
    init: async () => {
        console.log("🚀 Controlador de Pedidos INICIADO (Paginado)");

        try {
            // 1. Cargar datos
            const [pedidos, proveedores] = await Promise.all([
                dataService.getAllPedidos(),
                dataService.getAllProveedores()
            ]);

            todosLosPedidos = pedidos;
            todosLosProveedores = proveedores;
            
            // Al inicio, los filtrados son todos
            pedidosFiltrados = [...todosLosPedidos];

        } catch (error) {
            console.error("Error cargando datos:", error);
        }

        // 2. Renderizar inicial
        renderizarSelectProveedores();
        renderizarTabla(); // Ya no pasamos lista, usa la global

        // 3. Configurar eventos
        configurarFiltros();
        configurarModal();
    }
};

// --- RENDERIZADO TABLA (CON PAGINACIÓN) ---

function renderizarTabla() {
    const tbody = document.getElementById('tablaPedidosBody');
    const contenedorPaginacion = document.getElementById('paginacion-pedidos');
    
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!pedidosFiltrados || pedidosFiltrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay pedidos que coincidan.</td></tr>';
        if(contenedorPaginacion) contenedorPaginacion.innerHTML = '';
        return;
    }

    // --- CÁLCULO DE PAGINACIÓN ---
    const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const fin = inicio + ITEMS_POR_PAGINA;
    const pedidosPagina = pedidosFiltrados.slice(inicio, fin);

    // Renderizar filas
    pedidosPagina.forEach(pedido => {
        const prov = todosLosProveedores.find(p => p.id == pedido.proveedorId);
        const nombreProv = prov ? prov.nombre : 'Desconocido';
        const fecha = new Date(pedido.fechaCreacion).toLocaleDateString('es-ES');
        const total = parseFloat(pedido.total || 0).toFixed(2);

        let badgeClass = 'badge-pendiente'; 
        const estado = pedido.estado ? pedido.estado.toLowerCase() : 'pendiente';
        if (estado === 'recibido') badgeClass = 'badge-recibido';
        if (estado === 'cancelado') badgeClass = 'badge-cancelado';
        if (estado === 'parcial') badgeClass = 'badge-parcial';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${pedido.id}</strong></td>
            <td>${fecha}</td>
            <td>${nombreProv}</td>
            <td><span class="badge ${badgeClass}">${estado.toUpperCase()}</span></td>
            <td>${total} €</td>
            <td class="texto-centro">
                <button class="btn-secondary btn-ver" data-id="${pedido.id}">👁️ Ver</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    renderizarBotonesPaginacion();
}

function renderizarBotonesPaginacion() {
    const container = document.getElementById('paginacion-pedidos');
    if (!container) return;
    container.innerHTML = '';

    const totalPaginas = Math.ceil(pedidosFiltrados.length / ITEMS_POR_PAGINA);
    if (totalPaginas <= 1) return;

    // Botón Anterior
    const btnPrev = document.createElement('button');
    btnPrev.className = 'btn-paginacion'; // Usa estilo global
    btnPrev.innerText = '«';
    btnPrev.disabled = paginaActual === 1;
    btnPrev.onclick = () => {
        if (paginaActual > 1) { paginaActual--; renderizarTabla(); }
    };
    container.appendChild(btnPrev);

    // Números
    for (let i = 1; i <= totalPaginas; i++) {
        const btn = document.createElement('button');
        btn.className = `btn-paginacion ${i === paginaActual ? 'active' : ''}`;
        btn.innerText = i;
        btn.onclick = () => { paginaActual = i; renderizarTabla(); };
        container.appendChild(btn);
    }

    // Botón Siguiente
    const btnNext = document.createElement('button');
    btnNext.className = 'btn-paginacion';
    btnNext.innerText = '»';
    btnNext.disabled = paginaActual === totalPaginas;
    btnNext.onclick = () => {
        if (paginaActual < totalPaginas) { paginaActual++; renderizarTabla(); }
    };
    container.appendChild(btnNext);
}

function renderizarSelectProveedores() {
    const select = document.getElementById('filtroProveedor');
    if (!select) return;
    
    select.innerHTML = '<option value="">Todos los proveedores</option>';
    todosLosProveedores.forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.textContent = p.nombre;
        select.appendChild(option);
    });
}

// --- LÓGICA DEL MODAL ---

function configurarModal() {
    const modalOverlay = document.getElementById('modalOverlay');
    const btnCerrarX = document.getElementById('btnCerrarX');
    const btnCerrarBtn = document.getElementById('btnCerrarModal');
    const tbodyTabla = document.getElementById('tablaPedidosBody');

    // Delegación
    tbodyTabla.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-ver')) {
            const idSeleccionado = e.target.getAttribute('data-id');
            mostrarDetallePedido(idSeleccionado);
        }
    });

    const cerrarModal = () => { if(modalOverlay) modalOverlay.style.display = 'none'; };

    if (btnCerrarX) btnCerrarX.addEventListener('click', cerrarModal);
    if (btnCerrarBtn) btnCerrarBtn.addEventListener('click', cerrarModal);
    window.addEventListener('click', (e) => { if (e.target === modalOverlay) cerrarModal(); });
}

async function mostrarDetallePedido(id) {
    const pedidoCompleto = await dataService.getPedidoById(id);
    if (!pedidoCompleto) return;

    const proveedor = todosLosProveedores.find(p => p.id == pedidoCompleto.proveedorId);

    // Rellenar modal
    document.getElementById('mId').textContent = pedidoCompleto.id;
    document.getElementById('mFecha').value = new Date(pedidoCompleto.fechaCreacion).toLocaleDateString('es-ES');
    document.getElementById('mProveedor').value = proveedor ? proveedor.nombre : '---';
    document.getElementById('mTotal').value = parseFloat(pedidoCompleto.total).toFixed(2) + ' €';
    
    const contenedorEstado = document.getElementById('contenedor-estado');
    const estado = pedidoCompleto.estado ? pedidoCompleto.estado.toLowerCase() : 'pendiente';
    contenedorEstado.innerHTML = `<span class="badge badge-${estado}">${estado.toUpperCase()}</span>`;

    // Tabla Items
    const tbodyItems = document.getElementById('mTablaItemsBody');
    tbodyItems.innerHTML = '';

    if (pedidoCompleto.items && pedidoCompleto.items.length > 0) {
        pedidoCompleto.items.forEach(item => {
            const nombreProd = item.nombre || 'Producto';
            const precio = item.precio || item.precioUnitario || 0;
            const subtotal = item.cantidad * precio;

            tbodyItems.innerHTML += `
                <tr>
                    <td>${nombreProd}</td>
                    <td class="texto-centro">${item.cantidad}</td>
                    <td class="texto-derecha">${parseFloat(precio).toFixed(2)} €</td>
                    <td class="texto-derecha"><strong>${parseFloat(subtotal).toFixed(2)} €</strong></td>
                </tr>`;
        });
    } else {
        tbodyItems.innerHTML = '<tr><td colspan="4" class="texto-centro">Sin productos</td></tr>';
    }

    const modal = document.getElementById('modalOverlay');
    modal.style.display = 'flex';
}

// --- FILTROS ---

function configurarFiltros() {
    const inputId = document.getElementById('filtroId');
    const selectProv = document.getElementById('filtroProveedor');
    const inputFecha = document.getElementById('filtroFecha');
    const btnLimpiar = document.getElementById('btnLimpiar');

    const filtrar = () => {
        const busquedaId = inputId.value.toLowerCase();
        const busquedaProv = selectProv.value;
        const busquedaFecha = inputFecha.value;

        // Filtramos sobre la COPIA MAESTRA
        pedidosFiltrados = todosLosPedidos.filter(p => {
            const matchId = p.id.toString().toLowerCase().includes(busquedaId);
            const matchProv = busquedaProv === "" || p.proveedorId == busquedaProv;
            const fechaP = p.fechaCreacion.split('T')[0];
            const matchFecha = busquedaFecha === "" || fechaP === busquedaFecha;
            return matchId && matchProv && matchFecha;
        });

        // Al filtrar, volvemos a la página 1
        paginaActual = 1;
        renderizarTabla();
    };

    if(inputId) inputId.addEventListener('keyup', filtrar);
    if(selectProv) selectProv.addEventListener('change', filtrar);
    if(inputFecha) inputFecha.addEventListener('change', filtrar);

    if(btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            inputId.value = '';
            selectProv.value = '';
            inputFecha.value = '';
            // Reset total
            pedidosFiltrados = [...todosLosPedidos];
            paginaActual = 1;
            renderizarTabla();
        });
    }
}