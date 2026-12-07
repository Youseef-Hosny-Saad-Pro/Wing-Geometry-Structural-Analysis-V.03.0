import {
  AircraftWingSpec,
  ComponentOverride,
  ParametricWingConfig,
  RibDesignParams,
  SkinStringerParams,
  SparDesignParams,
  StructuralComponentMetadata,
  UnitSystem,
  WingGeometryModel,
  WingGeometryParams,
} from '../types/engineering';

export interface Phase1ExportPayload {
  aircraft: AircraftWingSpec;
  geometry: WingGeometryParams;
  spar: SparDesignParams;
  rib: RibDesignParams;
  skinStringer: SkinStringerParams;
  overrides: Record<string, ComponentOverride>;
  model: WingGeometryModel;
  unitSystem: UnitSystem;
  selectedComponentIds: string[];
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportConfigurationJSON(payload: Phase1ExportPayload) {
  const out: ParametricWingConfig & {
    exportedAt: string;
    phase: string;
    owner: string;
    developer: string;
    aircraftDesignation: string;
    planformSummary: {
      semiSpanM: number;
      exposedSemiSpanM: number;
      taperRatio: number;
      aspectRatio: number;
      meanAerodynamicChordM: number;
      ribCount: number;
      componentCount: number;
    };
  } = {
    exportedAt: new Date().toISOString(),
    phase: 'Phase 1 - Parametric Wing Box Geometry & 3D Structural Modeling',
    owner: 'Eng. Yosef Hosny Saad',
    developer: 'Eng. Yosef Hosny Saad',
    aircraftId: payload.aircraft.id,
    aircraftDesignation: payload.aircraft.designation,
    geometry: payload.geometry,
    spar: payload.spar,
    rib: payload.rib,
    skinStringer: payload.skinStringer,
    overrides: payload.overrides,
    planformSummary: {
      semiSpanM: payload.model.semiSpanM,
      exposedSemiSpanM: payload.model.exposedSemiSpanM,
      taperRatio: payload.model.taperRatio,
      aspectRatio: payload.model.aspectRatio,
      meanAerodynamicChordM: payload.model.meanAerodynamicChordM,
      ribCount: payload.model.ribs.length,
      componentCount: payload.model.orderedComponentIds.length,
    },
  };

  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${payload.aircraft.id}_wing_geometry_config.json`);
}

export function exportSelectedComponentJSON(
  component: StructuralComponentMetadata,
  aircraftId: string
) {
  const out = {
    exportedAt: new Date().toISOString(),
    phase: 'Phase 1 - Component Metadata Export',
    owner: 'Eng. Yosef Hosny Saad',
    aircraftId,
    component,
  };
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${aircraftId}_${component.id}_metadata.json`);
}

export function exportComponentDimensionsCSV(payload: Phase1ExportPayload) {
  const headers = [
    'component_id',
    'parent_id',
    'name',
    'component_type',
    'category',
    'material_ref',
    'start_eta',
    'end_eta',
    'y_start_m',
    'y_end_m',
    'thickness_mm',
    'length_m',
    'height_m',
    'width_m',
    'chord_m',
    'box_width_m',
    'hole_diameter_m',
    'visible',
    'phase2_mesh_region_tag',
  ];

  const rows = payload.model.orderedComponentIds.map((id) => {
    const c = payload.model.components[id];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    return [
      esc(c.id),
      esc(c.parentId ?? ''),
      esc(c.name),
      esc(c.componentType),
      esc(c.category),
      esc(c.materialRef),
      c.spanwiseLocation.startEta.toFixed(4),
      c.spanwiseLocation.endEta.toFixed(4),
      c.spanwiseLocation.yStartM.toFixed(4),
      c.spanwiseLocation.yEndM.toFixed(4),
      c.thicknessMm !== null ? c.thicknessMm.toFixed(2) : '',
      c.dimensions.lengthM !== undefined ? c.dimensions.lengthM.toFixed(4) : '',
      c.dimensions.heightM !== undefined ? c.dimensions.heightM.toFixed(4) : '',
      c.dimensions.widthM !== undefined ? c.dimensions.widthM.toFixed(4) : '',
      c.dimensions.chordM !== undefined ? c.dimensions.chordM.toFixed(4) : '',
      c.dimensions.boxWidthM !== undefined ? c.dimensions.boxWidthM.toFixed(4) : '',
      c.dimensions.holeDiameterM !== undefined ? c.dimensions.holeDiameterM.toFixed(4) : '',
      String(c.visible),
      esc(c.futurePhase2Ready.meshRegionTag),
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `${payload.aircraft.id}_wing_components_dimensions.csv`);
}

export function downloadArrayBufferGLB(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  triggerBlobDownload(blob, filename);
}

export function exportDataUrlPNG(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

import { SectionAnalysisResult, SpanwiseAnalysisResult } from '../types/analysis';
import { getSectionUnitFormatter, SectionMetricScale } from './sectionUnits';

export function exportSectionPropertiesCSV(
  result: SectionAnalysisResult,
  aircraftId: string,
  unitSystem: UnitSystem,
  metricScale: SectionMetricScale
) {
  const fmt = getSectionUnitFormatter(unitSystem, metricScale);
  const etaPct = Math.round(result.geometrySummary.eta * 100);
  const rows: Array<[string, string, string]> = [
    ['Aircraft ID', aircraftId, '—'],
    ['Config Hash', result.configHash, '—'],
    ['Analysis Status', result.status, '—'],
    ['Cutting Plane Mode', result.coordinateSystem.planeOrientation, '—'],
    ['Normalized Span (eta)', result.geometrySummary.eta.toFixed(4), '—'],
    ['Spanwise Station y', result.geometrySummary.yM.toFixed(4), 'm'],
    ['Streamwise Chord', result.geometrySummary.localChordM.toFixed(4), 'm'],
    ['Effective Plane Chord', result.geometrySummary.effectivePlaneChordM.toFixed(4), 'm'],
    ['Total Area (SI)', result.geometrySummary.totalAreaM2.toExponential(6), 'm^2'],
    ['Total Area (Display)', fmt.convertAreaValue(result.geometrySummary.totalAreaM2).toFixed(4), fmt.areaUnit],
    ['Centroid Xc (from LE)', result.centroid.xM.toFixed(6), 'm'],
    ['Centroid Yc (from chord)', result.centroid.yM.toFixed(6), 'm'],
    ['Ixx (Centroidal)', result.secondMoments.ixxM4.toExponential(6), 'm^4'],
    ['Iyy (Centroidal)', result.secondMoments.iyyM4.toExponential(6), 'm^4'],
    ['Ixy (Centroidal)', result.secondMoments.ixyM4.toExponential(6), 'm^4'],
    ['Principal I1 (Major)', result.principal.i1M4.toExponential(6), 'm^4'],
    ['Principal I2 (Minor)', result.principal.i2M4.toExponential(6), 'm^4'],
    ['Principal Angle theta_p', result.principal.principalAngleDeg.toFixed(4), 'deg'],
    ['Section Modulus Sxx+', result.sectionModulus.sxxPosM3.toExponential(6), 'm^3'],
    ['Section Modulus Sxx-', result.sectionModulus.sxxNegM3.toExponential(6), 'm^3'],
    ['Section Modulus Syy+', result.sectionModulus.syyPosM3.toExponential(6), 'm^3'],
    ['Section Modulus Syy-', result.sectionModulus.syyNegM3.toExponential(6), 'm^3'],
    ['Enclosed Cells', String(result.geometrySummary.enclosedCellCount), 'count'],
    ['Active Components', String(result.geometrySummary.componentCount), 'count'],
  ];

  const csv = [
    'property,value,unit',
    ...rows.map(([p, v, u]) => `"${p}","${v}","${u}"`),
  ].join('\n');
  triggerBlobDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `${aircraftId}_section_eta${etaPct}_properties.csv`
  );
}

export function exportCompleteSectionAnalysisJSON(
  result: SectionAnalysisResult,
  payload: Phase1ExportPayload
) {
  const etaPct = Math.round(result.geometrySummary.eta * 100);
  const out = {
    exportedAt: new Date().toISOString(),
    phase: 'Phase 2 - Aircraft Wing Cross-Section Analysis & Geometric Properties',
    owner: 'Eng. Yosef Hosny Saad',
    developer: 'Eng. Yosef Hosny Saad',
    aircraftId: payload.aircraft.id,
    aircraftDesignation: payload.aircraft.designation,
    unitSystem: payload.unitSystem,
    geometryReference: {
      geometry: payload.geometry,
      spar: payload.spar,
      rib: payload.rib,
      skinStringer: payload.skinStringer,
    },
    sectionAnalysis: result,
  };
  triggerBlobDownload(
    new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }),
    `${payload.aircraft.id}_section_eta${etaPct}_complete_analysis.json`
  );
}

export function exportComponentContributionsCSV(
  result: SectionAnalysisResult,
  aircraftId: string
) {
  const etaPct = Math.round(result.geometrySummary.eta * 100);
  const headers = [
    'component_id',
    'name',
    'component_type',
    'material_ref',
    'area_m2',
    'centroid_x_m',
    'centroid_y_m',
    'local_ixx_m4',
    'local_iyy_m4',
    'local_ixy_m4',
    'parallel_axis_delta_ixx_m4',
    'contribution_ixx_m4',
    'contribution_iyy_m4',
    'contribution_ixy_m4',
    'area_share_pct',
    'ixx_share_pct',
  ];

  const rows = result.componentContributions.map((c) =>
    [
      `"${c.id}"`,
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.componentType}"`,
      `"${c.materialRef}"`,
      c.areaM2.toExponential(6),
      c.centroidXM.toFixed(6),
      c.centroidYM.toFixed(6),
      c.localIxxM4.toExponential(6),
      c.localIyyM4.toExponential(6),
      c.localIxyM4.toExponential(6),
      c.parallelAxisDeltaIxxM4.toExponential(6),
      c.contributionIxxM4.toExponential(6),
      c.contributionIyyM4.toExponential(6),
      c.contributionIxyM4.toExponential(6),
      c.areaSharePct.toFixed(3),
      c.ixxSharePct.toFixed(3),
    ].join(',')
  );

  triggerBlobDownload(
    new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' }),
    `${aircraftId}_section_eta${etaPct}_component_contributions.csv`
  );
}

export function exportSpanwiseAnalysisCSV(
  spanwise: SpanwiseAnalysisResult,
  aircraftId: string
) {
  const headers = [
    'label',
    'eta',
    'y_m',
    'local_chord_m',
    'area_m2',
    'centroid_x_m',
    'centroid_y_m',
    'ixx_m4',
    'iyy_m4',
    'ixy_m4',
    'i1_m4',
    'i2_m4',
    'principal_angle_deg',
    'sxx_pos_m3',
    'sxx_neg_m3',
    'syy_pos_m3',
    'syy_neg_m3',
    'enclosed_cells',
    'valid',
  ];

  const rows = spanwise.stations.map((s) =>
    [
      `"${s.label}"`,
      s.eta.toFixed(4),
      s.yM.toFixed(4),
      s.localChordM.toFixed(4),
      s.areaM2.toExponential(6),
      s.centroidXM.toFixed(6),
      s.centroidYM.toFixed(6),
      s.ixxM4.toExponential(6),
      s.iyyM4.toExponential(6),
      s.ixyM4.toExponential(6),
      s.i1M4.toExponential(6),
      s.i2M4.toExponential(6),
      s.principalAngleDeg.toFixed(3),
      s.sxxPosM3.toExponential(6),
      s.sxxNegM3.toExponential(6),
      s.syyPosM3.toExponential(6),
      s.syyNegM3.toExponential(6),
      String(s.enclosedCellCount),
      String(s.valid),
    ].join(',')
  );

  triggerBlobDownload(
    new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' }),
    `${aircraftId}_spanwise_section_properties.csv`
  );
}

export function exportEngineeringSectionReport(
  result: SectionAnalysisResult,
  spanwise: SpanwiseAnalysisResult,
  payload: Phase1ExportPayload,
  metricScale: SectionMetricScale
) {
  const fmt = getSectionUnitFormatter(payload.unitSystem, metricScale);
  const etaPct = Math.round(result.geometrySummary.eta * 100);
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const compRows = result.componentContributions
    .map(
      (c) => `
      <tr>
        <td>${esc(c.name)}</td>
        <td>${esc(c.componentType)}</td>
        <td>${esc(c.materialRef)}</td>
        <td class="num">${fmt.formatAreaM2(c.areaM2)}</td>
        <td class="num">${fmt.formatCoordM(c.centroidXM, 1)}</td>
        <td class="num">${fmt.formatCoordM(c.centroidYM, 1)}</td>
        <td class="num">${fmt.formatInertiaM4(c.contributionIxxM4)}</td>
        <td class="num">${c.ixxSharePct.toFixed(1)}%</td>
      </tr>`
    )
    .join('');

  const keySpanRows = spanwise.keyStations
    .map(
      (s) => `
      <tr>
        <td>${esc(s.label)}</td>
        <td class="num">${(s.eta * 100).toFixed(0)}%</td>
        <td class="num">${fmt.formatLengthM(s.localChordM, 3)}</td>
        <td class="num">${s.valid ? fmt.formatAreaM2(s.areaM2) : 'INVALID'}</td>
        <td class="num">${s.valid ? fmt.formatInertiaM4(s.ixxM4) : '—'}</td>
        <td class="num">${s.valid ? fmt.formatInertiaM4(s.i1M4) : '—'}</td>
        <td class="num">${s.valid ? s.principalAngleDeg.toFixed(2) + '°' : '—'}</td>
        <td class="num">${s.valid ? fmt.formatModulusM3(s.sxxPosM3) : '—'}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Engineering Section Analysis Report — ${esc(payload.aircraft.designation)} (η=${etaPct}%)</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; max-width: 980px; margin: 32px auto; padding: 0 24px; line-height: 1.5; }
    h1 { font-size: 20px; border-bottom: 2px solid #0284c7; padding-bottom: 8px; margin-bottom: 12px; }
    h2 { font-size: 15px; margin-top: 24px; color: #0369a1; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
    .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; border-radius: 6px; font-size: 12px; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    .num { text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .note { background: #eff6ff; border: 1px solid #93c5fd; padding: 10px 12px; border-radius: 6px; font-size: 12px; margin-top: 12px; }
    .warn { background: #fef2f2; border: 1px solid #fca5a5; padding: 10px 12px; border-radius: 6px; font-size: 12px; color: #991b1b; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>AeroWing Studio — Engineering Cross-Section Analysis Report (Phase 2)</h1>
  <div class="meta">
    <div><strong>Aircraft:</strong> ${esc(payload.aircraft.designation)} (${esc(payload.aircraft.id)})</div>
    <div><strong>Spanwise Station:</strong> η = ${(result.geometrySummary.eta * 100).toFixed(1)}% (y = ${fmt.formatLengthM(result.geometrySummary.yM)})</div>
    <div><strong>Plane Mode:</strong> ${esc(result.coordinateSystem.planeOrientation)}</div>
    <div><strong>Config Hash:</strong> ${esc(result.configHash)}</div>
    <div><strong>Validation Status:</strong> ${result.valid ? 'VALID (' + result.status + ')' : 'FAILED (' + result.status + ')'}</div>
    <div><strong>Unit System:</strong> ${payload.unitSystem} (${fmt.areaUnit}, ${fmt.inertiaUnit})</div>
    <div><strong>Generated:</strong> ${esc(result.computedAt)}</div>
    <div><strong>Owner &amp; Developer:</strong> Eng. Yosef Hosny Saad</div>
    <div><strong>Scope:</strong> Geometric Section Properties Only</div>
  </div>

  ${!result.valid ? `<div class="warn"><strong>Validation Errors:</strong> ${result.validationIssues.map((i) => esc(i.message)).join('; ')}</div>` : ''}

  <h2>1. Analytical Methodology &amp; Coordinate System</h2>
  <p style="font-size:12px;">
    Cross-sectional polygons are extracted directly from the Phase 1 parametric wing box geometry (accounting for local chord ${fmt.formatLengthM(result.geometrySummary.localChordM, 3)}, sweep Λ=${result.coordinateSystem.sweepAngleDeg.toFixed(1)}°, dihedral Γ=${result.coordinateSystem.dihedralAngleDeg.toFixed(1)}°, and geometric twist θ=${result.coordinateSystem.twistDeg.toFixed(2)}°). Individual component polygons are enforced disjoint (no overlap double-counting) and integrated via exact Green's Theorem closed-polygon quadrature with Parallel Axis Theorem aggregation about the composite centroid.
  </p>
  <p style="font-size:12px;">
    <strong>Coordinate System:</strong> ${esc(result.coordinateSystem.originDescription)}; ${esc(result.coordinateSystem.xAxisDescription)}; ${esc(result.coordinateSystem.yAxisDescription)}.
  </p>

  <h2>2. Section Geometric Summary (Categories A–E)</h2>
  <div class="grid2">
    <table>
      <tr><th>Category / Property</th><th class="num">Value</th></tr>
      <tr><td>A. Total Cross-Section Area (A)</td><td class="num">${fmt.formatAreaM2(result.geometrySummary.totalAreaM2)}</td></tr>
      <tr><td>A. Effective Plane Chord</td><td class="num">${fmt.formatLengthM(result.geometrySummary.effectivePlaneChordM, 3)}</td></tr>
      <tr><td>A. Active Components / Enclosed Cells</td><td class="num">${result.geometrySummary.componentCount} / ${result.geometrySummary.enclosedCellCount}</td></tr>
      <tr><td>B. Centroid Xc (aft of LE)</td><td class="num">${fmt.formatCoordM(result.centroid.xM, 1)}</td></tr>
      <tr><td>B. Centroid Yc (above chord)</td><td class="num">${fmt.formatCoordM(result.centroid.yM, 2)}</td></tr>
      <tr><td>C. Centroidal Ixx</td><td class="num">${fmt.formatInertiaM4(result.secondMoments.ixxM4)}</td></tr>
      <tr><td>C. Centroidal Iyy</td><td class="num">${fmt.formatInertiaM4(result.secondMoments.iyyM4)}</td></tr>
      <tr><td>C. Product of Inertia Ixy</td><td class="num">${fmt.formatInertiaM4(result.secondMoments.ixyM4)}</td></tr>
    </table>
    <table>
      <tr><th>Principal &amp; Modulus Property</th><th class="num">Value</th></tr>
      <tr><td>D. Major Principal Moment I₁</td><td class="num">${fmt.formatInertiaM4(result.principal.i1M4)}</td></tr>
      <tr><td>D. Minor Principal Moment I₂</td><td class="num">${fmt.formatInertiaM4(result.principal.i2M4)}</td></tr>
      <tr><td>D. Principal Axis Angle θp</td><td class="num">${result.principal.principalAngleDeg.toFixed(3)}°</td></tr>
      <tr><td>E. Upper Section Modulus Sxx⁺</td><td class="num">${fmt.formatModulusM3(result.sectionModulus.sxxPosM3)}</td></tr>
      <tr><td>E. Lower Section Modulus Sxx⁻</td><td class="num">${fmt.formatModulusM3(result.sectionModulus.sxxNegM3)}</td></tr>
      <tr><td>E. Aft Section Modulus Syy⁺</td><td class="num">${fmt.formatModulusM3(result.sectionModulus.syyPosM3)}</td></tr>
      <tr><td>E. Forward Section Modulus Syy⁻</td><td class="num">${fmt.formatModulusM3(result.sectionModulus.syyNegM3)}</td></tr>
      <tr><td>Phase 3 Topology Nodes / Walls</td><td class="num">${result.topology.nodes.length} / ${result.topology.walls.length}</td></tr>
    </table>
  </div>

  <h2>3. Component Contributions Breakdown (Category F)</h2>
  <table>
    <thead>
      <tr>
        <th>Component</th><th>Type</th><th>Material</th>
        <th class="num">Area</th><th class="num">Xc</th><th class="num">Yc</th>
        <th class="num">Ixx Contrib</th><th class="num">Ixx %</th>
      </tr>
    </thead>
    <tbody>${compRows}</tbody>
  </table>

  <h2>4. Key Spanwise Stations Comparison</h2>
  <table>
    <thead>
      <tr>
        <th>Station</th><th class="num">η</th><th class="num">Chord</th>
        <th class="num">Area</th><th class="num">Ixx</th><th class="num">I₁</th>
        <th class="num">θp</th><th class="num">Sxx⁺</th>
      </tr>
    </thead>
    <tbody>${keySpanRows}</tbody>
  </table>

  <div class="note">
    <strong>Engineering Assumptions &amp; Phase Scope:</strong> All properties in this report are purely geometric cross-section properties computed assuming homogeneous effective section geometry (untransformed multi-material area). Shear-flow distribution, shear-center location, torsional rigidity J, bending/shear stress, buckling, FEA, and composite laminate stiffness are outside Phase 2 scope and deferred to Phase 3+.
  </div>
</body>
</html>`;

  triggerBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8;' }),
    `${payload.aircraft.id}_section_eta${etaPct}_engineering_report.html`
  );
}
