# MANTIS KeyGen - Sistema de Claves Dinámicas

![MANTIS KeyGen](https://img.shields.io/badge/MANTIS-KeyGen-blue?style=for-the-badge)
![Version](https://img.shields.io/badge/version-1.0.0-green?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-yellow?style=for-the-badge)

Un sistema avanzado de generación de códigos TOTP (Time-based One-Time Password) para autenticación segura de dispositivos con gestión de usuarios, dispositivos y historial completo.

## 📸 Capturas del Sistema

### Interfaz Principal
![Interfaz Principal del Sistema](./docs/images/main-interface.png)
*Vista principal del sistema MANTIS KeyGen mostrando el dashboard y opciones principales*

### Gestión de Dispositivos
![Gestión de Dispositivos](./docs/images/device-management.png)
*Panel de administración de dispositivos con mapa interactivo*

### Generación de Códigos
![Generación de Códigos](./docs/images/code-generation.png)
*Interfaz de generación de códigos TOTP normales y de emergencia*

### Mapa de Dispositivos
![Mapa Interactivo](./docs/images/device-map.png)
*Visualización geográfica de dispositivos en mapa interactivo*

## 🚀 Características Principales

### 🔐 **Autenticación y Usuarios**
- Sistema de roles jerárquico (MASTER, KEY_GENERATOR, DEVICE_MANAGER)
- Gestión completa de usuarios con permisos granulares
- Sesiones seguras con expiración automática (8 horas)
- Cambio de contraseñas y gestión de cuentas

### 🔑 **Generación de Códigos**
- **Códigos Normales**: Generación basada en tiempo actual
- **Códigos de Emergencia**: Usando números de referencia específicos
- **Validación de Códigos**: Verificación de códigos TOTP con ventana de tolerancia
- Algoritmo TOTP estándar con HMAC-SHA1

### 📱 **Gestión de Dispositivos**
- Registro y administración de dispositivos
- Información detallada: ubicación GPS, números de referencia, fechas de instalación
- Límites de uso configurable (100 solicitudes por dispositivo)
- Estados activo/inactivo para control de acceso

### 🗺️ **Visualización Geográfica**
- Mapa interactivo con OpenStreetMap
- Visualización de ubicaciones de dispositivos
- Selección de coordenadas mediante clic en mapa
- Vista general de red de dispositivos

### 📊 **Historial y Auditoría**
- Registro completo de todas las operaciones
- Filtros por dispositivo, fecha y tipo de operación
- Estadísticas de uso en tiempo real
- Trazabilidad completa de acciones

## 🛠️ Tecnologías Utilizadas

### **Frontend**
- **React 18** - Framework de interfaz de usuario
- **TypeScript** - Tipado estático para JavaScript
- **Tailwind CSS** - Framework de estilos utilitarios
- **Vite** - Herramienta de construcción y desarrollo
- **Lucide React** - Iconografía moderna

### **Mapas y Geolocalización**
- **Leaflet** - Biblioteca de mapas interactivos
- **React Leaflet** - Componentes React para Leaflet
- **OpenStreetMap** - Datos de mapas libres

### **Almacenamiento**
- **IndexedDB** - Base de datos del navegador
- **Patrón Singleton** - Gestión de instancias de base de datos

### **Criptografía**
- **Web Crypto API** - Criptografía nativa del navegador
- **HMAC-SHA1** - Para generación TOTP
- **SHA-256** - Para hash de contraseñas

## 💻 Requisitos del Sistema

### **Para Usuarios Finales (Sin conocimientos técnicos)**

#### **Requisitos Mínimos del Computador**
- **Sistema Operativo**: 
  - Windows 10 (64-bit) o superior ✅
  - macOS 10.14 Mojave o superior ✅
  - Ubuntu 18.04 LTS o superior ✅
- **Memoria RAM**: Mínimo 4 GB (recomendado 8 GB)
- **Espacio en Disco**: 200 MB libres para la instalación
- **Procesador**: Intel Core i3 o AMD equivalente (2.0 GHz o superior)
- **Conexión a Internet**: Solo para descarga inicial y mapas (opcional después)

#### **¿Qué NO necesitas instalar?**
- ❌ No necesitas instalar navegadores web específicos
- ❌ No necesitas instalar bases de datos
- ❌ No necesitas configurar servidores
- ❌ No necesitas conocimientos de programación
- ❌ No necesitas Node.js ni herramientas de desarrollo
- ❌ No se requiere conexión constante a internet

## 📥 Instalación para Usuarios Finales

### **Método Recomendado: Instalador Ejecutable (.exe)**

#### **Paso 1: Descargar el Instalador**
1. Ve a la sección de **Releases** del repositorio
2. Descarga el archivo `MANTIS-KeyGen-Setup-v1.0.0.exe` (Windows)
3. O descarga `MANTIS-KeyGen-v1.0.0.dmg` (macOS)
4. O descarga `MANTIS-KeyGen-v1.0.0.AppImage` (Linux)

![Descarga del Instalador](./docs/images/download-installer.png)
*Descarga del instalador desde la página de releases*

#### **Paso 2: Ejecutar el Instalador (Windows)**
1. **Haz doble clic** en el archivo `MANTIS-KeyGen-Setup-v1.0.0.exe`
2. Si aparece una advertencia de Windows Defender, haz clic en **"Más información"** y luego **"Ejecutar de todas formas"**
3. Sigue el asistente de instalación:
   - Acepta los términos de licencia
   - Selecciona la carpeta de instalación (por defecto: `C:\Program Files\MANTIS KeyGen`)
   - Elige si crear accesos directos en el escritorio y menú inicio
4. Haz clic en **"Instalar"** y espera a que termine el proceso
5. Al finalizar, haz clic en **"Finalizar"** para completar la instalación

![Proceso de Instalación Windows](./docs/images/windows-installation.png)
*Asistente de instalación en Windows*

#### **Paso 3: Ejecutar la Aplicación**
1. **Desde el escritorio**: Haz doble clic en el icono "MANTIS KeyGen"
2. **Desde el menú inicio**: Busca "MANTIS KeyGen" y haz clic
3. **Desde la carpeta de instalación**: Ve a `C:\Program Files\MANTIS KeyGen` y ejecuta `MANTIS KeyGen.exe`

![Icono de la Aplicación](./docs/images/app-icon.png)
*Icono de MANTIS KeyGen en el escritorio*

<!-- ### **Instalación en macOS**
1. Descarga el archivo `MANTIS-KeyGen-v1.0.0.dmg`
2. Haz doble clic en el archivo .dmg descargado
3. Arrastra la aplicación "MANTIS KeyGen" a la carpeta "Applications"
4. Abre Launchpad y busca "MANTIS KeyGen"
5. La primera vez, mantén presionado Ctrl y haz clic en la aplicación, luego selecciona "Abrir"

![Instalación macOS](./docs/images/macos-installation.png)
*Proceso de instalación en macOS*

### **Instalación en Linux (Ubuntu/Debian)**
1. Descarga el archivo `MANTIS-KeyGen-v1.0.0.AppImage`
2. Abre la terminal y navega a la carpeta de descarga
3. Haz el archivo ejecutable: `chmod +x MANTIS-KeyGen-v1.0.0.AppImage`
4. Ejecuta la aplicación: `./MANTIS-KeyGen-v1.0.0.AppImage`
5. Opcionalmente, mueve el archivo a `/opt/` para acceso global

![Instalación Linux](./docs/images/linux-installation.png)
*Instalación en sistemas Linux* -->

### **Verificación de la Instalación**
Después de la instalación exitosa, deberías ver:
- ✅ Icono de MANTIS KeyGen en el escritorio (si seleccionaste esta opción)
- ✅ Entrada en el menú inicio/aplicaciones
- ✅ La aplicación se abre sin errores
- ✅ Pantalla de configuración inicial visible

![Verificación de Instalación](./docs/images/installation-verification.png)
*Verificaci��n exitosa de la instalación*

## 📦 Instalación y Configuración (Para Desarrolladores)

### **Prerrequisitos Técnicos**
- Node.js 16+ 
- npm o yarn
- Navegador moderno con soporte para IndexedDB

### **Instalación**
```bash
# Clonar el repositorio
git clone <repository-url>
cd mantis-keygen

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

### **Construcción para Producción**
```bash
# Construir aplicación
npm run build

# Previsualizar construcción
npm run preview
```

## 🔧 Configuración Inicial

### **Primera Ejecución**
1. Al acceder por primera vez, el sistema detectará que no hay usuarios
2. Se mostrará la opción de crear el usuario MASTER inicial
3. Credenciales por defecto:
   - **Usuario**: `admin`
   - **Contraseña**: `admin123`
4. **¡IMPORTANTE!** Cambiar estas credenciales inmediatamente después del primer login

### **Configuración de Roles**
- **MASTER**: Acceso completo al sistema
- **KEY_GENERATOR**: Generación y validación de códigos
- **DEVICE_MANAGER**: Gestión de dispositivos y visualización

## 📖 Guía de Uso

### **Gestión de Dispositivos**
1. Acceder a "Gestión Dispositivos"
2. Hacer clic en "Add Device"
3. Completar información:
   - ID numérico único
   - Nombre descriptivo
   - Ubicación GPS (opcional, usando mapa)
   - Información adicional (número de poste, orden de trabajo, etc.)

### **Generación de Códigos Normales**
1. Seleccionar "Código Normal"
2. Ingresar ID del dispositivo
3. Hacer clic en "Generar Código"
4. El sistema mostrará códigos anterior, actual y siguiente

### **Códigos de Emergencia**
1. Seleccionar "Código Emergencia"
2. Ingresar ID del dispositivo
3. Proporcionar número de referencia
4. Generar código basado en timestamp reconstruido

### **Validación de Códigos**
1. Acceder a "Validar Código"
2. Ingresar ID del dispositivo y código a validar
3. El sistema verificará contra ventana de tiempo actual

## 🏗️ Arquitectura del Sistema

### **Estructura de Datos**

#### **Usuarios**
```typescript
interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: 'MASTER' | 'KEY_GENERATOR' | 'DEVICE_MANAGER';
  created_at: string;
  last_login: string;
  is_active: boolean;
  created_by?: number;
}
```

#### **Dispositivos**
```typescript
interface Device {
  device_id: number;
  name: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  pole_reference_number?: string;
  order_number?: string;
  installation_date?: string;
  maintenance_notes?: string;
  created_at: string;
  last_used: string;
  request_count: number;
  is_active: boolean;
  created_by: number;
}
```

#### **Solicitudes de Claves**
```typescript
interface KeyRequest {
  id: number;
  device_id: number;
  request_type: 'NORMAL' | 'EMERGENCY' | 'VALIDATION';
  timestamp: number;
  reference_number?: string;
  generated_code: string;
  success: boolean;
  created_at: string;
}
```

### **Algoritmo TOTP**
- **Paso de tiempo**: 1 hora (3600 segundos)
- **Dígitos**: 6
- **Algoritmo**: HMAC-SHA1
- **Ventana de validación**: ±1 paso de tiempo

## 🔒 Seguridad

### **Autenticación**
- Contraseñas hasheadas con SHA-256
- Sesiones con tokens únicos y expiración
- Validación de permisos por rol

### **Almacenamiento**
- Datos almacenados localmente en IndexedDB
- Sin transmisión de datos sensibles
- Aislamiento por dominio del navegador

### **Generación de Códigos**
- Secretos únicos por dispositivo
- Algoritmo TOTP estándar (RFC 6238)
- Ventana de tolerancia para sincronización

## 🧪 Herramientas de Desarrollo

### **Prueba de Conversión**
- Herramienta integrada para probar números de referencia
- Conversión bidireccional timestamp ↔ número de referencia
- Validación de integridad de datos

### **Scripts Disponibles**
```bash
npm run dev      # Servidor de desarrollo
npm run build    # Construcción para producción
npm run preview  # Previsualizar construcción
npm run lint     # Análisis de código
```

## 📊 Monitoreo y Estadísticas

### **Métricas Disponibles**
- Total de dispositivos registrados
- Dispositivos activos
- Solicitudes totales y diarias
- Uso por dispositivo

### **Límites del Sistema**
- **Solicitudes por dispositivo**: 100 (configurable)
- **Duración de sesión**: 8 horas
- **Ventana TOTP**: ±1 hora

## 🤝 Contribución

### **Estructura del Proyecto**
```
src/
├── components/          # Componentes React
├── types/              # Definiciones TypeScript
├── utils/              # Utilidades y lógica de negocio
├── App.tsx             # Componente principal
└── main.tsx            # Punto de entrada
```

### **Estándares de Código**
- TypeScript estricto
- ESLint para análisis de código
- Componentes funcionales con hooks
- Patrón de composición

## 📄 Licencia

Este proyecto está licenciado bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 🆘 Soporte

Para reportar problemas o solicitar características:
1. Crear un issue en el repositorio
2. Proporcionar información detallada del problema
3. Incluir pasos para reproducir el error

## 🔄 Changelog

### **v1.0.0** - Lanzamiento Inicial
- Sistema completo de autenticación
- Generación de códigos TOTP
- Gestión de dispositivos con mapas
- Historial y auditoría
- Interfaz de usuario completa

---

**MANTIS KeyGen** - Sistema de Claves Dinámicas para Autenticación Segura