import React, { useMemo, useState } from 'react';
import {
  FileBarChart2,
  FileText,
  FileSpreadsheet,
  Users,
  ClipboardCheck,
  Wrench,
  CalendarClock,
  Trophy,
  ListMusic,
  Activity,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { exportPrintablePDFReport, exportToExcelCSV } from '../utils/exportHelpers';
type ReportCategory =
  | 'estudiantes'
  | 'asistencia'
  | 'instrumentos'
  | 'ensayos'
  | 'presentaciones'
  | 'repertorios'
  | 'actividades';
export const ReportesModule: React.FC = () => {
  const { db, selectedBandaId, notify } = useApp();
  const [activeReport, setActiveReport] = useState<ReportCategory>('estudiantes');
  const reportData = useMemo(() => {
    const bandFilter = (bId: string) =>
      selectedBandaId === 'todas' || bId === selectedBandaId;
    switch (activeReport) {
      case 'estudiantes': {
        const list = db.estudiantes.filter((e) => bandFilter(e.bandaId));
        return {
          title: 'Reporte Oficial de Estudiantes Registrados',
          subtitle: 'Nómina completa por código, curso, instrumento, sección y estado activo',
          headers: ['Código', 'Estudiante', 'Edad', 'Curso', 'Instrumento', 'Sección', 'Ingreso', 'Estado'],
          rows: list.map((e) => [
            e.numeroIntegrante,
            e.nombreCompleto,
            e.edad,
            e.curso,
            e.instrumento,
            e.seccion,
            e.fechaIngreso,
            e.estado,
          ]),
        };
      }
      case 'asistencia': {
        const list = db.estudiantes.filter((e) => bandFilter(e.bandaId));
        const rehearsals = db.ensayos.filter((en) => bandFilter(en.bandaId));
        return {
          title: 'Reporte Consolidado de Asistencia por Estudiante',
          subtitle: 'Estadísticas acumuladas de presencia, retrasos, justificaciones y ausencias',
          headers: [
            'Código',
            'Estudiante',
            'Sección',
            'Presentes',
            'Retrasos',
            'Justificados',
            'Ausentes',
            '% Cumplimiento',
          ],
          rows: list.map((est) => {
            const recs = rehearsals
              .flatMap((r) => r.asistencias)
              .filter((a) => a.estudianteId === est.id);
            const pres = recs.filter((a) => a.estado === 'Presente').length;
            const ret = recs.filter((a) => a.estado === 'Retraso').length;
            const just = recs.filter((a) => a.estado === 'Justificado').length;
            const aus = recs.filter((a) => a.estado === 'Ausente').length;
            const total = recs.length || 1;
            const pct = Math.round(((pres + ret) / total) * 100);
            return [
              est.numeroIntegrante,
              est.nombreCompleto,
              est.seccion,
              pres,
              ret,
              just,
              aus,
              `${pct}%`,
            ];
          }),
        };
      }
      case 'instrumentos': {
        const list = db.instrumentos.filter((i) => bandFilter(i.bandaId));
        return {
          title: 'Reporte de Inventario y Estado de Instrumentos',
          subtitle: 'Control de números de serie, estado operativo y responsables asignados',
          headers: ['N° Serie', 'Instrumento', 'Tipo', 'Marca / Modelo', 'Estado', 'Responsable', 'Asignación'],
          rows: list.map((i) => [
            i.numeroSerie,
            i.nombre,
            i.tipo,
            `${i.marca} ${i.modelo}`,
            i.estado,
            i.responsableNombre,
            i.fechaAsignacion || '—',
          ]),
        };
      }
      case 'ensayos': {
        const list = db.ensayos.filter((e) => bandFilter(e.bandaId));
        return {
          title: 'Reporte de Ensayos Realizados y Programados',
          subtitle: 'Cronograma de prácticas, objetivos pedagógicos y nivel de asistencia',
          headers: ['Fecha', 'Horario', 'Lugar', 'Sección', 'Objetivo del Ensayo', 'Actividades', 'Presentes'],
          rows: list.map((e) => [
            e.fecha,
            `${e.horaInicio} - ${e.horaFin}`,
            e.lugar,
            e.seccion,
            e.objetivo,
            e.actividades.length,
            `${e.asistencias.filter((a) => a.estado === 'Presente').length}/${e.asistencias.length}`,
          ]),
        };
      }
      case 'presentaciones': {
        const list = db.eventos.filter((e) => bandFilter(e.bandaId));
        return {
          title: 'Reporte de Presentaciones, Concursos y Eventos',
          subtitle: 'Calendario oficial de actuaciones, organizadores, uniformes y dotación',
          headers: ['Evento', 'Fecha / Hora', 'Ubicación', 'Organizador', 'Orden', 'Integrantes', 'Estado'],
          rows: list.map((e) => [
            e.nombre,
            `${e.fecha} ${e.hora}`,
            e.ubicacion,
            e.institucionOrganizadora,
            e.ordenPresentacion,
            e.integrantesParticipantes,
            e.estado,
          ]),
        };
      }
      case 'repertorios': {
        const list = db.repertorios.filter((r) => bandFilter(r.bandaId));
        return {
          title: 'Reporte de Repertorios y Planificación Musical',
          subtitle: 'Catálogo de obras, tonalidades, tempos BPM, duración y secciones solistas',
          headers: ['Obra / Canción', 'Compositor / Arreglista', 'Tonalidad', 'BPM', 'Compás', 'Duración', 'Solos Registrados'],
          rows: list.map((r) => [
            r.titulo,
            r.compositor,
            r.tonalidad,
            r.bpm,
            r.compas,
            r.duracion,
            r.solosYSecciones.length,
          ]),
        };
      }
      case 'actividades':
      default: {
        return {
          title: 'Bitácora de Actividades de la Banda y Sistema',
          subtitle: 'Registro histórico de operaciones realizadas por instructores y asistentes',
          headers: ['Hora / Fecha', 'Usuario Responsable', 'Módulo', 'Descripción de la Actividad', 'Nivel'],
          rows: db.actividades.map((a) => [
            a.fecha,
            a.usuario,
            a.modulo,
            a.accion,
            a.tipo.toUpperCase(),
          ]),
        };
      }
    }
  }, [activeReport, db, selectedBandaId]);
  const handleDownloadPDF = () => {
    exportPrintablePDFReport({
      title: reportData.title,
      subtitle: reportData.subtitle,
      bandName:
        selectedBandaId === 'todas'
          ? 'Todas las Bandas'
          : db.bandas.find((b) => b.id === selectedBandaId)?.nombre,
      headers: reportData.headers,
      rows: reportData.rows,
    });
  };
  const handleDownloadExcel = () => {
    exportToExcelCSV(
      `reporte_${activeReport}_mbm.csv`,
      reportData.headers,
      reportData.rows
    );
    notify(`Reporte "${reportData.title}" descargado en formato Excel (.csv).`, 'exito');
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulo 12 • Inteligencia y Documentación Oficial
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <FileBarChart2 className="w-6 h-6 text-sky-400" />
            Centro Generador de Reportes (PDF y Excel)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Genera, previsualiza y descarga informes institucionales listos para dirección o archivo administrativo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDownloadPDF}
            className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-500/20"
          >
            <FileText className="w-4 h-4" />
            Descargar Reporte en PDF
          </button>
          <button
            onClick={handleDownloadExcel}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Descargar Reporte en Excel (.CSV)
          </button>
        </div>
      </div>
      {/* Report Category Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {[
          { id: 'estudiantes', label: 'Estudiantes', icon: Users },
          { id: 'asistencia', label: 'Asistencia', icon: ClipboardCheck },
          { id: 'instrumentos', label: 'Instrumentos', icon: Wrench },
          { id: 'ensayos', label: 'Ensayos', icon: CalendarClock },
          { id: 'presentaciones', label: 'Presentaciones', icon: Trophy },
          { id: 'repertorios', label: 'Repertorios', icon: ListMusic },
          { id: 'actividades', label: 'Actividades', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const isCurrent = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id as ReportCategory)}
              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                isCurrent
                  ? 'bg-sky-500 text-slate-950 border-sky-400 font-extrabold shadow-lg shadow-sky-500/15'
                  : 'bg-[#0A1628] text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <Icon className={`w-4 h-4 ${isCurrent ? 'text-slate-950' : 'text-sky-400'}`} />
              <span className="text-xs mt-2 block">{tab.label}</span>
            </button>
          );
        })}
      </div>
      {/* Live Preview Table */}
      <div className="bg-[#0A1628] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-white">{reportData.title}</h3>
            <p className="text-xs text-slate-400">{reportData.subtitle}</p>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#060D1A] border border-slate-700 text-sky-300">
            Total registros: {reportData.rows.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#060D1A] text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[11px]">
                {reportData.headers.map((h, i) => (
                  <th key={i} className="py-3.5 px-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {reportData.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-900/60">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-3 px-4 ${
                        cIdx === 0 ? 'font-mono font-bold text-sky-400' : 'text-slate-200'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
