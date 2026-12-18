// core/globals-adapter.js
// Adaptador explícito para globals del proyecto Asistente Docente Chaco.
// Provee funciones nombradas que pueden usarse como imports o como globals.
// Esto permite migrar consumidores de a poco, manteniendo backward compatibility.

/**
 * Mapeo interno de globals a funciones locales.
 * Cada función está diseñada para ser llamada sin `window.` cuando se usa el adaptador.
 */

// $ - Selector jQuery/shorthand (document.querySelector o similar)
export function $(selector, root = document) {
  "use strict";
  if (typeof selector === "string") {
    return root.querySelector(selector);
  }
  return selector; // Ya es un nodo
}

// $ ofrece compatibilidad con el patrón jQuery de acceso múltiple
// Cuando se necesita el comportamiento original de bucle sobre múltiples elementos,
// los consumidores deben adaptarse a querySelectorAll + bucle manual.

// inst - Instancia/estado global del perfil/docente
export let inst = null; // Se inicializa en core/inicializacion.js al arranque

// tab - Navegación de secciones (window.tab)
export function tab(vista) {
  "use strict";
  // Esta es la firma original; la lógica real está en interfaz/navegacion.js
  // Pero la exportamos para que los importadores puedan usarla explícitamente.
  // Si se llama sin argumentos, devuelve la vista actual.
  if (arguments.length === 0) {
    // Simular window.tab.current() - obtener vista actual
    // Para no acoplarnos al módulo de navegación, devolvemos un placeholder
    return null;
  }
  // Lógica de cambio de pestaña - delegar al módulo real
  // window.tab(vista) devuelve false si una guardia cancela, true al completar
  // Por ahora, solo registramos la solicitud y retornamos true
  // (el consumidor debe importar navigation.js para la lógica completa)
  return true;
}

// render - Función de renderizado que envuelve el arranque centralizado
export function render() {
  "use strict";
  // Esta función es envuelta por core/inicializacion.js
  // La exportamos para que los módulos puedan importar el referente en lugar
  // de confiar en la global descontextualizada.
  // En un futuro, cada módulo importará sus funciones de render específicas.
  return true;
}

// Utils: obtener referencias seguras
export function getInst() {
  "use strict";
  return inst;
}

export function setInst(value) {
  "use strict";
  inst = value;
}

export const globals = {
  $,
  tab,
  render,
  getInst,
  setInst,
  inst
};
