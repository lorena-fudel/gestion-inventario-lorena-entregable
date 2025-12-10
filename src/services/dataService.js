const DB_FILE_PATH = 'assets/data/db.json';
const STORAGE_KEY = 'inventario_db_local'; // Clave donde se guardará todo en el navegador

// Simula un pequeño retraso de red para que parezca una API real (mejora la UX)
const delay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms));

// --- FUNCIONES AUXILIARES INTERNAS ---
const getDB = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
};

const saveDB = (data) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

export const dataService = {

    // =================================================
    // INICIALIZACIÓN (OBLIGATORIO LLAMAR AL INICIO)
    // =================================================
    initDB: async () => {
        // Verifica si ya existen datos en el navegador
        if (!localStorage.getItem(STORAGE_KEY)) {
            console.log("📥 Descargando datos iniciales del JSON...");
            try {
                const response = await fetch(DB_FILE_PATH);
                const data = await response.json();
                saveDB(data);
                console.log("✅ Base de datos local inicializada.");
                return data;
            } catch (error) {
                console.error("❌ Error cargando db.json:", error);
                // Estructura vacía de seguridad
                return { usuarios: [], productos: [], proveedores: [], pedidos: [], albaranes: [] };
            }
        } else {
            console.log("📂 Usando datos cacheados en LocalStorage.");
            return getDB();
        }
    },

    // =================================================
    // AUTENTICACIÓN
    // =================================================
    authenticateUser: async (username, password) => {
        await delay();
        const db = getDB();
        const user = db.usuarios.find(u => u.username === username && u.password === password);
        return user || null;
    },

    // =================================================
    // PRODUCTOS
    // =================================================
    
    // Alias y método principal
    getAllProductos: async () => dataService.getProductos(),
    getProductos: async () => {
        await delay();
        const db = getDB();
        // Simulamos el JOIN con Categoría y Proveedor
        return db.productos.map(p => {
            const cat = db.categorias?.find(c => c.id == p.categoriaId);
            const prov = db.proveedores?.find(pr => pr.id == p.proveedorId);
            return {
                ...p,
                categoriaNombre: cat ? cat.nombre : 'Sin categoría',
                proveedorNombre: prov ? prov.nombre : 'Sin proveedor'
            };
        });
    },

    getProductoById: async (id) => {
        await delay();
        const db = getDB();
        return db.productos.find(p => p.id == id) || null;
    },

    createProducto: async (nuevoProducto) => {
        await delay();
        const db = getDB();
        nuevoProducto.id = Date.now(); // Generar ID único numérico
        db.productos.push(nuevoProducto);
        saveDB(db);
        return { success: true, id: nuevoProducto.id };
    },

    updateProducto: async (id, data) => {
        await delay();
        const db = getDB();
        const index = db.productos.findIndex(p => p.id == id);
        if (index !== -1) {
            db.productos[index] = { ...db.productos[index], ...data };
            saveDB(db);
            return { success: true };
        }
        return { success: false, error: "Producto no encontrado" };
    },

    deleteProducto: async (id) => {
        await delay();
        const db = getDB();
        const initialLength = db.productos.length;
        db.productos = db.productos.filter(p => p.id != id);
        saveDB(db);
        return { success: db.productos.length < initialLength };
    },

    // =================================================
    // PROVEEDORES Y CATEGORÍAS
    // =================================================

    getAllProveedores: async () => dataService.getProveedores(),
    getProveedores: async () => {
        await delay();
        const db = getDB();
        return db.proveedores || [];
    },

    getAllCategorias: async () => {
        await delay();
        const db = getDB();
        return db.categorias || [];
    },

    createProveedor: async (nuevoProv) => {
        await delay();
        const db = getDB();
        nuevoProv.id = Date.now();
        db.proveedores.push(nuevoProv);
        saveDB(db);
        return { success: true, id: nuevoProv.id };
    },

    // =================================================
    // PEDIDOS (Lógica Compleja Replicada en JS)
    // =================================================

    getAllPedidos: async () => {
        await delay();
        const db = getDB();
        // Simular JOIN con Proveedores
        return db.pedidos.map(p => {
            const prov = db.proveedores.find(pr => pr.id == p.proveedorId);
            return {
                ...p,
                proveedorNombre: prov ? prov.nombre : 'Desconocido'
            };
        }).sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion)); // Ordenar por fecha desc
    },

    getPedidoById: async (id) => {
        await delay();
        const db = getDB();
        const pedido = db.pedidos.find(p => p.id == id);
        
        if (!pedido) return null;

        // Hidratar los items con nombres de productos (Simulando JOIN)
        const itemsEnriquecidos = pedido.items.map(item => {
            // Soportamos tanto 'productoId' como 'id' por compatibilidad
            const pId = item.productoId || item.id;
            const prod = db.productos.find(pr => pr.id == pId);
            return {
                ...item,
                productoId: pId,
                nombre: prod ? prod.nombre : 'Producto eliminado',
                unidadMedida: prod ? prod.unidadMedida : 'ud'
            };
        });

        // Retornamos una copia del pedido con los items enriquecidos
        return { ...pedido, items: itemsEnriquecidos };
    },

    createPedido: async (nuevoPedido) => {
        await delay();
        const db = getDB();
        
        const pedidoAGuardar = {
            id: Date.now(),
            proveedorId: nuevoPedido.proveedorId,
            // Guardamos el nombre aquí también por conveniencia, aunque no es normalizada
            proveedorNombre: nuevoPedido.proveedorNombre, 
            fechaCreacion: nuevoPedido.fechaCreacion,
            total: nuevoPedido.total,
            estado: 'pendiente', // Estado inicial obligatorio
            items: nuevoPedido.items.map(i => ({
                productoId: i.id || i.productoId,
                cantidad: i.cantidad,
                precio: i.precioUnitario || i.precio // Guardar precio histórico
            }))
        };

        db.pedidos.push(pedidoAGuardar);
        saveDB(db);
        return { success: true, id: pedidoAGuardar.id };
    },

    updatePedidoStatus: async (id, data) => {
        await delay();
        const db = getDB();
        const pedido = db.pedidos.find(p => p.id == id);
        
        if (pedido) {
            // data puede ser un string (solo estado) o un objeto
            const nuevoEstado = (typeof data === 'string') ? data : data.estado;
            pedido.estado = nuevoEstado;
            saveDB(db);
            return { success: true };
        }
        return { success: false, error: "Pedido no encontrado" };
    },

    // =================================================
    // ALBARANES Y STOCK (Gestión Automática)
    // =================================================

    getAllAlbaranes: async () => {
        await delay();
        const db = getDB();
        return db.albaranes.sort((a, b) => new Date(b.fechaRecepcion) - new Date(a.fechaRecepcion));
    },

    createAlbaran: async (nuevoAlbaran) => {
        await delay();
        const db = getDB();

        // 1. Crear el Albarán
        const albaranFinal = {
            id: Date.now(),
            ...nuevoAlbaran
        };
        db.albaranes.push(albaranFinal);

        // 2. ACTUALIZAR STOCK AUTOMÁTICAMENTE
        // (Esto antes lo hacía el PHP en un trigger o transacción)
        if (nuevoAlbaran.productos && Array.isArray(nuevoAlbaran.productos)) {
            nuevoAlbaran.productos.forEach(item => {
                const prodIndex = db.productos.findIndex(p => p.id == item.productoId);
                
                if (prodIndex !== -1) {
                    const stockActual = parseFloat(db.productos[prodIndex].stock) || 0;
                    const cantidadRecibida = parseFloat(item.cantidad);
                    
                    // Sumamos stock
                    db.productos[prodIndex].stock = stockActual + cantidadRecibida;
                }
            });
        }

        saveDB(db);
        return { success: true, id: albaranFinal.id };
    }
};

// Inicializar automáticamente al cargar el script
dataService.initDB();