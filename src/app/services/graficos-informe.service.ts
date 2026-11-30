
import { Injectable } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { Restaurante } from '../interface/restaurante';

// Chart.js carga los tipos de gráficos y sus elementos de forma modular. Este
// registro debe ejecutarse antes de crear cualquier instancia de Chart; hacerlo
// aquí permite que todas las configuraciones del servicio tengan disponibles
// barras, líneas, leyendas, títulos y gráficos de tipo donut.
Chart.register(...registerables);

@Injectable({ providedIn: 'root' })
export class GraficosInformeService {
  // Paleta compartida por las gráficas de barras y donut. El operador módulo
  // (%) permite reutilizar los colores cuando hay más categorías que colores
  // definidos, evitando que una categoría se quede sin color.
  private readonly colors = ['#3880ff', '#2dd36f', '#eb445a', '#ffc409', '#5260ff', '#0cd1e8', '#f7a34b', '#a855f7', '#10dc60', '#92949c'];

  /**
   * Genera las imágenes solo durante la exportación.
   *
   * El tipo Record<string, string> significa que el resultado es un objeto
   * cuyas claves identifican cada gráfico y cuyos valores son sus imágenes
   * Base64. Por ejemplo: { territorios: 'data:image/png;base64,...' }.
   * Los nombres de las claves deben coincidir con los que espera
   * InformeHtmlService al elegir los títulos del PDF.
   */
  obtenerImagenes(restaurantes: Restaurante[]): Record<string, string> {
    // Preparar una configuración Chart.js para cada gráfico y asociarla a una clave identificativa.
    const configuraciones: Record<string, ChartConfiguration> = {
      territorios: this.configuracionTerritorios(restaurantes),
      distinciones: this.configuracionDistinciones(restaurantes),
      tipos: this.configuracionTipos(restaurantes),
      localidades: this.configuracionLocalidades(restaurantes)
    };

    const imagenes: Record<string, string> = {};

    // No añadimos los canvas al DOM porque solo necesitamos su contenido
    // rasterizado (convertir un gráfico en una imagen formada por pixeles).
    // Les damos un tamaño fijo para que todas las imágenes tengan
    // una resolución previsible en el PDF. Las opciones responsive y animation
    // están desactivadas para que la captura sea inmediata y reproducible.
    for (const [clave, configuracion] of Object.entries(configuraciones)) {
      // Crear un canvas temporal con un tamaño fijo para que el PDF sea consistente.
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 500;

      // Chart.js puede trabajar directamente con el elemento canvas creado por
      // el navegador. No es necesario mostrarlo en pantalla al usuario.
      const chart = new Chart(canvas, configuracion);

      try {
        // Convertir el canvas a una imagen Base64 y guardarla con su clave.
        // toBase64Image() transforma el canvas en una URL de datos PNG.
        imagenes[clave] = chart.toBase64Image();
      } finally {
        // Destruir siempre la instancia Chart para liberar recursos.
        // El bloque finally garantiza la limpieza aunque una gráfica falle.
        chart.destroy();
      }
    }

    return imagenes;
  }

  private configuracionTerritorios(data: Restaurante[]): ChartConfiguration<'bar'> {
    // Agrupar los restaurantes por territorio y crear el gráfico de barras.
    const valores = this.contar(data, restaurante => restaurante.territory?.trim() || 'Desconocido');

    return {
      type: 'bar',
      data: {
        labels: valores.map(([territorio]) => territorio),
        datasets: [{
          label: 'Restaurantes',
          data: valores.map(([, cantidad]) => cantidad),
          backgroundColor: valores.map((_, index) => `${this.colors[index % this.colors.length]}bb`),
          borderColor: valores.map((_, index) => this.colors[index % this.colors.length]),
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: this.opcionesConEjes('Restaurantes por territorio', 'x', 'y')
    };
  }

  private configuracionDistinciones(data: Restaurante[]): ChartConfiguration<'line'> {
    // Acumular estrellas Michelin y soles Repsol por territorio para construir el gráfico de líneas.
    const porTerritorio = new Map<string, { michelin: number; repsol: number }>();

    data.forEach(restaurante => {
      const territorio = restaurante.territory?.trim() || 'Desconocido';

      // Si el territorio existe, cogemos sus valores Michelin y Repsol.
      const valores = porTerritorio.get(territorio) ?? { michelin: 0, repsol: 0 };

      // Convertimos los valores a número para poder sumarlos.
      valores.michelin += Number(restaurante.michelinStar) || 0;
      valores.repsol += Number(restaurante.repsolSun) || 0;

      // Actualizamos el territorio en el Map.
      porTerritorio.set(territorio, valores);
    });

    // Se omiten territorios sin estrellas ni soles.
    const valores = [...porTerritorio.entries()]
      .filter(([, cantidad]) => cantidad.michelin > 0 || cantidad.repsol > 0)
      .sort(([territorioA], [territorioB]) => territorioA.localeCompare(territorioB));

    // Crear gráfica de tipo line.
    return {
      type: 'line',
      data: {
        labels: valores.map(([territorio]) => territorio),
        datasets: [
          {
            label: 'Estrellas Michelin',
            data: valores.map(([, cantidad]) => cantidad.michelin),
            borderColor: '#ffc409',
            backgroundColor: '#ffc40955',
            fill: false,
            tension: 0.3,
            pointRadius: 5
          },
          {
            label: 'Soles Repsol',
            data: valores.map(([, cantidad]) => cantidad.repsol),
            borderColor: '#eb445a',
            backgroundColor: '#eb445a55',
            fill: false,
            tension: 0.3,
            pointRadius: 5
          }
        ]
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              color: '#555',
              padding: 15,
              usePointStyle: true,
              font: { size: 12 }
            }
          },
          title: {
            display: true,
            text: 'Distinciones gastronómicas por territorio',
            font: { size: 18, weight: 'bold' },
            color: '#333'
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#555' }
          },
          x: {
            ticks: { color: '#555' },
            grid: { display: false }
          }
        }
      }
    };
  }

  private configuracionTipos(data: Restaurante[]): ChartConfiguration<'bar'> {
    // Agrupar por tipo de establecimiento y configurar las barras.
    const valores = this.contar(data, restaurante => restaurante.restorationType?.trim() || 'Desconocido');

    return {
      type: 'bar',
      data: {
        labels: valores.map(([tipo]) => tipo),
        datasets: [{
          label: 'Restaurantes',
          data: valores.map(([, cantidad]) => cantidad),
          backgroundColor: valores.map((_, index) => `${this.colors[index % this.colors.length]}bb`),
          borderColor: valores.map((_, index) => this.colors[index % this.colors.length]),
          borderWidth: 2,
          borderRadius: 6
        }]
      },
      options: this.opcionesConEjes('Restaurantes por tipo de establecimiento', 'x', 'y')
    };
  }

  private configuracionLocalidades(data: Restaurante[]): ChartConfiguration<'doughnut'> {
    // Obtener las localidades con más restaurantes y crear el gráfico donut.
    // En la interfaz Restaurante el campo de localidad es municipality.
    const valores = this.contar(data, restaurante => restaurante.municipality?.trim() || 'Desconocida').slice(0, 10);

    return {
      type: 'doughnut',
      data: {
        labels: valores.map(([localidad]) => localidad),
        datasets: [{
          data: valores.map(([, cantidad]) => cantidad),
          backgroundColor: valores.map((_, index) => `${this.colors[index % this.colors.length]}bb`),
          borderColor: valores.map((_, index) => this.colors[index % this.colors.length]),
          borderWidth: 2,
          hoverOffset: 10
        }]
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {
          legend: {
            display: true,
            position: 'right',
            labels: {
              padding: 12,
              usePointStyle: true,
              color: '#555',
              font: { size: 12 }
            }
          },
          title: {
            display: true,
            text: 'Restaurantes por localidad',
            font: { size: 18, weight: 'bold' },
            color: '#333'
          }
        }
      }
    };
  }

  private contar(data: Restaurante[], obtenerClave: (restaurante: Restaurante) => string): [string, number][] {
    // Reutilizar este contador para agrupar datos y ordenar las categorías.
    const conteos = new Map<string, number>();

    data.forEach(restaurante => {
      const clave = obtenerClave(restaurante);
      conteos.set(clave, (conteos.get(clave) ?? 0) + 1);
    });

    return [...conteos.entries()].sort(([, cantidadA], [, cantidadB]) => cantidadB - cantidadA);
  }

  private opcionesConEjes(titulo: string, ejeValores: 'x' | 'y', ejeCategorias: 'x' | 'y' = 'x') {
    // Configurar ejes, orientación, título y opciones comunes de Chart.js.
    // Las barras horizontales usan x como eje de valores y y como categorías.
    return {
      responsive: false as const,
      animation: false as const,
      indexAxis: ejeValores === 'x' ? 'y' as const : 'x' as const,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: titulo,
          font: { size: 18, weight: 'bold' as const },
          color: '#333'
        }
      },
      scales: {
        [ejeValores]: {
          beginAtZero: true,
          ticks: { stepSize: 1, color: '#555' },
          grid: { color: 'rgba(0,0,0,0.06)' }
        },
        [ejeCategorias]: {
          ticks: { color: '#555' },
          grid: { display: false }
        }
      }
    };
  }
}