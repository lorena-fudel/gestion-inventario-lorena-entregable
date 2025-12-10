import { dataService } from '../services/dataService.js';

// --- ESTADO LOCAL ---
let pedidosPendientes = [];
let listaProductosNuevoPedido = [];
let pedidosFiltrados = [];

// Paginación
let paginaActual = 1;
const ITEMS_POR_PAGINA = 10;

// Exponer funciones globales para botones HTML
window.recibirPedido = null; 
window.eliminarLineaPedido = null;

export const recepcionController = {
    
    init: async () => {
        console.log("🚀 Controlador de Recepción INICIADO");

        // Vincular funciones globales
        window.recibirPedido = recepcionController.showRecepcionForm;
        window.eliminarLineaPedido = recepcionController.eliminarLineaNuevoPedido;

        // Cargar datos
        await recepcionController.cargarTablaPrincipal();
        
        // Eventos
        recepcionController.configurarEventos();
    },

    cargarTablaPrincipal: async () => {
        try {
            const todos = await dataService.getAllPedidos();
            // Por defecto cargamos todo menos cancelados para tenerlos en memoria
            pedidosPendientes = todos.filter(p => p.estado !== 'cancelado');
            
            // Aplicar filtro inicial (solo pendientes/parciales por defecto visualmente)
            recepcionController.aplicarFiltrosRecepcion(); 
        } catch (error) {
            console.error("Error cargando tabla:", error);
        }
    },

    configurarEventos: () => {
        // --- Botones Superiores ---
        const btnNuevo = document.getElementById('btn-nuevo-pedido');
        const btnLimpiar = document.getElementById('btnLimpiarRecepcion');
        const selectFiltro = document.getElementById('filtroEstadoRecepcion');

        if (btnNuevo) btnNuevo.addEventListener('click', recepcionController.abrirModalNuevoPedido);
        if (btnLimpiar) btnLimpiar.addEventListener('click', () => {
            if(selectFiltro) selectFiltro.value = "";
            recepcionController.aplicarFiltrosRecepcion();
        });
        if (selectFiltro) selectFiltro.addEventListener('change', recepcionController.aplicarFiltrosRecepcion);

        // --- Modales (Cierre Genérico) ---
        const cerrarModales = () => {
            document.querySelectorAll('.modal-backdrop').forEach(m => m.style.display = 'none');
        };
        
        const idsCierre = ['close-albaran', 'btnCerrarModalPedido', 'btn-cancelar-pedido'];
        idsCierre.forEach(id => {
            const btn = document.getElementById(id);
            if(btn) btn.addEventListener('click', cerrarModales);
        });

        // --- Modal Nuevo Pedido ---
        const btnAgregarLinea = document.getElementById('btn-agregar-linea');
        if (btnAgregarLinea) btnAgregarLinea.addEventListener('click', recepcionController.agregarLineaNuevoPedido);

        // Botón Submit manual (sacado del form para control total)
        const btnGuardarPedido = document.getElementById('btn-guardar-pedido-submit');
        if (btnGuardarPedido) btnGuardarPedido.addEventListener('click', recepcionController.guardarNuevoPedidoBD);

        // --- Modal Albarán ---
        const btnGuardarAlb = document.getElementById('btnGuardarAlbaran');
        if (btnGuardarAlb) {
            // Clonar para eliminar listeners viejos
            const newBtn = btnGuardarAlb.cloneNode(true);
            btnGuardarAlb.parentNode.replaceChild(newBtn, btnGuardarAlb);
            newBtn.addEventListener('click', recepcionController.guardarAlbaran);
        }
    },

    // =================================================
    // RENDERIZADO Y PAGINACIÓN
    // =================================================

    aplicarFiltrosRecepcion: () => {
        const select = document.getElementById('filtroEstadoRecepcion');
        const estadoFiltro = select ? select.value : "";

        pedidosFiltrados = pedidosPendientes.filter(p => {
            const estado = (p.estado || '').toLowerCase();
            
            if (estadoFiltro === "") {
                // Por defecto mostrar Pendientes y Parciales (ocultar completados de la vista principal de trabajo)
                return estado === 'pendiente' || estado === 'parcial';
            } else if (estadoFiltro === "recibido") {
                return estado === 'recibido';
            } else {
                return estado === estadoFiltro;
            }
        });

        paginaActual = 1;
        recepcionController.renderizarTabla();
    },

    renderizarTabla: () => {
        const tbody = document.getElementById('tablaPedidosRecepcionBody');
        const paginacion = document.getElementById('paginacion-recepcion');
        if (!tbody) return;
        
        tbody.innerHTML = '';

        if (pedidosFiltrados.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="texto-centro">No hay pedidos pendientes.</td></tr>';
            if(paginacion) paginacion.innerHTML = '';
            return;
        }

        // Paginación
        const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
        const fin = inicio + ITEMS_POR_PAGINA;
        const listaPagina = pedidosFiltrados.slice(inicio, fin);

        listaPagina.forEach(p => {
            let badgeClass = 'badge-pendiente';
            const estado = (p.estado || 'pendiente').toLowerCase();
            if (estado === 'parcial') badgeClass = 'badge-parcial';
            if (estado === 'recibido') badgeClass = 'badge-recibido';

            tbody.innerHTML += `
                <tr>
                    <td><strong>#${p.id}</strong></td>
                    <td>${p.proveedorNombre || '---'}</td>
                    <td>${p.fechaCreacion || '---'}</td>
                    <td>${parseFloat(p.total || 0).toFixed(2)} €</td>
                    <td><span class="badge ${badgeClass}">${estado.toUpperCase()}</span></td>
                    <td class="texto-centro">
                        ${estado !== 'recibido' ? 
                            `<button class="btn-secondary" onclick="recibirPedido(${p.id})">📦 Recibir</button>` : 
                            '<span style="color:green">✔ Completo</span>'
                        }
                    </td>
                </tr>
            `;
        });

        recepcionController.renderizarBotonesPaginacion();
    },

    renderizarBotonesPaginacion: () => {
        const container = document.getElementById('paginacion-recepcion');
        if (!container) return;
        container.innerHTML = '';

        const totalPaginas = Math.ceil(pedidosFiltrados.length / ITEMS_POR_PAGINA);
        if (totalPaginas <= 1) return;

        // Botones Paginación
        const crearBtn = (text, onClick, disabled = false, active = false) => {
            const btn = document.createElement('button');
            btn.className = `btn-paginacion ${active ? 'active' : ''}`;
            btn.innerText = text;
            btn.disabled = disabled;
            btn.onclick = onClick;
            return btn;
        };

        container.appendChild(crearBtn('«', () => { paginaActual--; recepcionController.renderizarTabla(); }, paginaActual === 1));

        for (let i = 1; i <= totalPaginas; i++) {
            container.appendChild(crearBtn(i, () => { paginaActual = i; recepcionController.renderizarTabla(); }, false, i === paginaActual));
        }

        container.appendChild(crearBtn('»', () => { paginaActual++; recepcionController.renderizarTabla(); }, paginaActual === totalPaginas));
    },

    // =================================================
    // LÓGICA NUEVO PEDIDO
    // =================================================

    abrirModalNuevoPedido: async () => {
        document.getElementById('modalNuevoPedido').style.display = 'flex';
        document.getElementById('form-nuevo-pedido').reset();
        document.getElementById('np-fecha').valueAsDate = new Date();
        listaProductosNuevoPedido = [];
        recepcionController.renderizarTablaNuevoPedido();
        
        // Reset Selects
        const selectProd = document.getElementById('np-producto-select');
        selectProd.innerHTML = '<option>Seleccione proveedor...</option>';
        selectProd.disabled = true;

        await recepcionController.cargarProveedoresEnSelect();
    },

    cargarProveedoresEnSelect: async () => {
        const select = document.getElementById('np-proveedor');
        const provs = await dataService.getProveedores();
        select.innerHTML = '<option value="">Selecciona...</option>';
        provs.forEach(p => select.innerHTML += `<option value="${p.id}">${p.nombre}</option>`);

        // Clonar para limpiar eventos previos
        const newSelect = select.cloneNode(true);
        select.parentNode.replaceChild(newSelect, select);
        
        newSelect.addEventListener('change', (e) => {
            recepcionController.cargarProductosDelProveedor(e.target.value);
        });
    },

    cargarProductosDelProveedor: async (provId) => {
        const selectProd = document.getElementById('np-producto-select');
        const inputCosto = document.getElementById('np-costo');
        
        if(!provId) {
            selectProd.disabled = true; 
            return;
        }

        const prods = await dataService.getProductos();
        const filtrados = prods.filter(p => p.proveedorId == provId);
        
        selectProd.innerHTML = '<option value="">Buscar producto...</option>';
        selectProd.disabled = false;
        
        filtrados.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.text = p.nombre;
            opt.dataset.precio = p.precio;
            selectProd.appendChild(opt);
        });

        selectProd.onchange = () => {
            const opt = selectProd.options[selectProd.selectedIndex];
            if(opt.dataset.precio) inputCosto.value = opt.dataset.precio;
        };
    },

    agregarLineaNuevoPedido: () => {
        const select = document.getElementById('np-producto-select');
        const cant = document.getElementById('np-cantidad');
        const costo = document.getElementById('np-costo');

        if(!select.value || cant.value <= 0) { alert("Datos inválidos"); return; }

        listaProductosNuevoPedido.push({
            productoId: parseInt(select.value),
            nombre: select.options[select.selectedIndex].text,
            cantidad: parseInt(cant.value),
            precio: parseFloat(costo.value),
            subtotal: parseInt(cant.value) * parseFloat(costo.value)
        });

        recepcionController.renderizarTablaNuevoPedido();
        // Reset inputs linea
        cant.value = 1; 
        select.value = "";
    },

    eliminarLineaNuevoPedido: (idx) => {
        listaProductosNuevoPedido.splice(idx, 1);
        recepcionController.renderizarTablaNuevoPedido();
    },

    renderizarTablaNuevoPedido: () => {
        const tbody = document.getElementById('np-tabla-body');
        const totalSpan = document.getElementById('np-total-final');
        tbody.innerHTML = '';
        
        if(listaProductosNuevoPedido.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="texto-centro">Vacío</td></tr>';
            totalSpan.innerText = '0.00 €';
            return;
        }

        let total = 0;
        listaProductosNuevoPedido.forEach((item, idx) => {
            total += item.subtotal;
            tbody.innerHTML += `
                <tr>
                    <td>${item.nombre}</td>
                    <td class="texto-centro">${item.cantidad}</td>
                    <td class="texto-derecha">${item.precio.toFixed(2)}</td>
                    <td class="texto-derecha">${item.subtotal.toFixed(2)}</td>
                    <td class="texto-centro"><button class="btn-reset" style="color:red" onclick="eliminarLineaPedido(${idx})">🗑</button></td>
                </tr>`;
        });
        totalSpan.innerText = total.toFixed(2) + ' €';
    },

    guardarNuevoPedidoBD: async () => {
        const provSelect = document.getElementById('np-proveedor');
        if(!provSelect.value || listaProductosNuevoPedido.length === 0) {
            alert("Faltan datos"); return;
        }

        const nuevoPedido = {
            proveedorId: parseInt(provSelect.value),
            proveedorNombre: provSelect.options[provSelect.selectedIndex].text,
            fechaCreacion: document.getElementById('np-fecha').value,
            total: parseFloat(document.getElementById('np-total-final').innerText),
            items: listaProductosNuevoPedido
        };

        const res = await dataService.createPedido(nuevoPedido);
        if(res.success) {
            alert("Pedido creado ✅");
            document.getElementById('modalNuevoPedido').style.display = 'none';
            recepcionController.cargarTablaPrincipal();
        } else {
            alert("Error al guardar");
        }
    },

    // =================================================
    // LÓGICA ALBARÁN (RECEPCIÓN)
    // =================================================

    // ... dentro de recepcionController ...

    showRecepcionForm: async (pedidoId) => {
        const pedido = await dataService.getPedidoById(pedidoId);
        if(!pedido) return;

        document.getElementById('pedido-id-albaran').innerText = `Recepción Pedido #${pedidoId}`;
        document.getElementById('albaran-pedido-id').value = pedidoId;
        document.getElementById('albaran-fecha').valueAsDate = new Date();
        
        // Tabla Items
        const tbody = document.getElementById('albaranProductosBody');
        tbody.innerHTML = '';
        
        // 1. RENDERIZAR FILAS
        pedido.items.forEach(item => {
            const subtotal = item.cantidad * item.precio;
            // Usamos item.productoId o item.id para asegurar
            const pId = item.productoId || item.id;

            tbody.innerHTML += `
                <tr data-id="${pId}" data-precio="${item.precio}" data-nombre="${item.nombre}">
                    <td class="texto-centro">
                        <input type="checkbox" class="check-recibido" checked>
                    </td>
                    <td>${item.nombre}</td>
                    <td class="texto-centro">${item.cantidad}</td>
                    <td class="texto-derecha">${parseFloat(item.precio).toFixed(2)} €</td>
                    <td>
                        <input type="number" class="input-cant-recibida" value="${item.cantidad}" max="${item.cantidad}" min="0" style="width:60px; text-align: center;">
                    </td>
                    <td class="texto-derecha col-subtotal">${subtotal.toFixed(2)} €</td>
                    <td><input type="text" class="input-nota" placeholder="..."></td>
                </tr>`;
        });

        // 2. LÓGICA DE RECALCULO AUTOMÁTICO
        const recalcularTotal = () => {
            let nuevoTotal = 0;
            const filas = tbody.querySelectorAll('tr');

            filas.forEach(tr => {
                const check = tr.querySelector('.check-recibido');
                const inputCant = tr.querySelector('.input-cant-recibida');
                const colSubtotal = tr.querySelector('.col-subtotal'); // Para actualizar visualmente la fila
                
                const precio = parseFloat(tr.dataset.precio);
                const cantidad = parseFloat(inputCant.value) || 0;

                if (check.checked) {
                    // Si está marcado: Sumamos al total y habilitamos el input
                    const subtotalFila = cantidad * precio;
                    nuevoTotal += subtotalFila;
                    
                    inputCant.disabled = false;
                    tr.style.opacity = "1"; 
                    colSubtotal.innerText = subtotalFila.toFixed(2) + ' €';
                } else {
                    // Si NO está marcado: Deshabilitamos y no sumamos
                    inputCant.disabled = true;
                    tr.style.opacity = "0.5"; // Efecto visual "apagado"
                    colSubtotal.innerText = "0.00 €";
                }
            });

            // Actualizar el Total General en el footer del modal
            document.getElementById('albaran-total-monto').innerText = nuevoTotal.toFixed(2) + ' €';
        };

        // 3. ASIGNAR EVENTOS (LISTENERS)
        // Escuchar cambios en los checkboxes
        tbody.querySelectorAll('.check-recibido').forEach(check => {
            check.addEventListener('change', recalcularTotal);
        });

        // Escuchar cambios en los inputs de cantidad (por si cambian de 10 a 5, que baje el precio)
        tbody.querySelectorAll('.input-cant-recibida').forEach(input => {
            input.addEventListener('input', recalcularTotal);
        });

        // Calcular el total inicial al abrir
        recalcularTotal();

        document.getElementById('albaranModal').style.display = 'flex';
    },

    guardarAlbaran: async () => {
        const pedidoId = document.getElementById('albaran-pedido-id').value;
        const filas = document.querySelectorAll('#albaranProductosBody tr');
        const productosRecibidos = [];

        filas.forEach(tr => {
            const check = tr.querySelector('.check-recibido');
            if(check.checked) {
                const cant = parseInt(tr.querySelector('.input-cant-recibida').value);
                if(cant > 0) {
                    productosRecibidos.push({
                        productoId: parseInt(tr.dataset.id),
                        cantidad: cant,
                        precio: parseFloat(tr.dataset.precio),
                        observaciones: tr.querySelector('.input-nota').value
                    });
                }
            }
        });

        if(productosRecibidos.length === 0) { alert("Nada seleccionado"); return; }

        const albaran = {
            pedidoId: parseInt(pedidoId),
            fechaRecepcion: document.getElementById('albaran-fecha').value,
            observacionesGenerales: document.getElementById('albaran-observaciones').value,
            productos: productosRecibidos
        };

        const res = await dataService.createAlbaran(albaran);
        if(res.success) {
            // Lógica simple de estado: Si recibo algo, lo marco como Recibido o Parcial
            // (Para demo simple marcamos recibido si todo ok)
            await dataService.updatePedidoStatus(pedidoId, 'recibido');
            alert("Albarán creado y stock actualizado ✅");
            document.getElementById('albaranModal').style.display = 'none';
            recepcionController.cargarTablaPrincipal();
        } else {
            alert("Error al guardar albarán");
        }
    }
};