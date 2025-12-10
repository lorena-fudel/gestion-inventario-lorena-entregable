export const inicioController = {
    init: () => {
        console.log("🚀 Controlador de Inicio cargado");
        
        // 1. Recuperar el usuario del LocalStorage
        const userJson = localStorage.getItem('user');
        
        if (userJson) {
            try {
                const user = JSON.parse(userJson);
                
                // 2. Buscar el elemento HTML
                const nameElement = document.getElementById('user-name-display');
                
                // 3. Inyectar el nombre (o el username si no tiene nombre)
                if (nameElement) {
                    // Usamos user.nombre (ej: "Lorena Admin") o user.username (ej: "admin")
                    nameElement.textContent = user.nombre || user.username;
                }
            } catch (e) {
                console.error("Error al leer datos del usuario", e);
            }
        }
    }
};