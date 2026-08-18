export interface Capa {
    id: number;
    nombre: string;
    color: string;
    visible: boolean;
    descripcion: string;
    transparencia: number;
    tipo: string;
    // Indica si la capa fue generada a partir de filtros
    isFiltered?: boolean;
    /**
     * Metadata temporal (solo frontend) para reconstruir capas filtradas en snapshots.
     * No se persiste en backend (por ahora).
     */
    snapshotFilter?: {
        payload: any; // FilterPayload (FilterBuilder.buildFilterPayload)
        geometryType: string; // 'POINT' | 'MULTIPOLYGON' | 'MULTILINESTRING' ...
    };
    // Nuevas propiedades para estilos avanzados
    estiloPersonalizado?: {
        // Para líneas
        lineWidth?: number;
        lineStyle?: 'solid' | 'dashed' | 'dotted';
        lineCap?: 'butt' | 'round' | 'square';
        
        // Para polígonos
        fillPattern?: 'solid' | 'stripes' | 'dots' | 'grid';
        borderColor?: string;
        borderWidth?: number;
        
        // Para puntos
        circleRadius?: number;
        circleStroke?: string;
        circleStrokeWidth?: number;
        
        // Colores por atributo
        colorByAttribute?: {
            attribute: string;
            colors: { [value: string]: string };
        };
    };
    plantillaEstilo?: string; // 'default', 'bold', 'subtle', 'vibrant', etc.
    /**
     * Metadata para capas WMS/raster (necesaria para reconstruir snapshots sin depender del usuario)
     */
    wms?: {
        url: string;
        layer: string;
    };
}

