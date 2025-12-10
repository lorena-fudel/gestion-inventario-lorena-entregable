import { dataService } from '../services/dataService.js';

// --- ESTADO LOCAL DEL CONTROLADOR ---
let todosLosProductos = [];   
let productosFiltrados = [];  
let paginaActual = 1;         
const ITEMS_POR_PAGINA = 10;  

export const inventarioController = {

    init: async () => {
        console.log("🚀 Controlador de Inventario INICIADO");

        // 1. Cargar datos iniciales
        await inventarioController.cargarDatos();

        // 2. Configurar Eventos (Buscador y Botones)
        inventarioController.configurarEventos();

        // 3. Exponer funciones globales para los botones de la tabla (Editar/Borrar)
        window.editarProducto = inventarioController.editarProducto;
        window.borrarProducto = inventarioController.borrarProducto;
    },

    cargarDatos: async () => {
        // Cargar Categorías para el select de filtro
        const categorias = await dataService.getAllCategorias();
        const selectCat = document.getElementById('filtro-producto-categoria');
        if (selectCat) {
            selectCat.innerHTML = '<option value="">Todas las Categorías</option>';
            categorias.forEach(cat => {
                selectCat.innerHTML += `<option value="${cat.id}">${cat.nombre}</option>`;
            });
        }

        // Cargar Productos
        todosLosProductos = await dataService.getProductos();
        productosFiltrados = [...todosLosProductos]; 
        
        inventarioController.renderizarTabla();
    },

    configurarEventos: () => {
        const inputBuscar = document.getElementById('filtro-producto-nombre');
        const selectCategoria = document.getElementById('filtro-producto-categoria');
        const btnFiltrar = document.getElementById('btn-filtrar-inventario');

        // Filtros
        if (inputBuscar) inputBuscar.addEventListener('input', inventarioController.aplicarFiltros);
        if (selectCategoria) selectCategoria.addEventListener('change', inventarioController.aplicarFiltros);
        if (btnFiltrar) btnFiltrar.addEventListener('click', inventarioController.aplicarFiltros);

        // --- BOTONES DE MODALES (Solución del error) ---
        
        // Botón "Nuevo Producto" -> Redirige a la vista dedicada
        const btnNuevo = document.getElementById('btn-abrir-modal-producto');
        if (btnNuevo) {
            btnNuevo.addEventListener('click', () => {
                window.location.hash = '#productoNuevo';
            });
        }

        // Botón "Nuevo Proveedor" -> Abre Modal (Buscamos el modal aquí mismo para evitar null)
        const btnProv = document.getElementById('btn-abrir-modal-proveedor');
        if (btnProv) {
            btnProv.addEventListener('click', () => {
                const modal = document.getElementById('proveedor-modal');
                if (modal) {
                    modal.style.display = 'flex';
                    document.getElementById('proveedor-form').reset();
                } else {
                    console.error("❌ Error: No se encuentra el modal 'proveedor-modal' en el HTML.");
                }
            });
        }
        
        // Cerrar modales (Genérico)
        document.querySelectorAll('.boton-cerrar, .btn-secondary, .close-button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Busca el modal padre más cercano y lo cierra
                const modal = e.target.closest('.modal-backdrop');
                if(modal) modal.style.display = 'none';
            });
        });

        // Formulario Guardar Producto (Si existiera en esta vista modal)
        const formProducto = document.getElementById('producto-form');
        if (formProducto) {
            formProducto.addEventListener('submit', inventarioController.guardarProductoEditado);
        }

        // Formulario Guardar Proveedor
        const formProveedor = document.getElementById('proveedor-form');
        if (formProveedor) {
            formProveedor.addEventListener('submit', async (e) => {
                e.preventDefault();
                const nuevoProv = {
                    nombre: document.getElementById('prov-nombre').value,
                    email: document.getElementById('prov-email').value,
                    telefono: document.getElementById('prov-telefono').value,
                    direccion: document.getElementById('prov-direccion').value
                };
                const res = await dataService.createProveedor(nuevoProv);
                if(res.success) {
                    alert("Proveedor guardado.");
                    document.getElementById('proveedor-modal').style.display = 'none';
                }
            });
        }
    },

    aplicarFiltros: () => {
        const inputNombre = document.getElementById('filtro-producto-nombre');
        const selectCat = document.getElementById('filtro-producto-categoria');
        
        // Seguridad: Si cambiamos de vista rápido, estos elementos pueden no existir
        if (!inputNombre || !selectCat) return;

        const texto = inputNombre.value.toLowerCase();
        const catId = selectCat.value;

        productosFiltrados = todosLosProductos.filter(prod => {
            const nombre = prod.nombre ? prod.nombre.toLowerCase() : '';
            const sku = prod.sku ? prod.sku.toLowerCase() : '';
            
            const coincideNombre = nombre.includes(texto) || sku.includes(texto);
            // Comparación laxa (==) para números y strings
            const coincideCat = catId === "" || prod.categoriaId == catId;
            
            return coincideNombre && coincideCat;
        });

        paginaActual = 1;
        inventarioController.renderizarTabla();
    },

    // --- LÓGICA DE TABLA Y PAGINACIÓN ---
    renderizarTabla: () => {
        const tbody = document.querySelector('#tabla-inventario tbody');
        const paginacion = document.getElementById('paginacion-container');
        
        if (!tbody) return;
        tbody.innerHTML = '';

        if (productosFiltrados.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="texto-centro" style="padding:20px;">No se encontraron productos.</td></tr>';
            if(paginacion) paginacion.innerHTML = '';
            return;
        }

        const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
        const fin = inicio + ITEMS_POR_PAGINA;
        const productosPagina = productosFiltrados.slice(inicio, fin);

        productosPagina.forEach(prod => {
            const stock = parseInt(prod.stock || 0);
            const min = parseInt(prod.stockMin || 0);
            let badgeClass = 'badge-recibido'; // Verde

            if (stock === 0) badgeClass = 'badge-cancelado'; // Rojo
            else if (stock <= min) badgeClass = 'badge-pendiente'; // Amarillo

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${prod.id}</td>
                <td><strong>${prod.nombre}</strong></td>
                <td>${prod.sku || prod.codigoBarras || '---'}</td>
                <td><span class="badge ${badgeClass}">${stock}</span></td>
                <td>${min}</td>
                <td>${parseFloat(prod.precio).toFixed(2)} €</td>
                <td>${prod.categoriaNombre || '-'}</td>
                <td>${prod.proveedorNombre || '-'}</td>
                <td class="texto-centro">
                    <button class="btn-secondary btn-sm" onclick="editarProducto(${prod.id})" title="Editar">✏️</button>
                    <button class="btn-secondary btn-sm" style="color:#d70015" onclick="borrarProducto(${prod.id}, '${prod.nombre}')" title="Borrar">🗑️</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        inventarioController.renderizarPaginacion();
    },

    renderizarPaginacion: () => {
        const container = document.getElementById('paginacion-container');
        if (!container) return;
        container.innerHTML = '';

        const totalPaginas = Math.ceil(productosFiltrados.length / ITEMS_POR_PAGINA);
        if (totalPaginas <= 1) return;

        const crearBoton = (texto, onClick, disabled = false, active = false) => {
            const btn = document.createElement('button');
            btn.className = `btn ${active ? 'btn-primary' : 'btn-secondary'}`;
            btn.style.margin = '0 2px';
            btn.style.padding = '5px 12px';
            btn.innerText = texto;
            btn.disabled = disabled;
            btn.onclick = onClick;
            return btn;
        };

        container.appendChild(crearBoton('«', () => { paginaActual--; inventarioController.renderizarTabla(); }, paginaActual === 1));

        // Mostrar máximo 5 botones de página para no saturar
        let startPage = Math.max(1, paginaActual - 2);
        let endPage = Math.min(totalPaginas, startPage + 4);
        
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (let i = startPage; i <= endPage; i++) {
            container.appendChild(crearBoton(i, () => { paginaActual = i; inventarioController.renderizarTabla(); }, false, i === paginaActual));
        }

        container.appendChild(crearBoton('»', () => { paginaActual++; inventarioController.renderizarTabla(); }, paginaActual === totalPaginas));
    },

    // --- ACCIONES GLOBALES (Editar / Borrar) ---

    editarProducto: async (id) => {
        // 1. Buscamos el modal AQUÍ y AHORA (Solución del error null)
        const modal = document.getElementById('producto-modal');
        if (!modal) {
            console.error("❌ Error: No se encuentra el modal 'producto-modal' en el HTML de Almacén.");
            return;
        }

        // 2. Buscar producto
        const prod = todosLosProductos.find(p => p.id == id);
        if (!prod) return;

        // 3. Cargar selects si están vacíos
        const selectCat = document.getElementById('producto-categoria');
        const selectProv = document.getElementById('producto-proveedor');
        
        if (selectCat && selectCat.children.length <= 1) {
            const cats = await dataService.getAllCategorias();
            selectCat.innerHTML = '<option value="">Selecciona...</option>';
            cats.forEach(c => selectCat.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);
        }
        if (selectProv && selectProv.children.length <= 1) {
            const provs = await dataService.getAllProveedores();
            selectProv.innerHTML = '<option value="">Selecciona...</option>';
            provs.forEach(p => selectProv.innerHTML += `<option value="${p.id}">${p.nombre}</option>`);
        }

        // 4. Rellenar Formulario
        document.getElementById('producto-id').value = prod.id;
        document.getElementById('producto-nombre').value = prod.nombre;
        document.getElementById('producto-sku').value = prod.sku || prod.codigoBarras;
        document.getElementById('producto-stock').value = prod.stock;
        document.getElementById('producto-stock-minimo').value = prod.stockMin || prod.stockMinimo;
        document.getElementById('producto-precio').value = prod.precio;
        document.getElementById('producto-unidad-medida').value = prod.unidadMedida;
        document.getElementById('producto-descripcion').value = prod.descripcion || '';
        
        if (selectCat) selectCat.value = prod.categoriaId;
        if (selectProv) selectProv.value = prod.proveedorId;

        document.getElementById('modal-title').innerText = `Editar Producto #${id}`;
        
        // 5. Mostrar Modal
        modal.style.display = 'flex';
    },

    guardarProductoEditado: async (e) => {
        e.preventDefault();
        const id = document.getElementById('producto-id').value;
        
        const data = {
            nombre: document.getElementById('producto-nombre').value,
            sku: document.getElementById('producto-sku').value,
            stock: document.getElementById('producto-stock').value,
            stockMin: document.getElementById('producto-stock-minimo').value,
            precio: document.getElementById('producto-precio').value,
            unidadMedida: document.getElementById('producto-unidad-medida').value,
            descripcion: document.getElementById('producto-descripcion').value,
            categoriaId: document.getElementById('producto-categoria').value,
            proveedorId: document.getElementById('producto-proveedor').value
        };

        let res;
        if (id) {
            res = await dataService.updateProducto(id, data);
        } else {
            // En teoría aquí solo editamos, crear nuevo va por la otra vista
            res = await dataService.createProducto(data);
        }

        if (res.success) {
            alert("Producto guardado correctamente.");
            document.getElementById('producto-modal').style.display = 'none';
            inventarioController.cargarDatos(); // Recargar tabla
        } else {
            alert("Error al guardar.");
        }
    },

    borrarProducto: async (id, nombre) => {
        if(confirm(`¿Estás seguro de eliminar "${nombre}"?`)) {
            const res = await dataService.deleteProducto(id);
            if(res.success) inventarioController.cargarDatos();
        }
    }
};