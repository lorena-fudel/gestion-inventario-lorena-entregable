# 📦 Smart-Economato

> **Gestor de inventario inteligente con arquitectura de datos ligera e interfaz modular.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![JSON](https://img.shields.io/badge/Data-JSON-lightgrey?style=flat&logo=json&logoColor=black)

## 📄 Sobre el Proyecto

**Smart-Economato** es una aplicación web diseñada para la administración eficiente de stocks y almacenes. El proyecto se centra en ofrecer una experiencia de usuario fluida y visual, alejándose de las tablas de datos tradicionales para presentar la información logística de manera clara y accesible.

El sistema permite visualizar productos, controlar existencias y gestionar el flujo de inventario mediante una arquitectura basada en **archivos JSON**, lo que garantiza una implementación rápida y ligera sin necesidad de bases de datos complejas en esta fase (DEMO).

## 🎨 Diseño de Interfaz: Apple Bento Grid

La interfaz de usuario (UI) ha sido diseñada siguiendo la filosofía **"Bento Grid"** popularizada por Apple.

* **Organización Modular:** La información del inventario se distribuye en "cajas" o tarjetas de tamaños variables, creando una jerarquía visual clara.
* **Eficiencia Visual:** Las tarjetas más grandes destacan información crítica (alertas de stock, acceso principal), mientras que las celdas más pequeñas agrupan ítems secundarios.
* **Estética Industrial:** Se ha adaptado el estilo Bento con una paleta de colores acorde al logo del cliente (CIPF VIRGEN LA CANDELARIA - CFGS HOSTELERIA).

## 🛠️ Stack Tecnológico

El proyecto está construido con tecnologías web estándar, optimizadas para rendimiento y mantenibilidad:

* **HTML5:** Estructura semántica del contenido.
* **CSS3:**
    * Uso intensivo de **CSS Grid** para la maquetación estilo Bento.
    * Variables CSS para la gestión temática (Colores segun logo del cliente).
* **JavaScript (Vanilla JS):** Lógica del lado del cliente para la manipulación del DOM y la interactividad de la interfaz.
* **JSON (JavaScript Object Notation):**
    * Utilizado como estructura de datos principal para simular la base de datos del inventario.
    * Permite la carga dinámica de productos y la persistencia ligera de datos.

## 🚀 Funcionalidades Principales

1.  **Dashboard Interactivo:** Vista general del estado del almacén mediante tarjetas inteligentes.
2.  **Carga de Datos Dinámica:** Los productos se renderizan automáticamente leyendo archivos `.json`.
3.  **Responsive Design:** La cuadrícula Bento se adapta automáticamente (reorganizando las celdas) para funcionar en monitores de escritorio, tablets y móviles.
4.  **Login Visual:** Pantalla de acceso integrada con la estética de la marca.


Creado con cafeína, paciencia y un poco de ayuda de una IA muy simpática.

© 2024 Smart-Economato. Desarrollado con estándares web modernos. Lorena.