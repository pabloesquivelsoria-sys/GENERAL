// Genera el reporte de la práctica de FEA (Word). Ejecutar desde la carpeta Practica_FEA_placa:
//   NODE_PATH=$(npm root -g) node fuente/reporte.js
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, WidthType, ShadingType, BorderStyle, LevelFormat,
  Header, Footer, PageNumber, PageBreak, VerticalAlign, TabStopType,
} = require("docx");

const RAIZ = path.resolve(__dirname, "..");
const IMG = (f) => path.join(RAIZ, "img", f);

const ACENTO = "1F4E79";
const TINTE = "EAF1F8";
const LINEA = "C9D3DF";
const GRIS = "5B6575";
const ANCHO = 9360; // ancho útil en DXA (Carta, márgenes de 1 in)

// ---------- utilidades ----------
const t = (text, o = {}) => new TextRun({ text, ...o });
const sub = (text) => new TextRun({ text, subScript: true });
const sup = (text) => new TextRun({ text, superScript: true });

function P(children, o = {}) {
  if (typeof children === "string") children = [t(children)];
  return new Paragraph({
    children,
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 140, line: 288 },
    ...o,
  });
}
const H1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t(text)] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(text)] });

const bullet = (children) =>
  new Paragraph({
    children: typeof children === "string" ? [t(children)] : children,
    numbering: { reference: "vinetas", level: 0 },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 80, line: 276 },
  });
const paso = (children) =>
  new Paragraph({
    children: typeof children === "string" ? [t(children)] : children,
    numbering: { reference: "pasos", level: 0 },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 80, line: 276 },
  });

// Ecuación centrada en recuadro tenue
const ecuacion = (runs) =>
  new Paragraph({
    children: runs,
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 160 },
    shading: { type: ShadingType.CLEAR, color: "auto", fill: "F4F7FB" },
  });

const nota = (children) =>
  new Paragraph({
    children: typeof children === "string" ? [t(children)] : children,
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 80, after: 200, line: 276 },
    shading: { type: ShadingType.CLEAR, color: "auto", fill: TINTE },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color: ACENTO, space: 8 } },
    indent: { left: 180, right: 120 },
  });

let nFig = 0;
function figura(archivo, pxW, pxH, anchoIn, pie) {
  nFig += 1;
  const w = Math.round(anchoIn * 96);
  const h = Math.round((w * pxH) / pxW);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 120, after: 60 },
      children: [
        new ImageRun({
          type: archivo.endsWith(".png") ? "png" : "jpg",
          data: fs.readFileSync(IMG(archivo)),
          transformation: { width: w, height: h },
          altText: { title: `Figura ${nFig}`, description: pie, name: archivo },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      children: [
        t(`Figura ${nFig}. `, { bold: true, size: 18, color: GRIS }),
        t(pie, { italics: true, size: 18, color: GRIS }),
      ],
    }),
  ];
}

let nTab = 0;
function tituloTabla(texto) {
  nTab += 1;
  return new Paragraph({
    keepNext: true,
    spacing: { before: 160, after: 80 },
    children: [
      t(`Tabla ${nTab}. `, { bold: true, size: 18, color: GRIS }),
      t(texto, { italics: true, size: 18, color: GRIS }),
    ],
  });
}

const borde = { style: BorderStyle.SINGLE, size: 4, color: LINEA };
const sinBorde = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

function celda(contenido, ancho, o = {}) {
  const runs = Array.isArray(contenido)
    ? contenido
    : [t(String(contenido), { bold: !!o.bold, color: o.color, size: o.size || 19 })];
  return new TableCell({
    width: { size: ancho, type: WidthType.DXA },
    shading: o.fill ? { type: ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    verticalAlign: VerticalAlign.CENTER,
    borders: { top: borde, bottom: borde, left: borde, right: borde },
    children: [new Paragraph({ alignment: o.align || AlignmentType.LEFT, children: runs })],
  });
}

// tabla(encabezados, filas, anchos, alineaciones)
function tabla(enc, filas, anchos, alin = []) {
  const total = anchos.reduce((a, b) => a + b, 0);
  const rows = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: enc.map((h, i) =>
        celda(h, anchos[i], { bold: true, color: "FFFFFF", fill: ACENTO, align: alin[i] })),
    }),
    ...filas.map((f, r) =>
      new TableRow({
        cantSplit: true,
        children: f.map((c, i) =>
          celda(c, anchos[i], {
            fill: r % 2 === 1 ? TINTE : undefined,
            align: alin[i],
            bold: i === 0,
          })),
      })),
  ];
  return new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: anchos, rows });
}

// ---------- portada ----------
function portada() {
  const filaDato = (rot, val) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 2700, type: WidthType.DXA },
          margins: { top: 90, bottom: 90, left: 100, right: 160 },
          borders: { top: sinBorde, left: sinBorde, right: sinBorde, bottom: sinBorde },
          children: [new Paragraph({ alignment: AlignmentType.RIGHT,
            children: [t(rot, { bold: true, color: ACENTO, size: 21 })] })],
        }),
        new TableCell({
          width: { size: 4300, type: WidthType.DXA },
          margins: { top: 90, bottom: 90, left: 160, right: 100 },
          borders: { top: sinBorde, left: sinBorde, right: sinBorde,
            bottom: { style: BorderStyle.SINGLE, size: 4, color: LINEA } },
          children: [new Paragraph({ children: [t(val, { size: 21 })] })],
        }),
      ],
    });

  return [
    new Paragraph({ spacing: { before: 600 }, children: [] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new ImageRun({
        type: "png", data: fs.readFileSync(IMG("logo_itcj.png")),
        transformation: { width: 300, height: Math.round(300 * 2190 / 4628) },
        altText: { title: "Logo", description: "Logo del Tecnológico de Ciudad Juárez", name: "logo" },
      })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { before: 280, after: 40 },
      children: [t("INSTITUTO TECNOLÓGICO DE CIUDAD JUÁREZ", { bold: true, size: 28, color: ACENTO })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 360 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ACENTO, space: 18 } },
      children: [t("Ciudad Juárez, Chihuahua, México", { size: 18, color: GRIS })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { before: 360, after: 240 },
      children: [t("CAD2026   ·   UNIDAD DE ANÁLISIS", { bold: true, size: 17, color: GRIS, characterSpacing: 40 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 120 },
      children: [t("Análisis por elementos finitos", { bold: true, size: 48, color: ACENTO })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 160 },
      children: [t("de una placa en voladizo", { bold: true, size: 36, color: ACENTO })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 720 },
      children: [t("Investigación, simulación estática en SOLIDWORKS, modificación del diseño y lámina de dibujo técnico",
        { size: 22, color: GRIS })],
    }),
    new Table({
      alignment: AlignmentType.CENTER,
      width: { size: 7000, type: WidthType.DXA },
      columnWidths: [2700, 4300],
      borders: { top: sinBorde, bottom: sinBorde, left: sinBorde, right: sinBorde,
        insideHorizontal: sinBorde, insideVertical: sinBorde },
      rows: [
        filaDato("Alumno(a):", "Pablo Antonio Esquivel Soria"),
        filaDato("Número de control:", "22110961"),
        filaDato("Profesor:", "TREJO MUÑOZ JESÚS DOLORES"),
        filaDato("Fecha:", "9 de diciembre de 2026"),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ---------- contenido ----------
const cuerpo = [];
const add = (...x) => x.flat().forEach((e) => cuerpo.push(e));

add(
  H1("Parte 1. Investigación documental"),

  H2("1.1 ¿Qué es el análisis de elementos finitos (FEA)?"),
  P("El análisis de elementos finitos es un método numérico para resolver de forma aproximada problemas de ingeniería que serían muy difíciles de resolver a mano, como calcular los esfuerzos y deformaciones de una pieza con forma complicada. La idea es dividir la pieza en muchos pedazos pequeños y sencillos llamados elementos, que se unen entre sí en puntos llamados nodos."),
  P([t("Para cada elemento se plantean ecuaciones simples que relacionan fuerzas y desplazamientos. Luego la computadora junta todas esas ecuaciones en un sistema grande, "),
    t("[K]{u} = {F}", { bold: true }),
    t(", donde K es la matriz de rigidez, u son los desplazamientos de los nodos y F las fuerzas aplicadas, y lo resuelve. Con los desplazamientos se calculan las deformaciones unitarias y, con las propiedades del material, los esfuerzos [1], [2]. Entre más pequeños sean los elementos, más se parece el resultado al comportamiento real, aunque el cálculo tarda más.")]),

  H2("1.2 ¿Para qué se utiliza en la industria?"),
  P("Se usa para probar un diseño en la computadora antes de fabricarlo. Así se encuentran las zonas débiles, se reduce el número de prototipos físicos y se ahorra tiempo y dinero [1], [4]. Algunos ejemplos son:"),
  bullet([t("Automotriz: ", { bold: true }), t("chasis, suspensiones, soportes de motor y pruebas virtuales de choque.")]),
  bullet([t("Aeroespacial: ", { bold: true }), t("alas, fuselajes y soportes que deben resistir mucho con el menor peso posible.")]),
  bullet([t("Manufactura y maquinaria: ", { bold: true }), t("flechas, engranes, bastidores, moldes y herramentales.")]),
  bullet([t("Construcción: ", { bold: true }), t("vigas, conexiones, puentes y estructuras metálicas.")]),
  bullet([t("Productos de consumo y médicos: ", { bold: true }), t("carcasas de plástico, empaques e implantes.")]),

  H2("1.3 ¿Qué es el esfuerzo de Von Mises?"),
  P("Dentro de una pieza cargada actúan esfuerzos en varias direcciones al mismo tiempo (tensión, compresión y cortante), así que no basta con un solo número para compararlos con la resistencia del material. El esfuerzo de Von Mises, también llamado esfuerzo equivalente, junta todos esos esfuerzos en un solo valor positivo. Se basa en la teoría de la energía de distorsión: un material dúctil, como el acero, empieza a fluir (a deformarse de forma permanente) cuando el esfuerzo de Von Mises llega a su límite elástico [3]. En función de los esfuerzos principales σ₁, σ₂ y σ₃ se calcula así:"),
  ecuacion([t("σ", { size: 24 }), sub("VM"), t("  =  √ { [ (σ", { size: 24 }), sub("1"), t(" − σ", { size: 24 }), sub("2"),
    t(")", { size: 24 }), sup("2"), t(" + (σ", { size: 24 }), sub("2"), t(" − σ", { size: 24 }), sub("3"), t(")", { size: 24 }), sup("2"),
    t(" + (σ", { size: 24 }), sub("3"), t(" − σ", { size: 24 }), sub("1"), t(")", { size: 24 }), sup("2"), t(" ] / 2 }", { size: 24 })]),
  P("Por eso SOLIDWORKS muestra el mapa de colores de Von Mises junto con el límite elástico del material: si el valor máximo queda por debajo de ese límite, la pieza no falla por fluencia."),

  H2("1.4 ¿Qué es el desplazamiento de una pieza?"),
  P("Es la distancia que se mueve cada punto de la pieza respecto a su posición original cuando se le aplica la carga. Se mide en unidades de longitud (mm) y tiene componentes en X, Y y Z. SOLIDWORKS muestra por defecto el desplazamiento resultante (URES), que es la magnitud total del movimiento [4]:"),
  ecuacion([t("URES  =  √ ( UX", { size: 24 }), sup("2"), t(" + UY", { size: 24 }), sup("2"), t(" + UZ", { size: 24 }), sup("2"), t(" )", { size: 24 })]),
  P("El desplazamiento sirve para revisar la rigidez: una pieza puede resistir sin romperse y aun así deformarse demasiado para cumplir su función. En los resultados la deformación se dibuja exagerada con una escala de deformación para que se note, pero los valores de la barra de colores son los reales."),

  H2("1.5 ¿Qué es el factor de seguridad?"),
  P("Es la relación entre lo que la pieza puede soportar y lo que realmente soporta. En un análisis estático se calcula dividiendo la resistencia del material, normalmente el límite elástico Sy, entre el esfuerzo máximo de Von Mises [3]:"),
  ecuacion([t("FS  =  S", { size: 24 }), sub("y"), t("  /  σ", { size: 24 }), sub("VM, máx")]),
  P("Si el FS es mayor que 1, la pieza no llega a fluir; si es menor que 1, falla. En la práctica se buscan valores mayores que 1 para cubrir la incertidumbre en las cargas, en las propiedades del material y en la fabricación. El valor mínimo aceptable depende de la aplicación y de la norma o el cliente [3]."),

  H2("1.6 ¿Qué es el mallado?"),
  P("Es el paso en el que el modelo se divide en elementos finitos. En piezas sólidas, SOLIDWORKS usa elementos tetraédricos (pirámides de cuatro caras). Con la malla de alta calidad cada tetraedro tiene 10 nodos, 4 en las esquinas y 6 a la mitad de las aristas, lo que le permite representar mejor la flexión [4], [5]."),
  P("El tamaño de los elementos afecta el resultado: una malla fina es más exacta pero tarda más en resolverse, y una malla gruesa es rápida pero menos precisa. Por eso conviene refinar la malla donde los esfuerzos cambian mucho, como cerca de sujeciones, agujeros y esquinas."),

  H2("1.7 ¿Qué son las condiciones de frontera?"),
  P("Son las condiciones que indican cómo está sujeta la pieza y qué cargas recibe. Sin ellas el problema no tiene solución, porque la pieza quedaría «flotando» en el espacio. Se dividen en dos grupos:"),
  bullet([t("Restricciones o sujeciones: ", { bold: true }), t("limitan el movimiento de caras, aristas o puntos. Por ejemplo, la geometría fija impide cualquier desplazamiento, como si la pieza estuviera soldada o empotrada.")]),
  bullet([t("Cargas: ", { bold: true }), t("fuerzas, presiones, momentos, gravedad o cambios de temperatura que actúan sobre la pieza.")]),
  P("Deben parecerse lo más posible a la situación real, porque un error en las sujeciones o en las cargas da resultados incorrectos aunque la malla sea muy buena [1], [4].", { spacing: { before: 100, after: 140, line: 288 } }),
);

// ---------- Parte 2 ----------
add(
  new Paragraph({ children: [new PageBreak()] }),
  H1("Parte 2. Modelado y simulación"),
  H2("2.1 Datos de la pieza y del material"),
  P("Se diseñó una placa rectangular de acero al carbono. Las propiedades del material son las de la biblioteca de SOLIDWORKS para el acero al carbono no aleado."),
  tituloTabla("Geometría de la placa y propiedades del material."),
  tabla(["Parámetro", "Valor"], [
    ["Longitud", "100 mm"],
    ["Ancho", "30 mm"],
    ["Espesor", "6 mm"],
    ["Volumen", "18 000 mm³"],
    ["Masa", "0.140 kg"],
    ["Material", "Acero al carbono no aleado"],
    ["Módulo elástico (E)", "210 GPa"],
    ["Coeficiente de Poisson (ν)", "0.28"],
    ["Límite elástico (Sy)", "220.6 MPa"],
    ["Límite de tracción (Su)", "399.8 MPa"],
    ["Densidad (ρ)", "7 800 kg/m³"],
  ], [4680, 4680]),

  H2("2.2 Procedimiento"),
  paso("Se creó una pieza nueva con el sistema de unidades MMGS (milímetro, gramo, segundo)."),
  paso("En la Planta (plano superior) se dibujó un rectángulo de centro de 100 × 30 mm con su centro en el origen (Figura 1)."),
  paso("Con Extruir saliente/base se le dio un espesor de 6 mm (Saliente-Extruir1) y la pieza se guardó como Placa_6mm."),
  paso("Se asignó el material Acero al carbono no aleado."),
  paso("En la pestaña Simulation se creó un estudio estático llamado Placa_6mm_100N."),
  paso("Sujeción: se aplicó geometría fija (Fijo-1) en la cara de uno de los extremos."),
  paso("Carga: se aplicó una fuerza (Fuerza-1) de 100 N en el extremo libre, en dirección vertical hacia abajo (−Y)."),
  paso("Se generó una malla sólida de elementos tetraédricos (Figura 2)."),
  paso("Se ejecutó el estudio (Figura 3) y se obtuvieron los trazados de tensiones de Von Mises, desplazamiento resultante (URES), deformación unitaria equivalente (ESTRN) y factor de seguridad con el criterio de tensión de Von Mises máxima."),
  figura("01_croquis_extrusion.jpg", 2410, 1286, 5.6, "Croquis de 100 × 30 mm en la Planta y extrusión de la placa."),
  figura("02_malla_6mm.jpg", 1440, 739, 6.2, "Malla sólida del estudio Placa_6mm_100N con la sujeción fija (verde) y la fuerza de 100 N (flechas)."),
  figura("03_arbol_estudio_vonmises_6mm.jpg", 2576, 1361, 6.2, "Estudio ejecutado: árbol con material, sujeción Fijo-1, Fuerza-1, malla y resultados."),

  H2("2.3 Resultados del diseño original (6 mm)"),
  figura("04_vonmises_6mm.jpg", 2576, 1192, 6.0, "Tensiones de Von Mises, placa de 6 mm. Máximo: 5.259 × 10⁷ N/m² (52.59 MPa)."),
  figura("05_desplazamiento_6mm.jpg", 2576, 1243, 6.0, "Desplazamiento resultante (URES), placa de 6 mm. Máximo: 0.289 mm."),
  figura("06_deformacion_unitaria_6mm.jpg", 1440, 686, 6.0, "Deformación unitaria equivalente (ESTRN), placa de 6 mm. Máximo: 1.879 × 10⁻⁴."),
  figura("07_factor_seguridad_6mm.jpg", 1440, 696, 6.0, "Factor de seguridad, placa de 6 mm. Mínimo: 4.2."),
  tituloTabla("Resultados de la simulación de la placa de 6 mm."),
  tabla(["Resultado", "Valor", "Ubicación"], [
    ["Esfuerzo de Von Mises máximo", "5.259 × 10⁷ N/m² = 52.59 MPa", "Junto a la sujeción fija"],
    ["Desplazamiento resultante máximo", "0.289 mm", "Extremo libre"],
    ["Deformación unitaria equivalente máxima", "1.879 × 10⁻⁴", "Junto a la sujeción fija"],
    ["Factor de seguridad mínimo", "4.2", "Junto a la sujeción fija"],
  ], [3500, 3060, 2800]),
  P("El esfuerzo máximo aparece cerca de la sujeción fija, donde el momento flector es mayor (M = F·L), y disminuye hacia el extremo libre, donde el momento es casi cero. El desplazamiento se comporta al revés: es cero en la sujeción y máximo en el extremo donde se aplica la fuerza. Como 52.59 MPa es mucho menor que el límite elástico de 220.6 MPa, la placa trabaja en el rango elástico y el factor de seguridad mínimo es 220.6 / 52.59 ≈ 4.2.",
    { spacing: { before: 200, after: 140, line: 288 } }),

);

// ---------- Parte 3 ----------
add(
  new Paragraph({ children: [new PageBreak()] }),
  H1("Parte 3. Modificación del diseño"),
  P("Se cambió el espesor de la placa de 6 a 8 mm (Placa_8mm) y se repitió el análisis (estudio Análisis estático 2) con el mismo material, la misma fuerza de 100 N y la misma sujeción fija."),
  figura("08_vonmises_8mm.jpg", 1440, 698, 6.0, "Tensiones de Von Mises, placa de 8 mm. Máximo: 2.938 × 10⁷ N/m² (29.38 MPa)."),
  figura("09_desplazamiento_8mm.jpg", 1440, 698, 6.0, "Desplazamiento resultante (URES), placa de 8 mm. Máximo: 0.1224 mm."),
  figura("10_deformacion_unitaria_8mm.jpg", 2576, 1219, 6.0, "Deformación unitaria equivalente (ESTRN), placa de 8 mm. Máximo: 1.062 × 10⁻⁴."),
  figura("11_factor_seguridad_8mm.jpg", 2576, 1230, 6.0, "Factor de seguridad, placa de 8 mm. Mínimo: 7.5."),

  H2("3.1 Tabla comparativa"),
  tituloTabla("Comparación de resultados entre el diseño original y el modificado."),
  tabla(["Resultado", "Original (6 mm)", "Modificado (8 mm)", "Cambio"], [
    ["Esfuerzo de Von Mises máx. (MPa)", "52.59", "29.38", "−44.1 %"],
    ["Desplazamiento resultante máx. (mm)", "0.289", "0.122", "−57.6 %"],
    ["Factor de seguridad mín.", "4.2", "7.5", "+79 %"],
    ["Masa (kg)", "0.140", "0.187", "+33 %"],
  ], [3660, 1900, 1900, 1900], [AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER]),

  H2("3.2 ¿Qué diseño tiene mejor comportamiento mecánico?"),
  P("El diseño de 8 mm presenta un mejor comportamiento mecánico. Con 33 % más material, el esfuerzo máximo baja 44 % y el desplazamiento baja 58 %. Esto pasa porque la rigidez a la flexión de una placa depende del cubo de su espesor, así que un aumento pequeño en el espesor la hace mucho más rígida.", { spacing: { before: 200, after: 140, line: 288 } }),
  P([t("Ventajas de la modificación", { bold: true, color: ACENTO })], { spacing: { before: 120, after: 60 } }),
  bullet("Mayor factor de seguridad (7.5 contra 4.2): más margen ante cargas mayores a las previstas, golpes o defectos del material."),
  bullet("Menor deflexión (0.122 mm contra 0.289 mm): útil si la pieza debe mantener una posición precisa o alinear otros componentes."),
  P([t("Desventajas de la modificación", { bold: true, color: ACENTO })], { spacing: { before: 160, after: 60 } }),
  bullet("33 % más masa y material (0.187 kg contra 0.140 kg), lo que aumenta el costo de materia prima y el peso del conjunto."),
  bullet("La placa original ya era segura (FS = 4.2), así que en muchas aplicaciones el cambio sería un sobrediseño."),
  bullet("Una placa más gruesa puede requerir otro calibre de lámina, tornillos más largos o más espacio en el ensamble, y es más difícil de doblar o cortar."),
);

// ---------- Parte 4 ----------
add(
  H1("Parte 4. Lámina de dibujo"),
  P("La lámina de dibujo técnico de la pieza incluye la vista frontal, la superior y la lateral, la vista isométrica, las acotaciones en milímetros, el material y el cuadro de datos. Se entrega también en un archivo PDF aparte (Lamina_dibujo_tecnico_placa.pdf)."),
  figura("lamina_6mm.png", 2338, 1653, 4.8, "Lámina de dibujo técnico de la placa de 100 × 30 × 6 mm."),
);

// ---------- Conclusiones y fuentes ----------
add(
  H1("Conclusiones"),
  P("El análisis por elementos finitos permitió saber, antes de fabricar la pieza, dónde se concentran los esfuerzos y cuánto se deforma. En los dos diseños el esfuerzo máximo aparece junto a la sujeción fija y el desplazamiento máximo en el extremo libre, tal como lo predice la teoría de vigas en voladizo."),
  P("Con 6 mm de espesor, la placa soporta los 100 N con un esfuerzo máximo de 52.59 MPa, un desplazamiento de 0.289 mm y un factor de seguridad de 4.2, así que es segura. Con 8 mm, el esfuerzo baja a 29.38 MPa, el desplazamiento a 0.122 mm y el factor de seguridad sube a 7.5."),
  P("El espesor influye mucho en la flexión: un aumento de 33 % en material redujo la deflexión a menos de la mitad. Aun así, la mejor opción depende de la aplicación. Si se busca ligereza y bajo costo, 6 mm es suficiente; si se necesita más rigidez o un margen de seguridad mayor, conviene la placa de 8 mm."),

  H1("Fuentes de información"),
  ...[
    "[1]  D. L. Logan, A First Course in the Finite Element Method, 6.ª ed. Cengage Learning, 2017.",
    "[2]  O. C. Zienkiewicz, R. L. Taylor y J. Z. Zhu, The Finite Element Method: Its Basis and Fundamentals, 7.ª ed. Butterworth-Heinemann, 2013.",
    "[3]  R. G. Budynas y J. K. Nisbett, Shigley's Mechanical Engineering Design, 11.ª ed. McGraw-Hill Education, 2020.",
    "[4]  P. M. Kurowski, Engineering Analysis with SOLIDWORKS Simulation 2020. SDC Publications, 2020.",
    "[5]  Dassault Systèmes, Ayuda de SOLIDWORKS Simulation: mallado, sujeciones, trazados de tensión y verificación del factor de seguridad. [En línea]. Disponible: https://help.solidworks.com",
  ].map((s) => new Paragraph({
    children: [t(s, { size: 20 })],
    spacing: { after: 100, line: 264 },
    indent: { left: 440, hanging: 440 },
  })),
);

// ---------- documento ----------
const doc = new Document({
  creator: "Pablo Antonio Esquivel Soria",
  title: "Análisis por elementos finitos de una placa en voladizo",
  description: "CAD2026 - Práctica de FEA en SOLIDWORKS",
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: "Arial", size: 30, bold: true, color: ACENTO },
        paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, keepLines: true, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: LINEA, space: 4 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: "Arial", size: 24, bold: true, color: ACENTO },
        paragraph: { spacing: { before: 260, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      { reference: "pasos", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: {
      titlePage: true,
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1300, left: 1440 } },
    },
    headers: {
      first: new Header({ children: [new Paragraph({ children: [] })] }),
      default: new Header({ children: [new Paragraph({
        alignment: AlignmentType.LEFT,
        tabStops: [{ type: TabStopType.RIGHT, position: ANCHO }],
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ACENTO, space: 4 } },
        children: [t("CAD2026 · Análisis por elementos finitos de una placa en voladizo", { size: 16, color: GRIS }),
          t("\tPablo Antonio Esquivel Soria · 22110961", { size: 16, color: GRIS })],
      })] }),
    },
    footers: {
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
      default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [t("Página ", { size: 16, color: GRIS }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: GRIS })],
      })] }),
    },
    children: [...portada(), ...cuerpo],
  }],
});

const salida = path.join(RAIZ, "Reporte_FEA_placa_voladizo.docx");
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(salida, buf);
  console.log("Generado:", salida);
});
