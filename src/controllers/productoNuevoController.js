import { dataService } from '../services/dataService.js';

let listaTemporal = [];
let isNewProvMode = false; // Estado del toggle de proveedor

export const productoNuevoController = {
    
    init: async () => {
        console.log("🚀 Controlador Producto Nuevo INICIADO");
        listaTemporal = [];
        isNewProvMode = false;

        // 1. Cargar Listas
        await productoNuevoController.cargarListas();

        // 2. Configurar Eventos
        productoNuevoController.configurarEventos();

        // 3. Renderizar tabla inicial (vacía)
        productoNuevoController.renderizarTablaCola();
    },

    cargarListas: async () => {
        try {
            const [cats, provs] = await Promise.all([
                dataService.getAllCategorias(),
                dataService.getAllProveedores()
            ]);

            const selectCat = document.getElementById('select-categoria');
            const selectProv = document.getElementById('select-proveedor');

            if (selectCat) {
                selectCat.innerHTML = '<option value="">Selecciona Categoría...</option>';
                cats.forEach(c => selectCat.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);
            }

            if (selectProv) {
                selectProv.innerHTML = '<option value="">Selecciona Proveedor...</option>';
                provs.forEach(p => selectProv.innerHTML += `<option value="${p.id}">${p.nombre}</option>`);
            }
        } catch (error) {
            console.error("Error listas:", error);
        }
    },

    configurarEventos: () => {
        // Botón Cerrar/Volver
        const btnCerrar = document.getElementById('btn-cerrar-vista');
        if (btnCerrar) {
            btnCerrar.onclick = () => window.location.hash = '#almacen';
        }

        // Toggle Proveedor Nuevo/Existente
        const btnToggle = document.getElementById('btn-toggle-new-prov');
        if (btnToggle) {
            btnToggle.onclick = productoNuevoController.toggleProveedorMode;
        }

        // Botón Añadir a Lista
        const btnAnadir = document.getElementById('btn-anadir-a-tabla');
        if (btnAnadir) {
            btnAnadir.onclick = productoNuevoController.anadirACola;
        }

        // Botón Guardar Todo
        const btnRegistrar = document.getElementById('btn-registrar-productos');
        if (btnRegistrar) {
            btnRegistrar.onclick = productoNuevoController.registrarTodo;
        }

        // Exponer función de borrado al HTML
        window.borrarTemp = productoNuevoController.borrarDeCola;
    },

    toggleProveedorMode: () => {
        isNewProvMode = !isNewProvMode;
        const btn = document.getElementById('btn-toggle-new-prov');
        const select = document.getElementById('select-proveedor');
        const containerNew = document.getElementById('new-prov-container');

        if (isNewProvMode) {
            // Modo Nuevo
            btn.innerText = '📋 Ver Lista';
            btn.classList.replace('btn-primary', 'btn-secondary');
            select.style.display = 'none';
            containerNew.style.display = 'block';
            document.getElementById('new-prov-nombre').focus();
        } else {
            // Modo Lista
            btn.innerText = '➕ Nuevo';
            btn.classList.replace('btn-secondary', 'btn-primary');
            select.style.display = 'block';
            containerNew.style.display = 'none';
        }
    },

    anadirACola: async () => {
        // Recoger datos
        const nombre = document.getElementById('new-producto-nombre').value;
        const sku = document.getElementById('new-producto-sku').value;
        const precio = parseFloat(document.getElementById('new-producto-precio').value);
        const unidad = document.getElementById('new-producto-unidad').value;
        const stockMin = parseInt(document.getElementById('new-producto-stock-min').value);
        const catId = document.getElementById('select-categoria').value;
        
        // Validación básica
        if (!nombre || !sku || isNaN(precio) || !catId) {
            alert("Completa los campos obligatorios (*)");
            return;
        }

        // Lógica Proveedor (Nuevo o Existente)
        let provId = null;
        let provNombre = "---";

        if (isNewProvMode) {
            // Crear proveedor al vuelo
            const pNombre = document.getElementById('new-prov-nombre').value;
            if (!pNombre) { alert("Escribe el nombre del proveedor"); return; }

            const nuevoProv = {
                nombre: pNombre,
                email: document.getElementById('new-prov-email').value,
                telefono: document.getElementById('new-prov-telefono').value,
                direccion: document.getElementById('new-prov-direccion').value
            };

            const res = await dataService.createProveedor(nuevoProv);
            if (res.success) {
                provId = res.id;
                provNombre = pNombre;
                // Recargar lista y volver a modo select
                await productoNuevoController.cargarListas();
                document.getElementById('select-proveedor').value = provId;
                productoNuevoController.toggleProveedorMode();
            } else {
                alert("Error al crear proveedor");
                return;
            }
        } else {
            // Usar existente
            const selectP = document.getElementById('select-proveedor');
            provId = selectP.value;
            if (!provId) { alert("Selecciona un proveedor"); return; }
            provNombre = selectP.options[selectP.selectedIndex].text;
        }

        // Crear Objeto
        const item = {
            tempId: Date.now(),
            nombre, sku, precio, unidad, stock: 0, stockMin,
            categoriaId: parseInt(catId),
            proveedorId: parseInt(provId),
            provDisplay: provNombre
        };

        listaTemporal.push(item);
        productoNuevoController.renderizarTablaCola();
        
        // Limpiar inputs clave
        document.getElementById('new-producto-nombre').value = '';
        document.getElementById('new-producto-sku').value = '';
        document.getElementById('new-producto-precio').value = '';
        document.getElementById('new-producto-nombre').focus();
    },

    borrarDeCola: (id) => {
        listaTemporal = listaTemporal.filter(i => i.tempId !== id);
        productoNuevoController.renderizarTablaCola();
    },

    renderizarTablaCola: () => {
        const tbody = document.querySelector('#productos-temp-table tbody');
        const contador = document.getElementById('contador-productos-temp');
        const btnReg = document.getElementById('btn-registrar-productos');

        if (!tbody) return;
        tbody.innerHTML = '';

        if (listaTemporal.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="texto-centro" style="color:#999; padding:20px">Lista vacía</td></tr>';
            if(btnReg) btnReg.disabled = true;
            if(contador) contador.innerText = '0';
            return;
        }

        listaTemporal.forEach(item => {
            tbody.innerHTML += `
                <tr>
                    <td>${item.sku}</td>
                    <td><b>${item.nombre}</b></td>
                    <td>${item.precio.toFixed(2)}</td>
                    <td style="font-size:0.85rem">${item.provDisplay}</td>
                    <td class="texto-centro">
                        <button class="btn-reset" style="color:red; font-weight:bold;" onclick="borrarTemp(${item.tempId})">&times;</button>
                    </td>
                </tr>
            `;
        });

        if(contador) contador.innerText = listaTemporal.length;
        if(btnReg) btnReg.disabled = false;
    },

    registrarTodo: async () => {
        if (!confirm(`¿Guardar ${listaTemporal.length} productos?`)) return;

        let ok = 0;
        for (const item of listaTemporal) {
            const data = {
                nombre: item.nombre,
                sku: item.sku,
                precio: item.precio,
                stock: 0,
                stockMin: item.stockMin,
                unidadMedida: item.unidad,
                categoriaId: item.categoriaId,
                proveedorId: item.proveedorId
            };
            const res = await dataService.createProducto(data);
            if(res.success) ok++;
        }

        alert(`✅ Guardados: ${ok}`);
        window.location.hash = '#almacen';
    }
};