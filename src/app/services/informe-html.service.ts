
 // *****************************************************************************
// InformeHtmlService — prepara el documento independiente que imprimirá
// Puppeteer. Se mantiene separado de InformeService para que la comunicación
// HTTP y la plantilla del informe tengan responsabilidades distintas.
//
// Este servicio no muestra el HTML en una pantalla Angular. Devuelve un string
// con un documento completo porque el backend recibirá ese string y lo cargará
// en una página de Chromium antes de convertirlo en PDF.
// *****************************************************************************
import { Injectable } from '@angular/core';
import { Restaurante } from '../interface/restaurante';

// Estos datos describen los filtros que se mostrarán en la cabecera del PDF.
// La interfaz solo existe durante la comprobación de TypeScript: al ejecutar
// la aplicación no se crea ningún objeto adicional por haberla declarado.
export interface FiltrosInforme {
  busqueda: string;
  territorios: string[];
  localidades: string[];
}

@Injectable({ providedIn: 'root' })
export class InformeHtmlService {
  // El HTML incluye sus propios estilos porque Puppeteer no puede reutilizar
  // directamente los estilos SCSS encapsulados de Angular/Ionic. El método es
  // público porque InformeService lo utiliza como paso de su flujo de exportación.
  construirHTML(
    restaurantes: Restaurante[],
    imagenes: Record<string, string>,
    filtros: FiltrosInforme
  ): string {
    // TODO DONE - Construir un documento HTML autónomo que pueda cargar Puppeteer.
    // Cada restaurante se convierte en una fila de la tabla. El operador ?? ''
    // evita escribir "null" o "undefined" si un campo no tiene valor.
    // Aquí dibujaríamos el tr de cada restaurante, luego la mostraremos en el return
    const filas = restaurantes.map(r => `
      <tr>
        <td>${this.escaparHTML(r.documentName ?? '')}</td>
        <td>${this.escaparHTML(r.municipality ?? '')}</td>
        <td>${this.escaparHTML(r.territory ?? '')}</td>
        <td>${this.escaparHTML(r.restorationType ?? '')}</td>
        <td>${this.escaparHTML(r.michelinStar ?? '0')}</td>
        <td>${this.escaparHTML(r.repsolSun ?? '0')}</td>
        <td>${this.escaparHTML(r.address ?? '')}</td>
        <td>${this.escaparHTML(r.phone ?? '')}</td>
      </tr>
    `).join('');

    // TODO DONE - Definir los títulos y recorrer las imágenes Base64 para crear las
    // figuras que se mostrarán en la sección de gráficos.
    // Las claves coinciden con las imágenes generadas por Chart.js. Mantener
    // este contrato permite añadir gráficos sin pasar títulos por separado.
    // Los nombres coinciden con los nombres que hemos puesto en la variable configuraciones
    // del método obtenerImagenes, de esta manera sabemos qué título poner a cada gráfica
    const titulosGraficos: Record<string, string> = {
      // Título para bar chart vertical
      territorios: 'Restaurantes por territorio',

      // Título para line chart
      distinciones: 'Distinciones Michelin y Soles Repsol',

      // Título para bar chart horizontal
      tipos: 'Restaurantes por tipo de establecimiento',

      // Título para doughnut chart
      localidades: 'Restaurantes por localidad'
    };

    // TODO DONE 
    // Object.entries() recorre el mapa de imágenes y genera una figura por
    // cada gráfico, usando la cadena Base64 directamente como src.
    const graficos = Object.entries(imagenes)
      .map(([clave, src]) => `
        <figure class="grafico">
          <img src="${this.escaparHTML(src)}" alt="${titulosGraficos[clave] ?? 'Gráfica del informe'}" />
          <figcaption>${titulosGraficos[clave] ?? 'Gráfica del informe'}</figcaption>
        </figure>
      `)
      .join('');

    // TODO DONE -
    // Solo se muestran los filtros que tienen contenido; si no hay ninguno,
    // el PDF indica expresamente que contiene todos los restaurantes. El type
    // predicate del filter permite que TypeScript trate el resultado como
    // string[] y no como una mezcla de string y valores falsy.
    // Primero creamos un array con lo filtros aplicados para después crear resumenFiltros.
    const filtrosAplicados: string[] = [];

    if (filtros.busqueda?.trim()) {
      filtrosAplicados.push(`Búsqueda: ${this.escaparHTML(filtros.busqueda.trim())}`);
    }

    if (filtros.territorios?.length) {
      filtrosAplicados.push(`Territorios: ${this.escaparHTML(filtros.territorios.join(', '))}`);
    }

    if (filtros.localidades?.length) {
      filtrosAplicados.push(`Localidades: ${this.escaparHTML(filtros.localidades.join(', '))}`);
    }

    const resumenFiltros = filtrosAplicados.length
      ? filtrosAplicados.join(' | ')
      : 'Todos los restaurantes';

    // TODO DONE - Completar los estilos de impresión, portada, filtros, tabla y
    // sección de gráficos del documento PDF.
    // La plantilla es un template literal para poder insertar datos dinámicos
    // sin construir el documento mediante concatenaciones independientes.
    // El CSS se incluye aquí porque este HTML se renderizará fuera de Angular.
    return `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Informe de restaurantes</title>
        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #333;
            margin: 0;
            padding: 30px;
            font-size: 11px;
          }

          h1 {
            color: #245b45;
            font-size: 26px;
            margin-bottom: 8px;
          }

          h2 {
            color: #245b45;
            font-size: 18px;
            margin-top: 30px;
            margin-bottom: 15px;
          }

          .portada {
            border-bottom: 3px solid #245b45;
            padding-bottom: 18px;
            margin-bottom: 20px;
          }

          .fecha {
            color: #777;
            font-size: 12px;
          }

          .total {
            font-size: 15px;
            font-weight: bold;
            margin-top: 18px;
          }

          .filtros {
            background: #f1f5f2;
            border-left: 4px solid #245b45;
            padding: 12px;
            margin: 20px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            font-size: 9px;
          }

          thead {
            display: table-header-group;
          }

          th {
            background: #245b45;
            color: white;
            padding: 9px 6px;
            text-align: left;
          }

          td {
            border: 1px solid #ddd;
            padding: 7px 6px;
            overflow-wrap: anywhere;
          }

          tbody tr:nth-child(even) {
            background: #f5f7f5;
          }

          .seccion-graficos {
            page-break-before: always;
            break-before: page;
          }

          .contenedor-graficos {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
          }

          .grafico {
            border: 1px solid #ddd;
            padding: 12px;
            margin: 0;
            text-align: center;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .grafico img {
            display: block;
            width: 100%;
            max-height: 300px;
            object-fit: contain;
          }

          figcaption {
            font-weight: bold;
            color: #245b45;
            margin-top: 10px;
          }

          @media print {
            body {
              padding: 0;
            }

            .grafico {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <!-- TODO DONE - Añadir el contenido del PDF -->

        <header class="portada">
          <h1>Guía Euskadi</h1>
          <p class="fecha">
            Generado el ${new Date().toLocaleDateString('es-ES')}
          </p>
          <p class="total">
            ${restaurantes.length} restaurantes
          </p>
        </header>

        <section class="filtros">
          <strong>Filtros aplicados:</strong>
          <p>${resumenFiltros}</p>
        </section>

        <section>
          <h2>Listado de restaurantes</h2>

          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Localidad</th>
                <th>Territorio</th>
                <th>Tipo</th>
                <th>Michelin</th>
                <th>Repsol</th>
                <th>Dirección</th>
                <th>Teléfono</th>
              </tr>
            </thead>
            <tbody>
              ${filas}
            </tbody>
          </table>
        </section>

        <section class="seccion-graficos">
          <h2>Gráficos del informe</h2>
          <div class="contenedor-graficos">
            ${graficos}
          </div>
        </section>

      </body>
      </html>
    `;
  }

  // Evita que caracteres especiales de los datos rompan el HTML del informe.
  private escaparHTML(valor: string): string {
    return valor
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}